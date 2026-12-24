/* Summary page for one paper: paper.html?id=<slug>. Digest HTML is escaped by the build script. */
'use strict';

function itemsHtml(items) {
  let html = '', open = false;
  for (const [kind, body] of items) {
    if (kind === 'li' && !open) { html += '<ul>'; open = true; }
    if (kind !== 'li' && open) { html += '</ul>'; open = false; }
    html += kind === 'li' ? `<li>${body}</li>` : `<p>${body}</p>`;
  }
  return html + (open ? '</ul>' : '');
}

function specsHtml(designs, techniques) {
  return designs.map(d => {
    const extra = [
      ['Node', `${d.tech_nm} nm`],
      ['Temp. range', `${tempText(d)} °C${d.temp.sim ? '*' : ''}`],
      ['Output capacitor', d.no_cap ? 'None' : `${d.m.cap_pf.v} pF`],
      ['Startup', d.startup ? esc(d.startup) + (d.startup_sim ? '*' : '') : ''],
      ['Output noise', d.m.noise_uv.v === null ? '' : `${fmt(d.m.noise_uv.v)} ${d.m.noise_uv.psd ? 'µV/√Hz' : 'µV'}${d.m.noise_uv.sim ? '*' : ''}`],
      ['Trimming', esc(d.trim)],
    ].filter(([, v]) => v);
    return `${d.variant ? `<h3>${esc(d.variant)}</h3>` : ''}<dl class="spec-grid" style="margin:0 0 10px">${
      Object.keys(METRICS).map(k => `<div><dt>${METRICS[k].html || METRICS[k].label}</dt><dd>${metricHtml(d, k, true)}</dd></div>`).join('')}${
      extra.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${
      d.techniques.length ? `<p><strong>Techniques:</strong> ${d.techniques.map(t => esc(techniques.find(x => x.id === t).name)).join(', ')}</p>` : ''}${
      d.notes.length ? `<ul class="note">${d.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}`;
  }).join('') + '<p class="note">* simulated. A dash means not reported. T means trimmed, C across corner wafers. PSRR is at 100 Hz unless marked.</p>';
}

/* Schematic captions: which colours and symbols a drawing uses. */
const SCHEM_KEY = {
  src: '<i class="chip" style="background:#fff0b9"></i>Current source',
  load: '<i class="chip" style="background:#e2dfff"></i>Active load',
  aux: '<i class="chip" style="background:#dcebf5"></i>Regulation, bias, start-up or trimming',
  native: '<i class="bar"></i><i class="bar thick"></i>Heavy channel bar: native, near-zero threshold',
  hvt: '<i class="bar thick"></i><i class="bar"></i>Heavy gate bar: high threshold or thick oxide',
};
const subscripts = s => esc(s).replace(/\bV(REF|DD|TH|BODY|x|X|A|B)\b/g, 'V<sub>$1</sub>');

function schematicsHtml(list, label) {
  return (list || []).map(s => `
    <figure class="schem">
      <div class="schem-img"><img style="--w:${s.width}px" src="figures/schematics/${s.file}" width="${s.width}" height="${s.height}" alt="Core circuit of ${esc(label)}${s.variant ? ` (${s.variant})` : ''}. ${esc(s.note)}"></div>
      <figcaption>
        ${s.variant ? `<h3>${s.variant}</h3>` : ''}
        ${s.note ? `<p>${subscripts(s.note)}</p>` : ''}
        <ul class="schem-key">${Object.keys(SCHEM_KEY).filter(k => s.kinds.includes(k)).map(k => `<li>${SCHEM_KEY[k]}</li>`).join('')}</ul>
        <p class="note">Redrawn for this site from ${esc(s.source)} of the paper. Body connections are drawn only where they affect how the circuit works.</p>
      </figcaption>
    </figure>`).join('');
}

async function initPaper() {
  toc.init();
  document.addEventListener('keydown', e => { if (!typing(e) && e.key.toLowerCase() === 't') toc.toggle(); });
  const [{ designs, techniques }, { papers, families }, digests, schematics] = await Promise.all(['designs', 'papers', 'digests', 'schematics'].map(loadJson));
  const id = new URLSearchParams(location.search).get('id');
  const paper = papers.find(p => p.id === id);
  const main = $('#paper');
  if (!paper) {
    main.innerHTML = '<div class="section-card"><h2>Paper not found</h2><p>This link does not match a paper in the library. <a class="design-link" href="index.html#literature">Browse all papers</a>.</p></div>';
    return;
  }
  document.title = `${paper.label} · VREF LAB`;
  const d = digests[id], own = designs.filter(x => x.paper === id), fam = families.find(f => f.id === paper.family);
  const card = (title, html) => (html ? `<div class="section-card"><h2>${title}</h2>${html}</div>` : '');
  main.innerHTML = `
    <p style="margin:0 0 12px"><a class="design-link" href="index.html#literature">&larr; All papers</a></p>
    <div class="section-card">
      <h1 class="paper-title">${esc(paper.title)}</h1>
      <p>${esc(paper.authors)}</p>
      <p><span class="tag tag-${fam.id}">${esc(fam.short)}</span> ${esc(paper.venue)}, ${paper.year} · <a class="design-link mono" href="https://doi.org/${encodeURI(paper.doi)}" target="_blank" rel="noopener noreferrer">${esc(paper.doi)}</a></p>
      <p class="note">AI-assisted summary; check the original paper before relying on it. Numbers in square brackets refer to that paper's own reference list.</p>
    </div>
    ${card('Specs', own.length ? specsHtml(own, techniques) : '')}
    ${card('Schematic', schematicsHtml(schematics[id], paper.label))}
    ${card('In short', itemsHtml(d.tldr))}
    ${card('Problem', itemsHtml(d.problem))}
    ${card('Contributions', itemsHtml(d.contributions))}
    <div class="section-card"><div class="pc"><div><h2>Strengths</h2>${itemsHtml(d.pros)}</div><div><h2>Weaknesses</h2>${itemsHtml(d.cons)}</div></div></div>
    ${card('Limitations and future work', itemsHtml(d.limitations))}`;
  renderMath(main);
  toc.build(main);
}

initPaper().catch(showLoadError);
revealTab();
