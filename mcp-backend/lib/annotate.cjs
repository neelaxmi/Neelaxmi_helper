/* {{img:{"src":"https://...","marks":[{"type":"marker","x":0.5,"y":0.3,"label":"A","target":"aorta"}]}:img}}
   x,y are 0-1 of the image. type: marker | arrow | curve (electron movement) | box (highlight). target is never shown. */
(function (root) {
  const TAG = /\{\{img:([\s\S]+?):img\}\}/g;
  const need = (c, m) => { if (!c) throw new Error(m); };
  function parse(json) {
    const d = JSON.parse(json);
    // any https URL (Firebase Storage paths may lack an extension), or a site image path
    need(typeof d.src === 'string' && /^(https:\/\/[^\s"'<>]+|(\.{0,2}\/)?[^\s"'<>:]+\.(png|jpe?g|webp|gif|svg)(\?[^\s"'<>]*)?)$/i.test(d.src), 'src must be an https or site image path');
    need(Array.isArray(d.marks) && d.marks.length, 'marks are required');
    d.marks.forEach((m, i) => {
      const at = 'mark ' + (i + 1) + ': ', ok = v => typeof v === 'number' && v >= 0 && v <= 1;
      need(['marker', 'arrow', 'double', 'curve', 'box', 'circle'].includes(m.type), at + 'unknown type');
      need(ok(m.x) && ok(m.y), at + 'x and y must be 0 to 1');
      if (m.type !== 'marker') need(Array.isArray(m.to) && m.to.length === 2 && m.to.every(ok), at + 'needs "to":[x,y]');
      need(typeof m.target === 'string' && m.target.trim(), at + 'target (what it points at) is required');
      need(!/[<>&"]/.test(m.label || ''), at + 'label has unsafe characters');
    });
    return d;
  }
  function svg(json, ratio = 4 / 3) {
    const d = parse(json), W = 1000, H = Math.round(W / ratio);
    const text = (x, y, t) => t ? `<text x="${x}" y="${y}" font-size="38" font-weight="bold" text-anchor="middle" fill="#000" stroke="#fff" stroke-width="7" paint-order="stroke">${t}</text>` : '';
    const body = [...d.marks].sort((a, b) => (a.layer || 0) - (b.layer || 0)).map(m => {
      const x = m.x * W, y = m.y * H;
      if (m.type === 'marker') return `<circle cx="${x}" cy="${y}" r="28" fill="#fff"/>` + text(x, y + 13, m.label);
      const x2 = m.to[0] * W, y2 = m.to[1] * H;
      if (m.type === 'box') return `<rect x="${Math.min(x, x2)}" y="${Math.min(y, y2)}" width="${Math.abs(x2 - x)}" height="${Math.abs(y2 - y)}" stroke="#e60000" stroke-width="7"/>` + text(x, y - 10, m.label);
      if (m.type === 'circle') return `<circle cx="${x}" cy="${y}" r="${Math.hypot(x2 - x, y2 - y)}" stroke="#e60000" stroke-width="7" fill="#ffd60033"/>` + text(x, y - 10, m.label);
      // arrow from (x,y) to "to"; a curve bends through a control point
      const cx = m.type === 'curve' ? (x + x2) / 2 + (y2 - y) / 2 : (x + x2) / 2, cy = m.type === 'curve' ? (y + y2) / 2 - (x2 - x) / 2 : (y + y2) / 2;
      const a = Math.atan2(y2 - cy, x2 - cx), head = s => `${x2 - 24 * Math.cos(a + s)},${y2 - 24 * Math.sin(a + s)}`;
      const tail = m.type === 'double' ? `M${x + 24 * Math.cos(Math.atan2(y2 - y, x2 - x) + .45)},${y + 24 * Math.sin(Math.atan2(y2 - y, x2 - x) + .45)}L${x},${y}L${x + 24 * Math.cos(Math.atan2(y2 - y, x2 - x) - .45)},${y + 24 * Math.sin(Math.atan2(y2 - y, x2 - x) - .45)}` : '';
      return `<path d="${tail}M${x},${y}Q${cx},${cy} ${x2},${y2}M${head(.45)}L${x2},${y2}L${head(-.45)}"/>` + text(x, y - 10, m.label);
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" fill="none" stroke="#000" stroke-width="5" style="width:100%;height:auto;background:#fff" role="img" aria-label="annotated diagram"><image href="${d.src.replace(/&/g, '&amp;')}" width="${W}" height="${H}"/>${body}</svg>`;
  }
  function validateText(text) {
    const errors = [];
    const rest = String(text).replace(TAG, (_, j) => { try { parse(j); } catch (e) { errors.push('Image annotation: ' + e.message); } return ''; });
    if (rest.includes('{{img:')) errors.push('Image tag must end with :img}}');
    return errors;
  }
  // marks drawn over a generated diagram of size w x h
  function overlay(marks, w, h) {
    const src = 'https://none.invalid/x.png';
    return svg(JSON.stringify({ src, marks }), w / h).replace(/<image [^>]*\/>/, '').replace('<svg ', `<svg x="0" y="0" width="${w}" height="${h}" `).replace(/ style="[^"]*" role="img" aria-label="[^"]*"/, '');
  }
  const api = { svg, validateText, overlay };
  root.NeelaxmiAnnotate = api;
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.NeelaxmiScience.add(TAG, m => {
    const el = root.NeelaxmiScience.box(520, () => ''), fail = () => { el.textContent = '⚠ Diagram could not be shown'; };
    try {
      const img = new Image(); // the real aspect ratio keeps marks on target at every size
      img.onload = () => { el.innerHTML = svg(m[1], img.naturalWidth / img.naturalHeight); };
      img.onerror = fail;
      img.src = parse(m[1]).src;
    } catch { fail(); }
    return el;
  });
})(typeof window !== 'undefined' ? window : globalThis);
