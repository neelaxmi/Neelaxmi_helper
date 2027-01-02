/* NEELAXMI science engine: one script per page. Loads the subject modules and draws their tags. */
(function () {
  const kinds = [];
  const box = (width, make) => {
    const el = document.createElement('span');
    el.style.cssText = `display:inline-block;width:min(${width}px,calc(100vw - 48px));max-width:100%;overflow:auto;vertical-align:middle`;
    try { el.innerHTML = make(); } catch { el.textContent = '⚠ Diagram could not be shown'; }
    return el;
  };
  function draw(node) {
    if (node.nodeType === 3) {
      const s = node.nodeValue;
      if (!s.includes('{{') || !node.parentElement || node.parentElement.closest('script,style,textarea,[contenteditable]')) return;
      let first, render;
      kinds.forEach(k => { const m = k.re.exec(s); if (m && (!first || m.index < first.index)) { first = m; render = k.render; } });
      if (!first) return;
      const rest = document.createTextNode(s.slice(first.index + first[0].length));
      node.replaceWith(s.slice(0, first.index), render(first), rest);
      draw(rest);
    } else {
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT), found = [];
      while (walker.nextNode()) found.push(walker.currentNode);
      found.forEach(draw);
    }
  }
  window.NeelaxmiScience = { box, add(re, render) { kinds.push({ re: new RegExp(re.source), render }); if (document.body) draw(document.body); } };
  // tap a diagram to zoom; inside answer buttons the tap still selects the answer
  document.addEventListener('click', e => {
    const svg = e.target.closest && e.target.closest('svg[role="img"]');
    if (svg && !svg.closest('button,label,a')) svg.style.width = svg.style.width === '220%' ? '100%' : '220%';
  });
  const base = document.currentScript.src;
  ['annotate.js', 'chem.js', 'physics.js', 'biology.js'].forEach(f => {
    const s = document.createElement('script');
    s.src = new URL(f, base).href; s.async = false;
    document.head.appendChild(s);
  });
  const start = () => {
    draw(document.body);
    new MutationObserver(list => list.forEach(m => m.addedNodes.forEach(draw))).observe(document.body, { childList: true, subtree: true });
  };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', start) : start();
})();
