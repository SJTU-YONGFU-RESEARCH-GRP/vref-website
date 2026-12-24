/* Guided tour (adapted from flip-flop-website/tour.js). */
(function () {
  'use strict';
  const KEY = 'vref_lab_tour_seen_v1';
  const STEPS = [
    { tab: 'fundamentals', sel: '.tabs-bar', title: 'Welcome to VREF LAB', body: 'The four tabs go from how picowatt voltage references work, to published designs, to charts, to the papers behind them.' },
    { tab: 'fundamentals', sel: '#arch-basics', title: 'Three architectures', body: 'Schematics and output equations for 2T, SCM and hybrid references.' },
    { tab: 'database', sel: '#tab-database .toolbar', title: 'Find a design', body: 'Search, or filter by type and technique. Select a column heading to sort, and tick up to three designs to compare them.' },
    { tab: 'tradeoffs', sel: '#sc-presets', title: 'See the trade-offs', body: 'Pick a preset or set your own axes. Lower left is better, and hollow markers are simulated. Select a point for its full specs.' },
    { tab: 'literature', sel: '#tech-matrix', title: 'Which technique fits', body: 'See which compensation techniques have been published for each architecture. Select a count to list the designs.' },
    { tab: 'literature', sel: '#papers .toolbar', title: '90 summarised papers', body: 'Search the library and select a title to read its summary.' },
  ];
  let idx = 0, active = false, spot, card, before;

  function build() {
    if (spot) return;
    spot = document.createElement('div');
    spot.className = 'ff-tour-spotlight';
    card = document.createElement('div');
    card.className = 'ff-tour-card';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', 'Site tour');
    document.body.append(spot, card);
    addEventListener('resize', () => active && place());
    addEventListener('scroll', () => active && place(), { passive: true });
    document.addEventListener('keydown', e => {
      if (!active) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
    });
    card.addEventListener('click', e => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (act === 'close') close();
      if (act === 'next') go(1);
      if (act === 'back') go(-1);
    });
  }

  function place() {
    const r = document.querySelector(STEPS[idx].sel).getBoundingClientRect();
    const top = Math.max(4, r.top - 6), bottom = Math.min(innerHeight - 4, r.bottom + 6);
    const left = Math.max(4, r.left - 6), right = Math.min(innerWidth - 4, r.right + 6);
    Object.assign(spot.style, { top: `${top}px`, left: `${left}px`, width: `${right - left}px`, height: `${Math.max(30, bottom - top)}px` });
    const w = Math.min(360, innerWidth - 24), h = card.offsetHeight;
    // Below the target if it fits, else above, else over its lower edge.
    const y = bottom + 12 + h < innerHeight ? bottom + 12 : top - 12 - h > 0 ? top - 12 - h : innerHeight - h - 16;
    Object.assign(card.style, { width: `${w}px`, left: `${Math.max(12, Math.min(left, innerWidth - w - 12))}px`, top: `${y}px` });
  }

  function render() {
    const s = STEPS[idx], last = idx === STEPS.length - 1;
    document.querySelector(`.tab-btn[data-tab="${s.tab}"]:not(.active)`)?.click();
    card.innerHTML = `<div class="ff-tour-head"><span class="tag tag-yellow">${idx + 1} / ${STEPS.length}</span>
        <button type="button" class="ff-tour-close" data-act="close" aria-label="Close tour">&times;</button></div>
      <h3 class="ff-tour-title">${s.title}</h3><p class="ff-tour-body">${s.body}</p>
      <div class="ff-tour-actions"><button type="button" class="btn-neo" data-act="back" ${idx ? '' : 'style="visibility:hidden"'}>Back</button>
        <button type="button" class="btn-neo btn-cyan" data-act="next">${last ? 'Finish' : 'Next'}</button></div>`;
    document.querySelector(s.sel).scrollIntoView({ block: 'center' });
    place();
    card.querySelector('[data-act="next"]').focus({ preventScroll: true });
  }

  function go(step) {
    if (idx + step < 0) return;
    if (idx + step >= STEPS.length) { close(); return; }
    idx += step;
    render();
  }

  function start() {
    build();
    before = document.activeElement;
    idx = 0;
    active = true;
    spot.style.display = card.style.display = 'block';
    render();
  }

  function close() {
    active = false;
    spot.style.display = card.style.display = 'none';
    try { localStorage.setItem(KEY, '1'); } catch (_) { /* storage is optional */ }
    before?.focus?.({ preventScroll: true });
  }

  document.getElementById('tour-btn').addEventListener('click', start);
  // Offer it once, on a first visit that did not follow a link to a specific tab.
  try {
    if (!localStorage.getItem(KEY) && !location.hash) setTimeout(() => { if (!active && !document.querySelector('dialog[open]')) start(); }, 900);
  } catch (_) { /* no storage: never auto-start */ }
})();
