/* NEELAXMI biology tags: {{bio:{"diagram":"..."}:bio}}  Schematic SVG. Not expert-verified: check before use. */
(function (root) {
  const TAG = /\{\{bio:([\s\S]+?):bio\}\}/g;
  const need = (c, m) => { if (!c) throw new Error(m); };
  const E = (x, y, rx, ry, f = 'none') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"/>`;
  const P = (d, f = 'none', x = '') => `<path d="${d}" fill="${f}" ${x}/>`;
  const T = (x, y, t, a = 'middle') => `<text x="${x}" y="${y}" text-anchor="${a}" fill="#000" stroke="none" font-size="11">${t}</text>`;
  const ring = (n, r, fn) => [...Array(n)].map((_, i) => { const a = i * 2 * Math.PI / n; return fn(90 + r * Math.cos(a), 110 + r * Math.sin(a), a * 180 / Math.PI); }).join('');
  const tube = (d, c) => P(d, 'none', `stroke="${c}" stroke-width="9" stroke-linecap="round"`);

  // part: [name, svg, anchorX, anchorY]; drawing area is 180 x 220, painted in order
  const DIAGRAMS = {
    animal_cell: [
      ['plasma membrane', E(90, 110, 85, 95, '#fdeee4'), 30, 43], ['nucleus', E(90, 100, 32, 30, '#c9b6e4'), 112, 85], ['nucleolus', E(85, 103, 9, 9, '#7d5ba6'), 85, 103],
      ['mitochondrion', E(45, 145, 22, 11, '#f4a261') + P('M28,145l7,-7l7,12l7,-12l7,12l6,-7'), 40, 145],
      ['rough endoplasmic reticulum', P('M55,75q35,-35 75,0M48,65q42,-42 90,0'), 120, 44], ['Golgi apparatus', P('M112,145q20,12 40,0M114,155q18,12 36,0M116,165q16,12 32,0'), 135, 162],
      ['lysosome', E(70, 175, 10, 10, '#e76f51'), 70, 175], ['centriole', P('M135,95h18v7h-18zM148,106h7v18h-7z', '#888'), 144, 98], ['ribosomes', [[45,100],[52,112],[100,185],[112,180],[40,90]].map(p => E(...p, 2, 2, '#000')).join(''), 106, 183]],
    plant_cell: [
      ['cell wall', P('M10,15H170V205H10Z', '#cfe8b0'), 10, 30], ['plasma membrane', P('M18,23H162V197H18Z', '#f1f8e9'), 162, 40], ['central vacuole', E(100, 125, 45, 55, '#cde7ff'), 100, 140],
      ['nucleus', E(48, 60, 22, 22, '#c9b6e4'), 48, 60], ['chloroplast', E(125, 48, 24, 13, '#6bbf59') + P('M110,44v8M118,41v14M126,41v14M134,41v14'), 125, 48],
      ['mitochondrion', E(45, 165, 20, 10, '#f4a261'), 45, 165], ['Golgi apparatus', P('M95,188q15,8 30,0M98,194q12,6 24,0'), 120, 190]],
    heart: [ // viewer's left = right side of the heart
      ['superior vena cava', tube('M45,15V75', '#3a6fd8'), 45, 25], ['inferior vena cava', tube('M45,205V105', '#3a6fd8'), 45, 195], ['pulmonary veins', tube('M172,85H130', '#d84a4a'), 165, 85],
      ['right atrium', E(55, 90, 28, 27, '#a9c4f5'), 38, 90], ['left atrium', E(122, 88, 28, 25, '#f5b0b0'), 132, 78],
      ['right ventricle', P('M30,120H86V195Q40,175 30,120Z', '#a9c4f5'), 55, 150], ['left ventricle', P('M94,120H150Q145,180 94,200Z', '#f5b0b0'), 125, 150],
      ['interventricular septum', P('M86,120H94V200L86,195Z', '#b5651d'), 90, 175], ['pulmonary artery', tube('M75,125V55H20', '#3a6fd8'), 22, 55], ['aorta', tube('M105,125V35Q125,10 145,35V60', '#d84a4a'), 128, 22]],
    nephron: [
      ["Bowman's capsule", P('M45,15a28,28 0 1,0 14,50l-8,-12a14,14 0 1,1 -4,-26Z', '#ffe8a3'), 22, 38], ['glomerulus', E(42, 40, 13, 13, '#e76f51'), 42, 40],
      ['proximal convoluted tubule', tube('M56,58q25,15 10,-15t20,-5t5,25', '#e9c46a'), 72, 35], ['descending limb of loop of Henle', tube('M91,63V185', '#8ecae6'), 91, 120],
      ['ascending limb of loop of Henle', tube('M91,185q8,18 18,0V75', '#219ebc'), 109, 140], ['distal convoluted tubule', tube('M109,75q-5,-40 18,-20t20,-10t12,8', '#90be6d'), 128, 55],
      ['collecting duct', tube('M160,40V210', '#b08968'), 160, 130]],
    eye: [
      ['sclera', E(95, 110, 75, 75, '#eee'), 95, 36], ['choroid', E(95, 110, 68, 68, '#b5838d'), 95, 177], ['retina', E(95, 110, 62, 62, '#ffd6a5'), 120, 166], ['vitreous humour', E(95, 110, 55, 55, '#e8f4fd'), 110, 130],
      ['cornea', P('M36,64Q-8,110 36,156', '#d6efff'), 14, 110], ['iris', P('M38,68l8,30M38,152l8,-30', 'none', 'stroke="#6b4423" stroke-width="6"'), 42, 82], ['lens', E(55, 110, 11, 24, '#fff3b0'), 55, 110],
      ['fovea', E(157, 110, 3, 3, '#d62828'), 157, 110], ['optic nerve', tube('M163,132L180,150', '#e9c46a'), 175, 146]],
    monocot_root: [
      ['epidermis', E(90, 110, 88, 88, '#d8f3dc'), 28, 48], ['cortex', E(90, 110, 78, 78, '#f1faee'), 30, 90], ['endodermis', E(90, 110, 52, 52, '#ffb703'), 90, 61], ['pericycle', E(90, 110, 45, 45, '#fdf0d5'), 60, 140],
      ['pith', E(90, 110, 22, 22, '#e9d8a6'), 90, 110], ['xylem', ring(8, 32, (x, y) => E(x, y, 7, 7, '#d62828')), 122, 110], ['phloem', `<g transform="rotate(22.5 90 110)">${ring(8, 35, (x, y) => E(x, y, 5, 5, '#457b9d'))}</g>`, 122, 123]],
    dicot_stem: [
      ['epidermis', E(90, 110, 88, 88, '#d8f3dc'), 28, 48], ['hypodermis', E(90, 110, 82, 82, '#95d5b2'), 14, 110], ['cortex', E(90, 110, 74, 74, '#f1faee'), 35, 75], ['endodermis', E(90, 110, 64, 64, '#fdf0d5'), 45, 155], ['pith', E(90, 110, 28, 28, '#e9d8a6'), 90, 110],
      ['phloem', ring(8, 52, (x, y) => E(x, y, 8, 8, '#457b9d')), 142, 110], ['cambium', ring(8, 43, (x, y, a) => P('M0,-8V8', 'none', `transform="translate(${x},${y}) rotate(${a})" stroke="#2d6a4f" stroke-width="3"`)), 120, 140], ['xylem', ring(8, 36, (x, y) => E(x, y, 6, 6, '#d62828')), 126, 110]]
  };

  const COMPUTED = {
    dna(d) {
      const s = String(d.sequence || 'ATGCGTAC').toUpperCase(); need(/^[ATGC]{2,12}$/.test(s), 'sequence: 2-12 of A T G C');
      const pair = { A: 'T', T: 'A', G: 'C', C: 'G' };
      return [300, 70 + s.length * 24, T(75, 18, "5′", 'end') + T(225, 18, "3′", 'start') + [...s].map((b, i) => { const y = 40 + i * 24, w = 55 + 20 * Math.cos(i * .7); return `<line x1="${150 - w}" y1="${y}" x2="${150 + w}" y2="${y}" stroke-dasharray="${b === 'G' || b === 'C' ? '2 1' : '5 3'}"/>` + E(150 - w, y, 9, 9, '#8ecae6') + E(150 + w, y, 9, 9, '#f4a261') + T(150 - w, y + 4, b) + T(150 + w, y + 4, pair[b]); }).join('') + T(75, 55 + s.length * 24, "3′", 'end') + T(225, 55 + s.length * 24, "5′", 'start')];
    },
    punnett(d) { // monohybrid, e.g. "Tt" x "Tt"
      need([d.p1, d.p2].every(p => /^([A-Za-z])\1$/i.test(p)) && d.p1[0].toLowerCase() === d.p2[0].toLowerCase(), 'p1 and p2 must be like Tt, TT, tt of one gene');
      let o = '';
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
        const t = r && c ? [d.p1[c - 1], d.p2[r - 1]].sort().join('') : r ? d.p2[r - 1] : c ? d.p1[c - 1] : '×';
        o += `<rect x="${20 + c * 60}" y="${20 + r * 45}" width="60" height="45"/>` + T(50 + c * 60, 47 + r * 45, d.blank && r && c ? '?' : t);
      }
      return [220, 175, o];
    },
    food_chain(d) {
      const n = d.items; need(Array.isArray(n) && n.length > 1 && n.length < 7, 'items: 2-6 organisms');
      return [200, n.length * 55, n.map((t, i) => `<rect x="30" y="${10 + i * 55}" width="140" height="28" rx="6" fill="#d8f3dc"/>` + T(100, 28 + i * 55, t) + (i < n.length - 1 ? P(`M100,${38 + i * 55}v26m-5,-7l5,7l5,-7`) : '')).join('')];
    },
    pyramid(d) { // levels bottom to top: {name, value}; bar width follows value, so inverted pyramids work
      const l = d.levels; need(Array.isArray(l) && l.length > 1 && l.every(v => v.value > 0), 'levels need positive values');
      const max = Math.max(...l.map(v => v.value));
      return [340, l.length * 34 + 10, l.map((v, i) => { const w = Math.max(6, 220 * v.value / max), y = (l.length - 1 - i) * 34 + 5; return `<rect x="${170 - w / 2}" y="${y}" width="${w}" height="30" fill="#ffd166"/>` + T(170, y + 19, `${v.name}: ${v.value} ${d.unit || ''}`); }).join('')];
    },
    mitosis(d) {
      const all = ['prophase', 'metaphase', 'anaphase', 'telophase'];
      need(all.includes(d.stage), 'stage must be one of ' + all);
      const X = (x, y, c) => P(`M${x - 9},${y - 12}l18,24m0,-24l-18,24`, 'none', `stroke="${c}" stroke-width="4"`);
      const V = (x, y, s, c) => P(`M${x - 8},${y + 12 * s}L${x},${y}l8,${12 * s}`, 'none', `stroke="${c}" stroke-width="4"`);
      const spindle = [60, 100, 140].map(x => P(`M100,15Q${x},100 100,185`, 'none', 'stroke="#999"')).join('');
      const body = { prophase: E(100, 100, 50, 50, 'none') + X(80, 90, '#d62828') + X(118, 112, '#457b9d'),
        metaphase: spindle + X(80, 100, '#d62828') + X(120, 100, '#457b9d'),
        anaphase: spindle + [[80, '#d62828'], [120, '#457b9d']].map(([x, c]) => V(x, 55, 1, c) + V(x, 145, -1, c)).join(''),
        telophase: P('M25,100h35M140,100h35') + [50, 150].map(y => E(100, y, 40, 28) + P(`M80,${y}q10,-14 20,0t20,0`, 'none', 'stroke="#d62828" stroke-width="3"')).join('') }[d.stage];
      return [200, 200, E(100, 100, 92, 95) + body];
    }
  };

  function svg(json) {
    need(!/[<>&$]/.test(json), 'characters < > & $ are not allowed');
    const d = JSON.parse(json);
    let w, h, body;
    if (COMPUTED.hasOwnProperty(d.diagram)) [w, h, body] = COMPUTED[d.diagram](d);
    else {
      need(DIAGRAMS.hasOwnProperty(d.diagram), 'unknown diagram ' + d.diagram);
      const parts = DIAGRAMS[d.diagram], names = parts.map(p => p[0]);
      const marks = d.markers || {}, hi = d.highlight || [];
      [...Object.values(marks), ...hi].forEach(n => need(names.includes(n), `unknown part "${n}". Parts: ${names.join(', ')}`));
      body = `<g transform="translate(180,10)">` + parts.map(p => hi.includes(p[0]) ? `<g stroke="#e60000" stroke-width="3.5">${p[1]}</g>` : p[1]).join('') + '</g>';
      // markers (A, B...) replace names, so the answer is not shown
      const byPart = Object.fromEntries(Object.entries(marks).map(([k, n]) => [n, k]));
      const shown = parts.filter(p => d.markers ? byPart[p[0]] : d.labels !== false);
      [true, false].forEach(left => {
        let last = 5;
        shown.filter(p => (p[2] < 90) === left).sort((a, b) => a[3] - b[3]).forEach(p => {
          const y = last = Math.max(p[3] + 10, last + 14), x = left ? 172 : 368;
          body += `<path d="M${x},${y - 4}L${p[2] + 180},${p[3] + 10}" stroke-width=".8"/>` + T(left ? x - 2 : x + 2, y, byPart[p[0]] || p[0], left ? 'end' : 'start');
        });
      });
      w = 540; h = 245;
    }
    if (d.marks) body += (root.NeelaxmiAnnotate || require(__filename.endsWith('.cjs') ? './annotate.cjs' : './annotate.js')).overlay(d.marks, w, h);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" fill="none" stroke="#000" stroke-width="1.2" style="width:100%;height:auto;background:#fff;border-radius:8px" role="img" aria-label="biology diagram">${body}</svg>`;
  }
  function validateText(text) {
    const errors = [];
    const rest = String(text).replace(TAG, (_, j) => { try { svg(j); } catch (e) { errors.push('Biology diagram: ' + e.message); } return ''; });
    if (rest.includes('{{bio')) errors.push('Biology tag must end with :bio}}');
    return errors;
  }
  const api = { svg, validateText };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.NeelaxmiScience.add(TAG, m => root.NeelaxmiScience.box(540, () => svg(m[1])));
})(typeof window !== 'undefined' ? window : globalThis);
