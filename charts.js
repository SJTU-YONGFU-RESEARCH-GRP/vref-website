/* SVG charts: the trade-off scatter and the publication history. */
'use strict';

const FAMILY_STYLE = {
  '2t':   { name: '2T', color: '#0d9488', shape: 'circle' },
  scm:    { name: 'SCM', color: '#6f5fe0', shape: 'square' },
  hybrid: { name: 'Hybrid', color: '#c9472b', shape: 'triangle' },
};
const INK = '#151b20', PAPER = '#fffaf0';

function markerSvg(shape, x, y, r, attrs) {
  if (shape === 'square') return `<rect x="${x - r * 0.9}" y="${y - r * 0.9}" width="${r * 1.8}" height="${r * 1.8}" rx="1.5" ${attrs}/>`;
  if (shape === 'triangle') return `<path d="M${x} ${y - r * 1.15}L${x + r * 1.1} ${y + r * 0.85}H${x - r * 1.1}Z" stroke-linejoin="round" ${attrs}/>`;
  return `<circle cx="${x}" cy="${y}" r="${r}" ${attrs}/>`;
}

function familyMarker(family, x, y, r, simulated) {
  const s = FAMILY_STYLE[family];
  return markerSvg(s.shape, x, y, r, simulated
    ? `fill="${PAPER}" stroke="${s.color}" stroke-width="2.2"`
    : `fill="${s.color}" stroke="${PAPER}" stroke-width="1.5"`);
}

function legendMarker(family, simulated = false) {
  return `<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">${familyMarker(family, 8, 8, 5.5, simulated)}</svg>`;
}

/** Designs that no other point beats on both axes (lower is better on each). */
function paretoFront(points) {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  let best = Infinity;
  return sorted.filter(p => (p.y < best ? ((best = p.y), true) : false));
}

function axisScale(values, log) {
  let lo = Math.min(...values), hi = Math.max(...values);
  if (log) { lo = Math.log10(lo); hi = Math.log10(hi); }
  const pad = (hi - lo || 1) * 0.07;
  lo -= pad; hi += pad;
  const ticks = [];
  if (log) {
    const steps = hi - lo < 2.2 ? [1, 2, 5] : [1];
    for (let e = Math.floor(lo); e <= Math.ceil(hi); e++) {
      for (const k of steps) {
        const v = Math.log10(k) + e;
        if (v >= lo && v <= hi) ticks.push([v, Number((k * 10 ** e).toPrecision(1))]);
      }
    }
  } else {
    const raw = (hi - lo) / 6, mag = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 5, 10].map(k => k * mag).find(s => s >= raw);
    for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) ticks.push([v, Number(v.toFixed(6))]);
  }
  return { ticks, pos: v => ((log ? Math.log10(v) : v) - lo) / (hi - lo) };
}

/** Pick label positions that do not cover markers or other labels. */
function placeLabels(labels, points, box) {
  const taken = points.map(p => [p.px - 7, p.py - 7, p.px + 7, p.py + 7]);
  const offsets = [[11, 4], [-11, 4], [0, -13], [0, 21], [11, -10], [-11, -10], [11, 18], [-11, 18],
    [16, -24], [-16, -24], [16, 32], [-16, 32], [26, -38], [-26, -38], [26, 46], [-26, 46]];
  const out = [];
  for (const p of labels) {
    const w = p.d.label.length * 6.5 + 4;
    for (const [dx, dy] of offsets) {
      const anchor = dx > 0 ? 'start' : dx < 0 ? 'end' : 'middle';
      const x0 = p.px + dx - (dx > 0 ? 0 : dx < 0 ? w : w / 2), y1 = p.py + dy + 3;
      const r = [x0, y1 - 14, x0 + w, y1];
      if (r[0] < box.l + 2 || r[2] > box.r - 2 || r[1] < box.t || r[3] > box.b - 2) continue;
      if (taken.some(t => r[2] > t[0] && r[0] < t[2] && r[3] > t[1] && r[1] < t[3])) continue;
      taken.push(r);
      out.push({ p, x: p.px + dx, y: p.py + dy, anchor, lead: Math.hypot(dx, dy) > 24 });
      break;
    }
  }
  return out;
}

function axisTitle(key) {
  const m = METRICS[key];
  return `${m.long || m.label} (${m.unit})`;
}

function drawScatter(el, designs, { x, y, line, selected, onSelect }) {
  const mx = METRICS[x], my = METRICS[y];
  const pts = designs.map(d => ({ d, x: d.m[x].v, y: d.m[y].v, sim: d.m[x].sim || d.m[y].sim }));
  if (!pts.length) {
    el.innerHTML = '<div class="empty">No designs match these settings. Turn on another family or show simulated designs.</div>';
    return { front: [] };
  }
  const W = 900, H = 500, box = { l: 78, r: W - 18, t: 16, b: H - 58 };
  const sx = axisScale(pts.map(p => p.x), mx.log), sy = axisScale(pts.map(p => p.y), my.log);
  pts.forEach(p => {
    p.px = box.l + sx.pos(p.x) * (box.r - box.l);
    p.py = box.b - sy.pos(p.y) * (box.b - box.t);
  });
  const front = paretoFront(pts.filter(p => !p.sim));
  const grid = sx.ticks.map(([v, t]) => {
    const px = box.l + sx.pos(mx.log ? 10 ** v : v) * (box.r - box.l);
    return `<line x1="${px}" x2="${px}" y1="${box.t}" y2="${box.b}" stroke="${INK}" stroke-opacity=".12"/>
      <text x="${px}" y="${box.b + 20}" text-anchor="middle" font-size="12.5" font-weight="600" fill="#536471">${fmt(t)}</text>`;
  }).join('') + sy.ticks.map(([v, t]) => {
    const py = box.b - sy.pos(my.log ? 10 ** v : v) * (box.b - box.t);
    return `<line x1="${box.l}" x2="${box.r}" y1="${py}" y2="${py}" stroke="${INK}" stroke-opacity=".12"/>
      <text x="${box.l - 9}" y="${py + 4}" text-anchor="end" font-size="12.5" font-weight="600" fill="#536471">${fmt(t)}</text>`;
  }).join('');
  const path = line && front.length > 1
    ? `<polyline points="${front.map(p => `${p.px},${p.py}`).join(' ')}" fill="none" stroke="${INK}" stroke-width="2" stroke-opacity=".55"/>` : '';
  const named = pts.filter(p => p.d.id === selected || (line && front.includes(p)));
  const labels = placeLabels(named, pts, box).map(l => `
    ${l.lead ? `<line x1="${l.p.px}" y1="${l.p.py}" x2="${l.x}" y2="${l.y - 4}" stroke="${INK}" stroke-opacity=".4"/>` : ''}
    <text x="${l.x}" y="${l.y}" text-anchor="${l.anchor}" font-size="12" font-weight="700" fill="${INK}" stroke="${PAPER}" stroke-width="3.5" paint-order="stroke">${esc(l.p.d.label)}</text>`).join('');
  const marks = pts.map((p, i) => `
    <g class="pt${p.d.id === selected ? ' on' : ''}" data-i="${i}" tabindex="0" role="button" aria-label="${esc(`${p.d.label}: ${mx.label} ${p.x} ${mx.unit}, ${my.label} ${p.y} ${my.unit}${p.sim ? ', simulated' : ''}`)}">
      <circle class="halo" cx="${p.px}" cy="${p.py}" r="12" fill="transparent" stroke="${INK}" stroke-opacity="0" stroke-width="2"/>
      ${familyMarker(p.d.family, p.px, p.py, 6, p.sim)}
    </g>`).join('');
  el.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="Inter, sans-serif" role="group" aria-label="${esc(`${axisTitle(y)} against ${axisTitle(x)}`)}">
    <rect width="${W}" height="${H}" fill="${PAPER}"/>${grid}
    <path d="M${box.l} ${box.t}V${box.b}H${box.r}" fill="none" stroke="${INK}" stroke-width="1.5"/>
    <text x="${(box.l + box.r) / 2}" y="${H - 14}" text-anchor="middle" font-size="13.5" font-weight="700" fill="${INK}">${esc(axisTitle(x))}</text>
    <text transform="translate(20 ${(box.t + box.b) / 2}) rotate(-90)" text-anchor="middle" font-size="13.5" font-weight="700" fill="${INK}">${esc(axisTitle(y))}</text>
    ${path}${marks}<g pointer-events="none">${labels}</g></svg>`;

  $$('.pt', el).forEach(g => {
    const p = pts[g.dataset.i];
    const html = `<b>${esc(p.d.label)} · ${FAMILY_STYLE[p.d.family].name}</b>${[x, y].map(k => `${esc(METRICS[k].long || METRICS[k].label)}: ${metricHtml(p.d, k, true)}`).join('<br>')}`;
    g.addEventListener('pointermove', e => tip.show(html, e.clientX, e.clientY));
    g.addEventListener('pointerleave', () => tip.hide());
    g.addEventListener('focus', () => { const r = g.getBoundingClientRect(); tip.show(html, r.right, r.top); });
    g.addEventListener('blur', () => tip.hide());
    g.addEventListener('click', () => onSelect(p.d.id));
    g.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(p.d.id, true); }
    });
  });
  return { front };
}

const HISTORY_GROUPS = [
  { name: 'Picowatt references in the database', color: '#22bfd7', test: p => p.has_specs },
  { name: 'Other voltage-reference papers', color: '#ffc83e', test: p => !p.has_specs && !['bodybias', 'application'].includes(p.family) },
  { name: 'Background: IoT systems and body bias', color: '#b7df69', test: p => ['bodybias', 'application'].includes(p.family) },
];

function drawHistory(el, legendEl, papers) {
  const first = Math.floor(Math.min(...papers.map(p => p.year)) / 5) * 5;
  const last = Math.max(...papers.map(p => p.year));
  const bins = [];
  for (let y = first; y <= last; y += 5) {
    const inBin = papers.filter(p => p.year >= y && p.year < y + 5);
    bins.push({ label: `${y}–${String(y + 4).slice(2)}`, total: inBin.length, parts: HISTORY_GROUPS.map(g => inBin.filter(g.test).length) });
  }
  const W = 900, H = 320, l = 46, r = W - 12, t = 24, b = H - 36;
  const top = Math.ceil(Math.max(...bins.map(d => d.total)) / 10) * 10;
  const y = v => b - (v / top) * (b - t), step = (r - l) / bins.length, bw = Math.min(54, step * 0.62);
  let svg = `<rect x="${l}" y="${t}" width="${r - l}" height="${b - t}" fill="${PAPER}" stroke="${INK}" stroke-width="2"/>`;
  for (let v = 0; v <= top; v += 10) {
    svg += `<line x1="${l}" x2="${r}" y1="${y(v)}" y2="${y(v)}" stroke="${INK}" stroke-opacity="${v ? 0.16 : 0.6}" ${v ? 'stroke-dasharray="4 4"' : ''}/>
      <text x="${l - 8}" y="${y(v) + 4}" text-anchor="end" font-size="12" font-weight="700" font-family="JetBrains Mono, monospace" fill="${INK}">${v}</text>`;
  }
  bins.forEach((d, i) => {
    const x = l + step * i + (step - bw) / 2;
    let sum = 0;
    d.parts.forEach((n, k) => {
      if (!n) return;
      const y1 = y(sum), y0 = y(sum + n);
      sum += n;
      svg += `<rect class="bar" data-tip="${esc(`<b>${d.label}</b>${HISTORY_GROUPS[k].name}: ${n}`)}" x="${x}" y="${y0}" width="${bw}" height="${Math.max(1, y1 - y0)}" fill="${HISTORY_GROUPS[k].color}" stroke="${INK}" stroke-width="1.5"/>`;
    });
    if (d.total) svg += `<text x="${x + bw / 2}" y="${y(d.total) - 6}" text-anchor="middle" font-size="12.5" font-weight="800" font-family="JetBrains Mono, monospace" fill="${INK}">${d.total}</text>`;
    svg += `<text x="${x + bw / 2}" y="${b + 20}" text-anchor="middle" font-size="12" font-weight="700" font-family="JetBrains Mono, monospace" fill="${INK}">${d.label}</text>`;
  });
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Papers in the library per five-year period, from ${first} to ${last}">${svg}</svg>`;
  $$('.bar', el).forEach(bar => {
    bar.addEventListener('pointermove', e => tip.show(bar.dataset.tip, e.clientX, e.clientY));
    bar.addEventListener('pointerleave', () => tip.hide());
  });
  legendEl.innerHTML = HISTORY_GROUPS.map(g => `<span><svg width="14" height="14" aria-hidden="true"><rect x="1" y="1" width="12" height="12" rx="2" fill="${g.color}" stroke="${INK}" stroke-width="1.5"/></svg>${g.name}</span>`).join('');
}
