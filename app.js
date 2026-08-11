/* Eason Procurement Intel Hub - app.js */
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
    const map = { auto: 'Auto', est: 'Estimate', pending: 'Pending' };
    return `<span class="badge ${esc(status)}">${map[status] || esc(status)}</span>`;
  }

  function fmtVal(item, opts) {
    opts = opts || {};
    if (item.value == null || item.value === '') {
      return `<span class="fmt-none">— Pending</span>`;
    }
    const v = typeof item.value === 'number' ? item.value.toLocaleString('en-US', { maximumFractionDigits: 2 }) : esc(item.value);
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
    html += `<button data-tab="cmp" class="${activeTab === 'cmp' ? 'active' : ''}">⚖️ Compare 5 Countries</button>`;
    tabsEl.innerHTML = html;
  }

  function fxSection(country) {
    const fx = DATA.fx;
    const main = `
      <div class="fx-main">
        <div class="lbl">1 EUR =</div>
        <div class="val">${country.fxPerEur.toLocaleString('en-US', { maximumFractionDigits: 2 })} <span class="unit">${esc(country.currency)} (${esc(country.currencyName)})</span></div>
        <div class="src">${esc(fx.source)} · ${esc(fx.date)}</div>
      </div>`;
    const side = `
      <div class="stat"><div class="lbl">1 EUR = USD</div><div class="val">${fx.rates.USD.toFixed(4)}</div><div class="src">${esc(fx.date)}</div></div>
      <div class="stat"><div class="lbl">1 EUR = CNY</div><div class="val">${fx.rates.CNY.toFixed(4)}</div><div class="src">${esc(fx.date)}</div></div>
      <div class="stat"><div class="lbl">1 USD = EUR</div><div class="val">${(1 / fx.rates.USD).toFixed(4)}</div><div class="src">Converted</div></div>
      <div class="stat"><div class="lbl">1 USD = ${esc(country.currency)}</div><div class="val">${(country.fxPerEur / fx.rates.USD).toFixed(2)}</div><div class="src">Converted</div></div>`;
    return `<section class="card"><h2><span class="ico">💱</span>Exchange Rate (local vs EUR)</h2><div class="fx-hero">${main}<div class="fx-side">${side}</div></div></section>`;
  }

  function macroSection(country) {
    const m = country.macro;
    const items = [m.minWage, m.vat, m.cit, m.diesel, m.electricity];
    return `<section class="card"><h2><span class="ico">🏛️</span>Macro & Operating Costs</h2><div class="grid">${items.map(statCard).join('')}</div></section>`;
  }

  function globalSection() {
    const g = DATA.global;
    const mats = [g.oil, g.rebar, g.cement];
    const fibers = Object.values(g.fiber);
    return `
      <section class="card"><h2><span class="ico">🛢️</span>Commodities (Global / Regional)</h2><div class="grid">${mats.map(statCard).join('')}</div></section>
      <section class="card"><h2><span class="ico">🧵</span>Fiber Optic Raw Materials</h2><div class="grid">${fibers.map(statCard).join('')}</div></section>`;
  }

  function laborSection(country) {
    const l = country.labor;
    const rows = Object.values(l.roles).map(r => `
      <tr>
        <td>${esc(r.label)}</td>
        <td class="num">${r.expert != null ? r.expert.toLocaleString('en-US') : '—'}</td>
        <td class="num">${r.mid != null ? r.mid.toLocaleString('en-US') : '—'}</td>
        <td class="num">${r.junior != null ? r.junior.toLocaleString('en-US') : '—'}</td>
      </tr>`).join('');
    return `
      <section class="card">
        <h2><span class="ico">👷</span>Labor Cost <span class="tag">${badge(l.status)} · Unit: ${esc(l.unit)}</span></h2>
        <div class="tbl-scroll"><table class="tbl">
          <thead><tr><th>Role</th><th class="num">Expert</th><th class="num">Mid</th><th class="num">Junior</th></tr></thead>
          <tbody>${rows}</tbody>
        </table></div>
        <div class="src" style="margin-top:8px;font-size:11.5px;color:var(--gray)">💡 ${esc(l.note || '')}</div>
      </section>`;
  }

  function vehiclesSection(country) {
    const v = country.vehicles;
    const rows = Object.values(v.items).map(it => `
      <tr><td>${esc(it.label)}</td><td class="num">${it.value != null ? it.value.toLocaleString('en-US') + ' €' : '—'}</td></tr>`).join('');
    return `
      <section class="card">
        <h2><span class="ico">🚛</span>Vehicle Rental <span class="tag">${badge(v.status)} · Unit: ${esc(v.unit)}</span></h2>
        <div class="tbl-scroll"><table class="tbl">
          <thead><tr><th>Vehicle</th><th class="num">Daily Rate</th></tr></thead>
          <tbody>${rows}</tbody>
        </table></div>
        <div class="src" style="margin-top:8px;font-size:11.5px;color:var(--gray)">💡 ${esc(v.note || '')}</div>
      </section>`;
  }

  function otherSection(country) {
    const cards = [];
    cards.push(`<section class="card"><h2><span class="ico">🏬</span>Warehouse Rent</h2><div class="grid">${statCard(country.warehouse)}</div></section>`);
    const ehsItems = Object.values(country.ehs.items).map(statCard).join('');
    cards.push(`
      <section class="card">
        <h2><span class="ico">🛡️</span>EHS Certification Exam Costs <span class="tag">${badge(country.ehs.status)} · Unit: ${esc(country.ehs.unit)}</span></h2>
        <div class="grid">${ehsItems}</div>
      </section>`);
    const extItems = Object.values(country.extras).map(statCard).join('');
    cards.push(`
      <section class="card"><h2><span class="ico">📋</span>Others</h2><div class="grid">${extItems}</div></section>`);
    return cards.join('');
  }

  function countryView(key) {
    const c = DATA.countries[key];
    return fxSection(c) + macroSection(c) + globalSection() + laborSection(c) + vehiclesSection(c) + otherSection(c);
  }

  function cmpView() {
    const cs = COUNTRY_KEYS.map(k => DATA.countries[k]);
    const hd = `<th style="min-width:170px">Indicator</th>` + cs.map(c => `<th>${c.flag} ${esc(c.name)}</th>`).join('');
    const row = (label, fn) => {
      const tds = cs.map(c => {
        const item = fn(c);
        if (!item) return `<td>—</td>`;
        return `<td>${fmtVal(item)}</td>`;
      }).join('');
      return `<tr><td>${label}</td>${tds}</tr>`;
    };
    const fxRow = `<tr><td>FX rate (1 EUR = local)</td>${cs.map(c => `<td class="num">${c.fxPerEur.toLocaleString('en-US', { maximumFractionDigits: 2 })} ${esc(c.currency)}</td>`).join('')}</tr>`;
    const rows = [
      fxRow,
      row('Statutory minimum wage (month)', c => c.macro.minWage),
      row('VAT', c => c.macro.vat),
      row('Corporate income tax', c => c.macro.cit),
      row('Diesel price', c => c.macro.diesel),
      row('Project Manager (mid/day)', c => ({ value: c.labor.roles.ProjectManager.mid, unit: '€', status: c.labor.status })),
      row('Technician (mid/day)', c => ({ value: c.labor.roles.Technician.mid, unit: '€', status: c.labor.status })),
      row('Electrician (mid/day)', c => ({ value: c.labor.roles.Electrician.mid, unit: '€', status: c.labor.status })),
      row('Laborer (mid/day)', c => ({ value: c.labor.roles.Labor.mid, unit: '€', status: c.labor.status })),
      row('Driver (mid/day)', c => ({ value: c.labor.roles.Driver.mid, unit: '€', status: c.labor.status })),
      row('4x4 Pickup (daily)', c => ({ value: c.vehicles.items.pickup4x4.value, unit: '€', status: c.vehicles.status })),
      row('5t Truck (daily)', c => ({ value: c.vehicles.items.truck5t.value, unit: '€', status: c.vehicles.status })),
      row('Excavator (daily)', c => ({ value: c.vehicles.items.excavator.value, unit: '€', status: c.vehicles.status })),
      row('Warehouse rent (month/㎡)', c => c.warehouse),
      row('Work at Height Cert (exam)', c => ({ value: c.ehs.items.height.value, unit: '€', status: c.ehs.status })),
    ];
    return `
      <section class="card">
        <h2><span class="ico">⚖️</span>5-Country Key Indicator Comparison <span class="tag">All units in EUR</span></h2>
        <div class="tbl-scroll cmp-wrap"><table class="tbl cmp">
          <thead><tr>${hd}</tr></thead>
          <tbody>${rows.join('')}</tbody>
        </table></div>
        <div class="src" style="margin-top:8px;font-size:11.5px;color:var(--gray)">💡 Yellow figures are estimates — confirm with actual quotes; this view refreshes monthly with the data</div>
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
      mainEl.innerHTML = `<section class="card"><h2>⚠️ Data load failed</h2><p class="empty">${esc(err.message)} — check that data.json is accessible.</p></section>`;
    });
})();
