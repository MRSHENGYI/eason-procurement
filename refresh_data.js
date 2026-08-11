/* 月度数据刷新脚本 - Eason 采购情报站
 * 自动更新：ECB/er-api 汇率、布伦特油价
 * 人工部分（人力/租赁/仓储/EHS/材料）由 Eason 提供后手工写入 data.json
 * 用法: node refresh_data.js
 */
const fs = require('fs');
const https = require('https');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'data.json');

function get(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) { res.resume(); return resolve(get(res.headers.location)); }
      if (res.statusCode !== 200) { res.resume(); return reject(new Error('HTTP ' + res.statusCode + ' ' + url)); }
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks)));
    });
    req.on('error', reject);
    req.setTimeout(30000, () => req.destroy(new Error('timeout ' + url)));
  });
}

async function fetchFx() {
  const out = {};
  // ECB daily XML: EUR base
  try {
    const xml = (await get('https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml')).toString('utf8');
    const re = /currency='([A-Z]{3})' rate='([\d.]+)'/g;
    let m;
    while ((m = re.exec(xml))) out[m[1]] = parseFloat(m[2]);
    if (!out.USD) throw new Error('no USD in ECB');
    out.ecb = true;
  } catch (e) { console.warn('ECB failed:', e.message); }
  // er-api: RSD/HUF/BAM (+fallback all)
  try {
    const j = JSON.parse((await get('https://open.er-api.com/v6/latest/EUR')).toString('utf8'));
    for (const c of ['RSD', 'HUF', 'BAM', 'USD', 'CNY']) if (j.rates[c]) out[c] = j.rates[c];
    out.erDate = j.time_last_update_utc;
  } catch (e) { console.warn('er-api failed:', e.message); }
  return out;
}

async function fetchOil() {
  try {
    const html = (await get('https://liveoilprices.com/commodity/BRENT')).toString('utf8');
    const m = html.match(/\$(\d{2,3}\.\d{2})/);
    if (m) return { value: parseFloat(m[1]), source: 'liveoilprices.com' };
  } catch (e) { console.warn('oil failed:', e.message); }
  return null;
}

(async () => {
  const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  const today = new Date().toISOString().slice(0, 10);
  const log = [];

  const fx = await fetchFx();
  if (fx.USD) {
    data.fx.rates.EUR = 1;
    for (const c of ['USD', 'CNY', 'RSD', 'HUF', 'BAM']) if (fx[c]) data.fx.rates[c] = fx[c];
    data.fx.date = today;
    data.fx.source = 'ECB + open.er-api.com';
    // sync per-country fxPerEur
    for (const k of ['RS', 'HU', 'BA']) {
      const cur = data.countries[k].currency;
      if (data.fx.rates[cur]) data.countries[k].fxPerEur = data.fx.rates[cur];
    }
    log.push('汇率更新: RSD=' + fx.RSD + ' HUF=' + fx.HUF + ' BAM=' + fx.BAM + ' USD=' + fx.USD + ' CNY=' + fx.CNY);
  } else {
    log.push('⚠️ 汇率抓取失败，保留旧值');
  }

  const oil = await fetchOil();
  if (oil) {
    data.global.oil.value = oil.value;
    data.global.oil.date = today;
    data.global.oil.source = oil.source;
    data.global.oil.status = 'auto';
    log.push('布伦特油价更新: $' + oil.value + '/桶');
  } else {
    log.push('⚠️ 油价抓取失败，保留旧值');
  }

  data.meta.lastUpdated = today;
  const next = new Date(); next.setMonth(next.getMonth() + 1, 1); next.setHours(9, 0, 0, 0);
  data.meta.nextRefresh = next.toISOString().slice(0, 10);

  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
  console.log(log.join('\n'));
  console.log('data.json 已更新 @' + today);
})();
