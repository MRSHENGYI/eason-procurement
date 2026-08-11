/* Eason 采购情报站 - app.js */
(function () {
  'use strict';

  let DATA = null;
  const COUNTRY_KEYS = ['RS', 'HU', 'BA', 'HR', 'SI'];
  const tabsEl = document.getElementById('tabs');
  const mainEl = document.getElementById('main');
  let activeTab = 'RS';

  /* ---------- helpers ---------- */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  function badge(status) {
    const map = { auto: '自动', est: '估算', pending: '待录入' };
    return `<span class="badge ${esc(status)}">${map[status] || esc(status)}</span>`;
  }

  function fmtVal(item, opts) {
    opts = opts || {};
    if (item.value == null || item.value === '') {
      return `<span class="fmt-none">— 待录入</span>`;
    }
    const v = typeof item.value === 'number' ? item.value.toLocaleString('zh-CN', { maximumFractionDigits: 2 }) : esc(item.value);
    const unit = item.unit ? ` <span class="unit">${esc(item.unit)}</span>` : '';
    const cls = item.status === 'est' ? 'fmt-est' : (item.status === 'auto' ? 'fmt-ok' : '');
    return `<span class="${cls}">${v}${unit}</span>`;
  }

  function statCard(item) {
    const note = item.note ? `<div class="note">💡 ${esc(item.note)}</div>` : '';
    const src = item.source ? `<div class="src">${esc(item.source)}${item.date ? ' · ' + esc(item.date) : ''}</div>` : '';
    return `
      <div class="stat">
        ${badge(item.status)}
        <div class="lbl">${esc(item.label)}</div>
        <div class="val">${fmtVal(item)}</div>
        ${src}${note}
      </div>`;
  }

  /* ---------- views ---------- */

  function renderTabs() {
    const countries = DATA.countries;
    let html = '';
    COUNTRY_KEYS.forEach(k => {
      const c = countries[k];
      html += `<button data-tab="${k}" class="${k === activeTab ? 'active' : ''}">${c.flag} ${esc(c.name)}</button>`;
    });
    html += `<button data-tab="cmp" class="${activeTab === 'cmp' ? 'active' : ''}">⚖️ 五国对比</button>`;
    tabsEl.innerHTML = html;
  }

  function fxSection(country) {
    const fx = DATA.fx;
    const main = `
      <div class="fx-main">
        <div class="lbl">1 EUR =</div>
        <div class="val">${country.fxPerEur.toLocaleString('zh-CN', { maximumFractionDigits: 2 })} <span class="unit">${esc(country.currency)}（${esc(country.currencyName)}）</span></div>
        <div class="src">${esc(fx.source)} · ${esc(fx.date)}</div>
      </div>`;
    const side = `
      <div class="stat"><div class="lbl">1 EUR = USD</div><div class="val">${fx.rates.USD.toFixed(4)}</div><div class="src">${esc(fx.date)}</div></div>
      <div class="stat"><div class="lbl">1 EUR = CNY</div><div class="val">${fx.rates.CNY.toFixed(4)}</div><div class="src">${esc(fx.date)}</div></div>
      <div class="stat"><div class="lbl">1 USD = EUR</div><div class="val">${(1 / fx.rates.USD).toFixed(4)}</div><div class="src">换算</div></div>
      <div class="stat"><div class="lbl">1 USD = ${esc(country.currency)}</div><div class="val">${(country.fxPerEur / fx.rates.USD).toFixed(2)}</div><div class="src">换算</div></div>`;
    return `<section class="card"><h2><span class="ico">💱</span>汇率（本币兑欧元）</h2><div class="fx-hero">${main}<div class="fx-side">${side}</div></div></section>`;
  }

  function macroSection(country) {
    const m = country.macro;
    const items = [m.minWage, m.vat, m.cit, m.diesel, m.electricity];
    return `<section class="card"><h2><span class="ico">🏛️</span>宏观与运营成本</h2><div class="grid">${items.map(statCard).join('')}</div></section>`;
  }

  function globalSection() {
    const g = DATA.global;
    const mats = [g.oil, g.rebar, g.cement];
    const fibers = Object.values(g.fiber);
    return `
      <section class="card"><h2><span class="ico">🛢️</span>大宗材料（全球/区域行情）</h2><div class="grid">${mats.map(statCard).join('')}</div></section>
      <section class="card"><h2><span class="ico">🧵</span>光纤原材料</h2><div class="grid">${fibers.map(statCard).join('')}</div></section>`;
  }

  function laborSection(country) {
    const l = country.labor;
    const rows = Object.values(l.roles).map(r => `
      <tr>
        <td>${esc(r.label)}</td>
        <td class="num">${r.expert != null ? r.expert.toLocaleString('zh-CN') : '—'}</td>
        <td class="num">${r.mid != null ? r.mid.toLocaleString('zh-CN') : '—'}</td>
        <td class="num">${r.junior != null ? r.junior.toLocaleString('zh-CN') : '—'}</td>
      </tr>`).join('');
    return `
      <section class="card">
        <h2><span class="ico">👷</span>人力成本 <span class="tag">${badge(l.status)} · 单位：${esc(l.unit)}</span></h2>
        <div class="tbl-scroll"><table class="tbl">
          <thead><tr><th>岗位</th><th class="num">专家</th><th class="num">中级</th><th class="num">初级</th></tr></thead>
          <tbody>${rows}</tbody>
        </table></div>
        <div class="src" style="margin-top:8px;font-size:11.5px;color:var(--gray)">💡 ${esc(l.note || '')}</div>
      </section>`;
  }

  function vehiclesSection(country) {
    const v = country.vehicles;
    const rows = Object.values(v.items).map(it => `
      <tr><td>${esc(it.label)}</td><td class="num">${it.value != null ? it.value.toLocaleString('zh-CN') + ' €' : '—'}</td></tr>`).join('');
    return `
      <section class="card">
        <h2><span class="ico">🚛</span>车辆租赁 <span class="tag">${badge(v.status)} · 单位：${esc(v.unit)}</span></h2>
        <div class="tbl-scroll"><table class="tbl">
          <thead><tr><th>车型</th><th class="num">日租金</th></tr></thead>
          <tbody>${rows}</tbody>
        </table></div>
        <div class="src" style="margin-top:8px;font-size:11.5px;color:var(--gray)">💡 ${esc(v.note || '')}</div>
      </section>`;
  }

  function otherSection(country) {
    const cards = [];
    cards.push(`<section class="card"><h2><span class="ico">🏬</span>仓库租赁</h2><div class="grid">${statCard(country.warehouse)}</div></section>`);
    const ehsItems = Object.values(country.ehs.items).map(statCard).join('');
    cards.push(`
      <section class="card">
        <h2><span class="ico">🛡️</span>EHS 证书考试成本 <span class="tag">${badge(country.ehs.status)} · 单位：${esc(country.ehs.unit)}</span></h2>
        <div class="grid">${ehsItems}</div>
      </section>`);
    const extItems = Object.values(country.extras).map(statCard).join('');
    cards.push(`
      <section class="card"><h2><span class="ico">📋</span>其他</h2><div class="grid">${extItems}</div></section>`);
    return cards.join('');
  }

  function countryView(key) {
    const c = DATA.countries[key];
    return fxSection(c) + macroSection(c) + globalSection() + laborSection(c) + vehiclesSection(c) + otherSection(c);
  }

  function cmpView() {
    const cs = COUNTRY_KEYS.map(k => DATA.countries[k]);
    const hd = `<th style="min-width:150px">指标</th>` + cs.map(c => `<th>${c.flag} ${esc(c.name)}</th>`).join('');
    const row = (label, fn) => {
      const tds = cs.map(c => {
        const item = fn(c);
        if (!item) return `<td>—</td>`;
        return `<td>${fmtVal(item)}</td>`;
      }).join('');
      return `<tr><td>${label}</td>${tds}</tr>`;
    };
    const fxRow = `<tr><td>汇率（1 EUR = 本币）</td>${cs.map(c => `<td class="num">${c.fxPerEur.toLocaleString('zh-CN', { maximumFractionDigits: 2 })} ${esc(c.currency)}</td>`).join('')}</tr>`;
    const rows = [
      fxRow,
      row('法定最低工资（月）', c => c.macro.minWage),
      row('增值税 VAT', c => c.macro.vat),
      row('企业所得税', c => c.macro.cit),
      row('柴油价格', c => c.macro.diesel),
      row('项目经理（中级/天）', c => ({ value: c.labor.roles.ProjectManager.mid, unit: '€', status: c.labor.status })),
      row('技术员（中级/天）', c => ({ value: c.labor.roles.Technician.mid, unit: '€', status: c.labor.status })),
      row('电工（中级/天）', c => ({ value: c.labor.roles.Electrician.mid, unit: '€', status: c.labor.status })),
      row('普工（中级/天）', c => ({ value: c.labor.roles.Labor.mid, unit: '€', status: c.labor.status })),
      row('司机（中级/天）', c => ({ value: c.labor.roles.Driver.mid, unit: '€', status: c.labor.status })),
      row('4×4皮卡（日租）', c => ({ value: c.vehicles.items.pickup4x4.value, unit: '€', status: c.vehicles.status })),
      row('5吨卡车（日租）', c => ({ value: c.vehicles.items.truck5t.value, unit: '€', status: c.vehicles.status })),
      row('挖掘机（日租）', c => ({ value: c.vehicles.items.excavator.value, unit: '€', status: c.vehicles.status })),
      row('仓库租赁（月/㎡）', c => c.warehouse),
      row('高空作业证（考试）', c => ({ value: c.ehs.items.height.value, unit: '€', status: c.ehs.status })),
    ];
    return `
      <section class="card">
        <h2><span class="ico">⚖️</span>五国关键指标对比 <span class="tag">单位统一为 EUR</span></h2>
        <div class="tbl-scroll cmp-wrap"><table class="tbl cmp">
          <thead><tr>${hd}</tr></thead>
          <tbody>${rows.join('')}</tbody>
        </table></div>
        <div class="src" style="margin-top:8px;font-size:11.5px;color:var(--gray)">💡 黄色数字为估算值，请以实际报价为准；对比视图每月随数据刷新</div>
      </section>`;
  }

  function render() {
    renderTabs();
    document.getElementById('m-updated').textContent = DATA.meta.lastUpdated;
    document.getElementById('m-next').textContent = DATA.meta.nextRefresh;
    mainEl.innerHTML = activeTab === 'cmp' ? cmpView() : countryView(activeTab);
  }

  /* ---------- init ---------- */
  tabsEl.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    activeTab = b.dataset.tab;
    render();
  });

  fetch('data.json', { cache: 'no-store' })
    .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(d => { DATA = d; render(); })
    .catch(err => {
      mainEl.innerHTML = `<section class="card"><h2>⚠️ 数据加载失败</h2><p class="empty">${esc(err.message)} — 请检查 data.json 是否可访问。</p></section>`;
    });
})();
