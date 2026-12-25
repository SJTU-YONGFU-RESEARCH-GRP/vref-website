/* Main page: tabs, design database, trade-off charts, architecture and literature. */
'use strict';

const TABS = ['fundamentals', 'database', 'tradeoffs', 'literature'];
const PRESETS = [
  { name: 'Line sensitivity vs PSRR', x: 'psrr_db', y: 'ls_pct_v' },
  { name: 'TC vs power', x: 'power_pw', y: 'tc_ppm' },
  { name: 'Area vs power', x: 'power_pw', y: 'area_um2' },
  { name: 'Power vs minimum supply', x: 'vdd_min_v', y: 'power_pw' },
];
/* Fig. 1(a) of the review: ratings of the first design of each type. */
const START = [
  ['Temperature range', 'moderate', 'good', 'good'],
  ['Minimum supply', 'good', 'good', 'bad'],
  ['Area', 'good', 'good', 'moderate'],
  ['Untrimmed σ/µ', 'good', 'bad', 'good'],
  ['PSRR', 'moderate', 'moderate', 'bad'],
  ['Line sensitivity', 'good', 'bad', 'bad'],
];
const RATING = { good: ['✓', 'Good'], moderate: ['◇', 'Moderate'], bad: ['✕', 'Weak'] };
/* Table 1 of the review, in the order 2T, SCM, hybrid. */
const APPLIES = {
  cascode: 'yyy', body: 'y??', dibl: '?y?', bdc: 'y??', single: 'y?n', thick: 'yyy', cap: 'yyy',
};
const TECH_WHY = {
  cascode: 'Raises output impedance, so less supply variation reaches the output.',
  body: 'Uses the body terminal to correct temperature, process or supply effects. Needs well isolation.',
  dibl: 'Cancels the bias-current change caused by drain-induced barrier lowering.',
  bdc: 'Replaces current lost through parasitic diodes, which extends the hot end of the range.',
  single: 'Uses one transistor type for source and load, which improves matching.',
  thick: 'Lower gate leakage and higher output resistance improve line sensitivity.',
  cap: 'Filters mid- and high-frequency ripple, at the cost of area and startup time.',
};
const FAMILY_TEXT = {
  '2t': { idea: 'A native NMOS current source over a single diode-connected load.',
    pro: 'Smallest stack, so the lowest power and supply voltage.',
    con: 'Few degrees of freedom: temperature and supply behaviour depend strongly on devices and sizing.' },
  scm: { idea: 'A current source over a self-cascode MOSFET load with an internal node.',
    pro: 'Higher output resistance gives better supply rejection and more room for compensation.',
    con: 'The internal node makes device matching and biasing more critical.' },
  hybrid: { idea: 'MOS gate–source voltages combined with a BJT emitter–base voltage.',
    pro: 'Flexible temperature compensation over wide ranges.',
    con: 'Needs more supply headroom and a more complex circuit.' },
};

let DATA, PAPERS, byId, paperById;
const db = { family: 'all', sort: 'year', dir: 1 };
const sc = { families: new Set(['2t', 'scm', 'hybrid']), selected: null };
const ref = { family: 'all', sort: 'year', dir: -1 };
let compare = [];

const familyOf = id => DATA.families.find(f => f.id === id);
const tag = id => `<span class="tag tag-${id}">${esc(familyOf(id).short)}</span>`;
const paperLink = (id, text) => `<a class="design-link" href="paper.html?id=${encodeURIComponent(id)}">${esc(text)}</a>`;

/* ---------- Tabs ---------- */
function showTab(name, { push = true, scroll = true } = {}) {
  if (!TABS.includes(name)) name = TABS[0];
  $$('.tab-btn').forEach(b => {
    const on = b.dataset.tab === name;
    b.classList.toggle('active', on);
    on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  });
  $$('.tab-panel').forEach(p => p.classList.toggle('active', p.id === `tab-${name}`));
  revealTab();
  if (push && location.hash !== `#${name}`) history.pushState(null, '', `#${name}`);
  if (scroll) scrollTo(0, 0);
  toc.build($(`#tab-${name}`));
}

/* ---------- Design database ---------- */
const DB_COLUMNS = [
  { key: 'label', head: 'Design' },
  { key: 'family', head: 'Type' },
  { key: 'year', head: 'Year', num: true },
  { key: 'tech_nm', head: 'Node', unit: 'nm', num: true },
  ...Object.keys(METRICS).map(k => ({ key: k, head: METRICS[k].html || METRICS[k].label, unit: METRICS[k].unit, num: true, metric: true })),
  { key: 'temp', head: 'Temp. range', unit: '°C', num: true },
];

function sortValue(d, key) {
  if (key in METRICS) return d.m[key].v;
  if (key === 'temp') return d.temp.hi - d.temp.lo;
  return d[key];
}

/** Sort with missing values always last, whichever direction is chosen. */
function sortRows(rows, get, dir) {
  return [...rows].sort((a, b) => {
    const x = get(a), y = get(b);
    if (x === null || y === null) return (x === null) - (y === null);
    return (typeof x === 'string' ? x.localeCompare(y) : x - y) * dir;
  });
}

function dbRows() {
  const q = $('#db-search').value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const tech = $('#db-tech').value, measured = $('#db-measured').checked;
  const rows = DATA.designs.filter(d => {
    if (db.family !== 'all' && d.family !== db.family) return false;
    if (tech && !d.techniques.includes(tech)) return false;
    if (measured && d.m.power_pw.sim) return false;
    const p = paperById[d.paper];
    const hay = `${d.label} ${p.title} ${p.authors} ${p.venue} ${d.year} ${familyOf(d.family).name}`.toLowerCase();
    return q.every(w => hay.includes(w));
  });
  return sortRows(rows, d => sortValue(d, db.sort), db.dir);
}

function headRow(columns, state) {
  return `<tr>${columns.map(c => {
    const sorted = state.sort === c.key ? ` aria-sort="${state.dir > 0 ? 'ascending' : 'descending'}"` : '';
    return `<th scope="col" class="${c.num ? 'num' : ''}"${sorted}><button type="button" data-sort="${c.key}">${c.head}</button>${c.unit ? `<span class="unit">${c.unit}</span>` : ''}</th>`;
  }).join('')}</tr>`;
}

function dbDesignName(d) {
  const first = (paperById[d.paper]?.authors || '').split(/,| and |;| et al/)[0].trim();
  const last = first.split(/\s+/).pop();
  return last ? `${last} ${d.year}` : d.label;
}

function renderDb() {
  const rows = dbRows();
  $('#db-table thead').innerHTML = headRow(DB_COLUMNS, db);
  $('#db-table tbody').innerHTML = rows.map(d => `<tr>${DB_COLUMNS.map(c => {
    if (c.key === 'label') {
      return `<td><span class="pick"><input type="checkbox" data-pick="${d.id}" ${compare.includes(d.id) ? 'checked' : ''} aria-label="Compare ${esc(d.label)}">${paperLink(d.paper, dbDesignName(d))}</span></td>`;
    }
    if (c.key === 'family') return `<td>${tag(d.family)}</td>`;
    if (c.metric) return `<td class="num">${metricHtml(d, c.key)}</td>`;
    if (c.key === 'temp') return `<td class="num">${d.temp.sim ? `<span class="sim" title="Simulated">${tempText(d)}*</span>` : tempText(d)}</td>`;
    return `<td class="num">${d[c.key]}</td>`;
  }).join('')}</tr>`).join('') || `<tr><td colspan="${DB_COLUMNS.length}" class="empty">No designs match. Clear the search or choose another type.</td></tr>`;
  const papers = new Set(rows.map(d => d.paper)).size;
  $('#db-count').textContent = `Showing ${rows.length} of ${DATA.designs.length} entries from ${papers} papers.`;
}

function exportCsv() {
  const metricKeys = Object.keys(METRICS);
  const head = ['design', 'type', 'year', 'node_nm', ...metricKeys, 'psrr_frequency', 'sigma_mu_kind', 'tc_trimmed_ppm',
    'cap_pf', 'temp_min_c', 'temp_max_c', 'self_start', 'startup', 'trim', 'simulated_fields', 'title', 'doi'];
  const rows = dbRows().map(d => {
    const p = paperById[d.paper];
    const sim = metricKeys.filter(k => d.m[k].sim);
    if (d.temp.sim) sim.push('temp');
    if (d.startup_sim) sim.push('startup');
    return [d.label, familyOf(d.family).short, d.year, d.tech_nm, ...metricKeys.map(k => d.m[k].v),
      d.m.psrr_db.v === null ? '' : d.m.psrr_db.at, d.m.sigma_mu_pct.v === null ? '' : d.m.sigma_mu_pct.kind, d.tc_trimmed,
      d.no_cap ? 0 : d.m.cap_pf.v, d.temp.lo, d.temp.hi, d.self_start, d.startup, d.trim, sim.join(' '), p.title, p.doi];
  });
  const cell = v => (v === null || v === undefined ? '' : /[",\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : v);
  download('vref-designs.csv', '\ufeff' + [head, ...rows].map(r => r.map(cell).join(',')).join('\r\n'), 'text/csv');
}

function renderKpis() {
  const best = key => DATA.designs.filter(d => d.m[key].v !== null && !d.m[key].sim)
    .reduce((a, b) => (b.m[key].v < a.m[key].v ? b : a));
  const cards = [['yellow', 'Designs', String(DATA.designs.length), `from ${new Set(DATA.designs.map(d => d.paper)).size} papers, ${Math.min(...DATA.designs.map(d => d.year))}–${Math.max(...DATA.designs.map(d => d.year))}`]]
    .concat([['power_pw', 'Lowest power'], ['vdd_min_v', 'Lowest supply'], ['tc_ppm', 'Lowest untrimmed TC'], ['ls_pct_v', 'Lowest line sensitivity']]
      .map(([k, name]) => { const d = best(k); return ['', name, `${fmt(d.m[k].v)} ${METRICS[k].unit}`, `${d.label}, measured`]; }));
  $('#kpis').innerHTML = cards.map(([, l, v, s]) => `<div class="kpi-card"><div class="kpi-label">${esc(l)}</div><div class="kpi-val">${esc(v)}</div><div class="kpi-sub">${esc(s)}</div></div>`).join('');
}

/* ---------- Compare ---------- */
function setCompare(ids) {
  compare = ids.filter(id => byId[id]).slice(0, 3);
  try { sessionStorage.setItem('vref-compare', JSON.stringify(compare)); } catch (_) { /* storage is optional */ }
  $('#compare-count').textContent = `${compare.length}/3`;
  $$('[data-pick]').forEach(b => { b.checked = compare.includes(b.dataset.pick); });
  renderCompare();
}

function togglePick(id) {
  if (compare.includes(id)) setCompare(compare.filter(x => x !== id));
  else if (compare.length < 3) setCompare([...compare, id]);
  else { setCompare(compare); openCompare(); }
}

function openCompare() {
  renderCompare();
  if (!$('#compare').open) $('#compare').showModal();
}

function renderCompare() {
  $('#cmp-selects').innerHTML = [0, 1, 2].map(i => `<select class="btn-neo btn-small" data-slot="${i}" aria-label="Design ${i + 1}"><option value="">Choose a design</option>${
    DATA.designs.map(d => `<option value="${d.id}" ${compare[i] === d.id ? 'selected' : ''} ${compare.includes(d.id) && compare[i] !== d.id ? 'disabled' : ''}>${esc(d.label)}</option>`).join('')}</select>`).join('');
  const ds = compare.map(id => byId[id]);
  if (!ds.length) {
    $('#cmp-body').innerHTML = '<p class="empty">Choose up to three designs here, or tick them in the database table.</p>';
    return;
  }
  const row = (name, cells, cls = []) => `<tr><th scope="row" class="plain">${name}</th>${cells.map((c, i) => `<td class="${cls[i] || ''}">${c}</td>`).join('')}</tr>`;
  const metricRows = Object.entries(METRICS).map(([k, m]) => {
    const usable = ds.map(d => (d.m[k].sim ? null : d.m[k].v));
    const values = usable.filter(v => v !== null);
    const min = values.length > 1 && !m.neutral ? Math.min(...values) : null;
    return row(`${m.html || m.label}`, ds.map(d => metricHtml(d, k, true)), usable.map(v => (v !== null && v === min ? 'best' : '')));
  });
  const text = v => (v ? esc(v) : '<span class="na">–</span>');
  $('#cmp-body').innerHTML = `<div class="table-wrap"><table id="cmp-table">
    <thead><tr><th scope="col" class="plain">Spec</th>${ds.map(d => `<th scope="col" class="plain">${paperLink(d.paper, d.label)}</th>`).join('')}</tr></thead><tbody>
    ${row('Type', ds.map(d => tag(d.family)))}
    ${row('Node', ds.map(d => `${d.tech_nm} nm`))}
    ${metricRows.join('')}
    ${row('Temp. range', ds.map(d => `${tempText(d)} °C${d.temp.sim ? '*' : ''}`))}
    ${row('Output capacitor', ds.map(d => (d.no_cap ? 'None' : `${d.m.cap_pf.v} pF`)))}
    ${row('Startup', ds.map(d => text(d.startup) + (d.startup_sim ? '*' : '')))}
    ${row('Trimming', ds.map(d => text(d.trim)))}
    ${row('Techniques', ds.map(d => d.techniques.map(t => esc(DATA.techniques.find(x => x.id === t).name)).join('<br>') || '<span class="na">–</span>'))}
    </tbody></table></div><p class="note">Green marks the best measured value in each row. * marks simulated values, which are never highlighted.</p>`;
}

/* ---------- Trade-offs ---------- */
function renderScatter() {
  const x = $('#sc-x').value, y = $('#sc-y').value, showSim = $('#sc-sim').checked, line = $('#sc-line').checked;
  const inFamily = DATA.designs.filter(d => sc.families.has(d.family));
  const reported = inFamily.filter(d => d.m[x].v !== null && d.m[y].v !== null);
  const shown = reported.filter(d => showSim || !(d.m[x].sim || d.m[y].sim));
  if (!shown.some(d => d.id === sc.selected)) sc.selected = null;
  drawScatter($('#scatter'), shown, { x, y, line, selected: sc.selected, onSelect: (id, refocus) => {
    sc.selected = sc.selected === id ? null : id;
    renderScatter();
    if (refocus) $$('#scatter .pt').find(g => shown[g.dataset.i].id === id)?.focus();
  } });
  $('#sc-title').textContent = `${METRICS[y].long || METRICS[y].label} vs ${METRICS[x].long || METRICS[x].label}`;
  $$('#sc-presets button').forEach((b, i) => b.classList.toggle('active', PRESETS[i].x === x && PRESETS[i].y === y));
  $('#sc-legend').innerHTML = [...sc.families].map(f => `<span>${legendMarker(f)}${FAMILY_STYLE[f].name}</span>`).join('')
    + (showSim ? `<span>${legendMarker('2t', true)}${legendMarker('scm', true)}${legendMarker('hybrid', true)}Hollow: at least one value simulated</span>` : '')
    + (line ? '<span><svg width="22" height="8" aria-hidden="true"><path d="M0 4H22" stroke="#151b20" stroke-width="2" stroke-opacity=".55"/></svg>Pareto line, measured designs</span>' : '');
  const notes = [`${shown.length} of ${inFamily.length} entries shown.`];
  const missing = inFamily.length - reported.length, hiddenSim = reported.length - shown.length;
  if (missing) notes.push(`${missing} hidden because the paper does not report both values${[x, y].includes('tc_ppm') ? ' (or gives TC only after trimming)' : ''}.`);
  if (hiddenSim) notes.push(`${hiddenSim} simulated hidden.`);
  if ([x, y].includes('psrr_db')) {
    const n = shown.filter(d => d.m.psrr_db.at !== '100 Hz').length;
    if (n) notes.push(`${n} quote PSRR at a frequency other than 100 Hz.`);
  }
  if ([x, y].includes('sigma_mu_pct')) notes.push('σ/µ mixes untrimmed, trimmed and simulated spreads.');
  $('#sc-note').textContent = notes.join(' ');
  const d = byId[sc.selected];
  $('#pt-detail').innerHTML = d ? `<div class="champ-card"><div class="card-head"><h3 style="margin:0">${paperLink(d.paper, d.label)} ${tag(d.family)}</h3>
      <button type="button" class="btn-neo btn-small" data-add="${d.id}">${compare.includes(d.id) ? 'Remove from compare' : 'Add to compare'}</button></div>
    <p style="margin:0 0 10px">${esc(paperById[d.paper].title)}</p>${specGrid(d)}${d.notes.length ? `<ul class="note" style="padding-left:18px">${d.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}</div>` : '';
}

function specGrid(d) {
  return `<dl class="spec-grid" style="margin:0">${Object.keys(METRICS).map(k => `<div><dt>${METRICS[k].html || METRICS[k].label}</dt><dd>${metricHtml(d, k, true)}</dd></div>`).join('')}</dl>`;
}

/* ---------- Architecture and literature ---------- */
function renderFamilies() {
  $('#fam-cards').innerHTML = ['2t', 'scm', 'hybrid'].map(id => {
    const f = familyOf(id), t = FAMILY_TEXT[id];
    const list = sortRows(DATA.designs.filter(d => d.family === id), d => d.year, 1);
    return `<div class="arch-card"><div class="card-head"><h3 style="margin:0">${esc(f.name)}</h3><button type="button" class="tag tag-${id}" data-papers="${id}">${f.papers} papers &rarr;</button></div>
      <p>${t.idea}</p><p><strong>Strength:</strong> ${t.pro}</p><p><strong>Cost:</strong> ${t.con}</p>
      <details><summary><strong>Timeline: ${list.length} database entries, ${list[0].year}–${list.at(-1).year}</strong></summary>
      <ol style="list-style:none;margin-left:0">${list.map(d => `<li><span class="mono">${d.year}</span> ${paperLink(d.paper, d.label)}: ${metricHtml(d, 'power_pw', true)} at ${metricHtml(d, 'vdd_min_v', true)}${d.techniques.length ? `; ${d.techniques.map(x => esc(DATA.techniques.find(q => q.id === x).name.toLowerCase())).join(', ')}` : ''}</li>`).join('')}</ol></details></div>`;
  }).join('');
}

function renderMatrices() {
  const heads = ['2T', 'SCM', 'Hybrid'].map(h => `<th scope="col" class="plain">${h}</th>`).join('');
  $('#start-table').innerHTML = `<thead><tr><th scope="col" class="plain">Spec</th>${heads}</tr></thead><tbody>${
    START.map(([name, ...r]) => `<tr><td>${name}</td>${r.map(k => `<td><span class="mark" aria-hidden="true">${RATING[k][0]}</span>${RATING[k][1]}</td>`).join('')}</tr>`).join('')}</tbody>`;
  $('#tech-table').innerHTML = `<thead><tr><th scope="col" class="plain">Technique</th>${heads}<th scope="col" class="plain" style="text-align:left">What it does</th></tr></thead><tbody>${
    DATA.techniques.map(t => `<tr><td>${esc(t.name)}</td>${['2t', 'scm', 'hybrid'].map((f, i) => {
      const n = DATA.designs.filter(d => d.family === f && d.techniques.includes(t.id)).length;
      const a = APPLIES[t.id][i];
      if (a === 'n') return '<td><span class="mark" aria-hidden="true">✕</span>No</td>';
      if (a === '?') return '<td><span class="mark" aria-hidden="true">△</span>Possible</td>';
      return `<td><span class="mark" aria-hidden="true">✓</span><button type="button" class="tag tag-${f}" data-tech="${t.id}" data-fam="${f}" aria-label="${n} ${f.toUpperCase()} designs using ${esc(t.name)}">${n} design${n === 1 ? '' : 's'}</button></td>`;
    }).join('')}<td style="text-align:left">${TECH_WHY[t.id]}</td></tr>`).join('')}</tbody>`;
}

const REF_COLUMNS = [
  { key: 'year', head: 'Year', num: true }, { key: 'title', head: 'Title' }, { key: 'authors', head: 'Authors' },
  { key: 'venue', head: 'Venue' }, { key: 'family', head: 'Topic' }, { key: 'doi', head: 'DOI' },
];

function renderRefs() {
  const q = $('#ref-search').value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const rows = sortRows(PAPERS.filter(p => (ref.family === 'all' || p.family === ref.family)
    && q.every(w => `${p.year} ${p.title} ${p.authors} ${p.venue} ${p.doi}`.toLowerCase().includes(w))), p => p[ref.sort], ref.dir);
  $('#ref-table thead').innerHTML = headRow(REF_COLUMNS, ref);
  $('#ref-table tbody').innerHTML = rows.map(p => `<tr><td class="num">${p.year}</td><td style="min-width:300px">${paperLink(p.id, p.title)}</td>
    <td style="min-width:180px">${esc(p.authors)}</td><td>${esc(p.venue)}</td><td>${tag(p.family)}</td>
    <td class="mono" style="font-size:.78em"><a class="design-link" href="https://doi.org/${encodeURI(p.doi)}" target="_blank" rel="noopener noreferrer">${esc(p.doi)}</a></td></tr>`).join('')
    || '<tr><td colspan="6" class="empty">No papers match. Clear the search or choose another topic.</td></tr>';
  $('#ref-count').textContent = `Showing ${rows.length} of ${PAPERS.length} papers. Select a title for its summary.`;
}

function filterButtons(el, families, current, total, onPick) {
  el.innerHTML = [`<button type="button" class="filter-btn" data-f="all">All (${total})</button>`]
    .concat(families.map(([id, name, n]) => `<button type="button" class="filter-btn" data-f="${id}">${esc(name)} (${n})</button>`)).join('');
  const mark = f => $$('button', el).forEach(b => { b.classList.toggle('active', b.dataset.f === f); b.setAttribute('aria-pressed', String(b.dataset.f === f)); });
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { mark(b.dataset.f); onPick(b.dataset.f); } });
  mark(current);
  return mark;
}

function sortable(table, state, render, firstDir) {
  $(table).addEventListener('click', e => {
    const b = e.target.closest('[data-sort]');
    if (!b) return;
    const k = b.dataset.sort;
    state.dir = state.sort === k ? -state.dir : firstDir(k);
    state.sort = k;
    render();
    $(`${table} [data-sort="${k}"]`).focus();
  });
}

/* ---------- Start ---------- */
async function init() {
  renderMath();
  toc.init();
  showTab(location.hash.slice(1), { push: false, scroll: false });
  $$('.tab-btn').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
  addEventListener('popstate', () => { if (TABS.includes(location.hash.slice(1)) || !location.hash) showTab(location.hash.slice(1), { push: false }); });
  $('.brand-group').addEventListener('click', e => { e.preventDefault(); showTab('fundamentals'); });

  const [designs, papers] = await Promise.all([loadJson('designs'), loadJson('papers')]);
  DATA = designs;
  PAPERS = papers.papers;
  byId = Object.fromEntries(DATA.designs.map(d => [d.id, d]));
  paperById = Object.fromEntries(PAPERS.map(p => [p.id, p]));

  renderKpis();
  renderMatrices();
  renderFamilies();
  drawHistory($('#history'), $('#history-legend'), PAPERS);

  // Database
  $('#db-tech').innerHTML = '<option value="">Any</option>' + DATA.techniques.map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('');
  const markDb = filterButtons($('#db-families'), ['2t', 'scm', 'hybrid'].map(f => [f, familyOf(f).short, DATA.designs.filter(d => d.family === f).length]),
    'all', DATA.designs.length, f => { db.family = f; renderDb(); });
  ['#db-search', '#db-tech', '#db-measured'].forEach(s => $(s).addEventListener('input', renderDb));
  sortable('#db-table', db, renderDb, () => 1);
  $('#db-table').addEventListener('change', e => { if (e.target.dataset.pick) togglePick(e.target.dataset.pick); });
  $('#db-csv').addEventListener('click', exportCsv);
  renderDb();

  // Trade-offs
  const options = Object.entries(METRICS).filter(([, m]) => !m.neutral).map(([k, m]) => `<option value="${k}">${esc(m.long || m.label)}</option>`).join('');
  $('#sc-x').innerHTML = options;
  $('#sc-y').innerHTML = options;
  const usePreset = p => { $('#sc-x').value = p.x; $('#sc-y').value = p.y; renderScatter(); };
  $('#sc-presets').innerHTML = PRESETS.map(p => `<button type="button" class="filter-btn">${p.name}</button>`).join('');
  $$('#sc-presets button').forEach((b, i) => b.addEventListener('click', () => usePreset(PRESETS[i])));
  $('#sc-families').innerHTML = Object.entries(FAMILY_STYLE).map(([id, s]) => `<label class="field"><input type="checkbox" value="${id}" checked> ${s.name}</label>`).join('');
  $('#sc-families').addEventListener('change', () => { sc.families = new Set($$('#sc-families input:checked').map(i => i.value)); renderScatter(); });
  ['#sc-x', '#sc-y', '#sc-sim', '#sc-line'].forEach(s => $(s).addEventListener('change', renderScatter));
  $('#pt-detail').addEventListener('click', e => { const b = e.target.closest('[data-add]'); if (b) { togglePick(b.dataset.add); renderScatter(); } });
  $('#sc-svg').addEventListener('click', () => { const s = $('#scatter svg'); if (s) download(`vref-${$('#sc-y').value}-vs-${$('#sc-x').value}.svg`, new XMLSerializer().serializeToString(s), 'image/svg+xml'); });
  usePreset(PRESETS[0]);

  // Literature
  const markRef = filterButtons($('#ref-families'), DATA.families.map(f => [f.id, f.short, f.papers]), 'all', PAPERS.length, f => { ref.family = f; renderRefs(); });
  $('#ref-search').addEventListener('input', renderRefs);
  sortable('#ref-table', ref, renderRefs, k => (k === 'year' ? -1 : 1));
  renderRefs();

  // Links between sections
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-goto], [data-tech], [data-papers]');
    if (!b) return;
    if (b.dataset.goto) { showTab(b.dataset.goto); document.getElementById(b.dataset.scroll)?.scrollIntoView(); }
    if (b.dataset.tech) {
      $('#db-tech').value = b.dataset.tech; $('#db-search').value = ''; $('#db-measured').checked = false;
      db.family = b.dataset.fam; markDb(db.family); renderDb(); showTab('database');
    }
    if (b.dataset.papers) { ref.family = b.dataset.papers; $('#ref-search').value = ''; markRef(ref.family); renderRefs(); $('#papers').scrollIntoView({ behavior: 'smooth' }); }
  });

  // Compare
  $('#compare-open').addEventListener('click', openCompare);
  $('#cmp-close').addEventListener('click', () => $('#compare').close());
  $('#cmp-clear').addEventListener('click', () => setCompare([]));
  $('#compare').addEventListener('click', e => { if (e.target === $('#compare')) $('#compare').close(); });
  $('#cmp-selects').addEventListener('change', e => {
    const slots = $$('#cmp-selects select').map(s => s.value).filter(Boolean);
    setCompare(slots);
    $(`#cmp-selects [data-slot="${e.target.dataset.slot}"]`)?.focus();
  });
  let saved = [];
  try { saved = JSON.parse(sessionStorage.getItem('vref-compare') || '[]'); } catch (_) { /* start empty */ }
  setCompare(Array.isArray(saved) ? saved : []);

  document.addEventListener('keydown', e => {
    if (typing(e) || $('#compare').open) return;
    if (e.key.toLowerCase() === 't') toc.toggle();
    if (e.key.toLowerCase() === 'c') openCompare();
  });
  toc.build($('.tab-panel.active'));
}

init().catch(showLoadError);
