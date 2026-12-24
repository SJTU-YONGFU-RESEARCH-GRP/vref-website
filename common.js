/* Helpers shared by index.html and paper.html. */
'use strict';

const METRICS = {
  power_pw:     { label: 'Power', unit: 'pW', log: true },
  vref_mv:      { label: 'VREF', html: 'V<sub>REF</sub>', unit: 'mV', neutral: true },
  vdd_min_v:    { label: 'Min. VDD', html: 'Min. V<sub>DD</sub>', unit: 'V' },
  tc_ppm:       { label: 'TC', long: 'Untrimmed TC', unit: 'ppm/°C', log: true },
  ls_pct_v:     { label: 'LS', long: 'Line sensitivity', unit: '%/V', log: true },
  psrr_db:      { label: 'PSRR', unit: 'dB' },
  sigma_mu_pct: { label: 'σ/µ', unit: '%', log: true },
  area_um2:     { label: 'Area', unit: 'µm²', log: true },
};

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function fmt(v) {
  const s = Math.abs(v) >= 1000 ? v.toLocaleString('en-US') : String(v);
  return s.replace(/^-/, '−');
}

/** Table cell text for one metric, with its simulated, trimmed and frequency marks. */
function metricHtml(design, key, withUnit = false) {
  const m = design.m[key];
  if (m.v === null) {
    if (key === 'tc_ppm' && design.tc_trimmed !== null) {
      return `${fmt(design.tc_trimmed)}${withUnit ? ' ppm/°C' : ''} <span class="na" title="Reported after trimming only">T</span>`;
    }
    return '<span class="na" title="Not reported">–</span>';
  }
  let s = fmt(m.v) + (withUnit ? ` ${METRICS[key].unit}` : '');
  if (key === 'psrr_db' && m.at !== '100 Hz') s += ` <span class="na">@${esc(m.at)}</span>`;
  if (key === 'sigma_mu_pct' && m.kind === 'trimmed') s += ' <span class="na" title="Trimmed">T</span>';
  if (key === 'sigma_mu_pct' && m.kind === 'corner wafers') s += ' <span class="na" title="Across corner wafers">C</span>';
  return m.sim ? `<span class="sim" title="Simulated">${s}*</span>` : s;
}

function tempText(d) {
  return `${fmt(d.temp.lo)} to ${fmt(d.temp.hi)}`;
}

function renderMath(root = document) {
  if (typeof katex === 'undefined') return;
  $$('.tex, .tex-block', root).forEach(el => {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    katex.render(el.textContent, el, { throwOnError: false, displayMode: el.classList.contains('tex-block') });
  });
}

async function loadJson(name) {
  const res = await fetch(`data/${name}.json`);
  if (!res.ok) throw new Error(`${name}.json: HTTP ${res.status}`);
  return res.json();
}

function showLoadError(err) {
  console.error(err);
  const box = document.createElement('div');
  box.className = 'section-card';
  box.innerHTML = '<h2>The data could not be loaded</h2><p>If you opened this file directly, serve the folder over HTTP instead: <code>python3 -m http.server 8765</code>, then open <code>http://localhost:8765/</code>.</p>';
  $('main').prepend(box);
}

function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const tip = {
  show(html, x, y) {
    const el = $('#tip');
    if (!el) return;
    el.innerHTML = html;
    el.style.display = 'block';
    const r = el.getBoundingClientRect();
    el.style.left = `${Math.max(8, Math.min(x + 14, innerWidth - r.width - 8))}px`;
    el.style.top = `${y + r.height + 22 > innerHeight ? Math.max(8, y - r.height - 12) : y + 14}px`;
  },
  hide() { const el = $('#tip'); if (el) el.style.display = 'none'; },
};

/* Reading progress, contents drawer and back-to-top. */
const toc = {
  headings: [],
  build(root) {
    this.headings = $$('h2', root).filter(h => h.offsetParent);
    this.headings.forEach((h, i) => { if (!h.id) h.id = `s-${root.id || 'page'}-${i}`; });
    $('#ff-toc-list').innerHTML = this.headings
      .map(h => `<li><a class="ff-toc-link" href="#${h.id}">${esc(h.textContent)}</a></li>`).join('');
    this.update();
  },
  toggle(force) {
    const open = $('#ff-toc-panel').classList.toggle('open', force);
    $('#ff-toc-trigger').setAttribute('aria-expanded', String(open));
  },
  update() {
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const pct = Math.round(Math.min(1, Math.max(0, scrollY / max)) * 100);
    $('#ff-progress-bar').style.width = `${pct}%`;
    $('#ff-toc-pct').textContent = `${pct}%`;
    $('#ff-back-to-top').style.display = scrollY > 260 ? 'inline-flex' : 'none';
    let current = this.headings[0];
    for (const h of this.headings) if (h.getBoundingClientRect().top <= 140) current = h;
    $$('.ff-toc-link').forEach(a => a.classList.toggle('active', !!current && a.hash === `#${current.id}`));
  },
  init() {
    $('#ff-toc-trigger').addEventListener('click', () => this.toggle());
    $('#ff-back-to-top').addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));
    $('#ff-toc-list').addEventListener('click', e => {
      const a = e.target.closest('a');
      if (!a) return;
      e.preventDefault();
      document.getElementById(a.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
      this.toggle(false);
    });
    addEventListener('scroll', () => this.update(), { passive: true });
  },
};

/* On narrow screens the tab bar scrolls sideways: centre the active tab. */
function revealTab() {
  const bar = $('.tabs-inner'), tab = $('.tab-btn.active');
  if (bar && tab) bar.scrollLeft = tab.offsetLeft - bar.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2;
}
// Tab widths change when the web font arrives and as the active style fades in, so follow them.
const tabSizes = new ResizeObserver(revealTab);
$$('.tab-btn').forEach(b => tabSizes.observe(b));

/* Live star count from GitHub, kept for five minutes. Without an answer the button shows no number. */
async function showStars() {
  const KEY = 'vref_stars', badge = $('#star-count'), link = badge.closest('a');
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* storage is off or unreadable */ }
  let n = saved && Date.now() - saved.at < 3e5 ? saved.n : null;
  if (!Number.isInteger(n)) {
    try {
      const reply = await fetch(`https://api.github.com/repos${new URL(link.href).pathname}`);
      n = (await reply.json()).stargazers_count;
    } catch { /* offline or blocked */ }
    if (!Number.isInteger(n)) return;
    try { localStorage.setItem(KEY, JSON.stringify({ n, at: Date.now() })); } catch { /* storage is off */ }
  }
  badge.textContent = n.toLocaleString('en-US');
  badge.hidden = false;
  link.setAttribute('aria-label', `Star on GitHub, ${n} ${n === 1 ? 'star' : 'stars'} so far`);
}
showStars();

function typing(e) {
  return e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
}
