/* NEELAXMI physics tags: {{phy:{"kind":"..."}:phy}}  Pure SVG, no libraries. */
(function (root) {
  const TAG = /\{\{phy:([\s\S]+?):phy\}\}/g;
  const need = (c, m) => { if (!c) throw new Error(m); };
  const num = (v, n) => { need(typeof v === 'number' && isFinite(v), n + ' must be a number'); return v; };
  const L = (x1, y1, x2, y2, x = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${x}/>`;
  const T = (x, y, t, a = 'middle') => t == null ? '' : `<text x="${x}" y="${y}" text-anchor="${a}" fill="#000" stroke="none" font-size="12">${t}</text>`;
  const R = (x, y, w, h, f = 'none') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
  const C = (x, y, r, f = 'none') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  const P = (d, f = 'none', x = '') => `<path d="${d}" fill="${f}" ${x}/>`;
  const A = (x1, y1, x2, y2, t) => {
    const a = Math.atan2(y2 - y1, x2 - x1), h = d => `${x2 - 8 * Math.cos(a + d)},${y2 - 8 * Math.sin(a + d)}`;
    return L(x1, y1, x2, y2) + P(`M${h(.4)}L${x2},${y2}L${h(-.4)}`) + T(x2, y2 - 7, t);
  };

  // Each object: origin = bottom centre. [draw(o), top height]
  const person = o => {
    const walk = o.action === 'walk', push = o.action === 'push';
    return C(0, -52, 7, '#f2c79b') + L(0, -45, 0, -23, 'stroke-width="6"') +
      P(push ? 'M0,-40L18,-34M0,-37L18,-29' : 'M0,-40L-11,-26M0,-40L11,-26') +
      P(walk || push ? 'M0,-23L-11,0M0,-23L6,-11L13,0' : 'M0,-23L-6,0M0,-23L6,0');
  };
  const OBJ = {
    human: [person, 59],
    block: [() => R(-22, -30, 44, 30, '#d9d9d9'), 30],
    ball: [() => C(0, -9, 9, '#f08c4a'), 18],
    boat: [() => P('M-65,-18L65,-18L45,6L-45,6Z', '#b5773f'), 18],
    car: [() => P('M-40,-8V-22H-20L-10,-36H18L28,-22H40V-8Z', '#6aa9e9') + C(-22, -8, 8, '#555') + C(22, -8, 8, '#555'), 36],
    building: [() => R(-25, -110, 50, 110, '#ddd') + [0, 1, 2, 3].map(i => R(-15, -100 + i * 24, 10, 12) + R(5, -100 + i * 24, 10, 12)).join(''), 110],
    tree: [() => R(-4, -25, 8, 25, '#8b5a2b') + C(0, -40, 18, '#6bbf59'), 58],
    pulley: [() => C(0, -14, 14) + C(0, -14, 2, '#000') + L(0, -28, 0, -44), 28],
    spring: [() => P('M-40,-10h8' + 'l4,-9l8,18l4,-9'.repeat(4) + 'h8'), 20],
    water: [() => R(-160, 0, 320, 40, '#bfe3ff') + P('M-160,0' + 'q10,-6 20,0t20,0'.repeat(8)), 0],
    ground: [() => L(-160, 0, 160, 0) + [...Array(20)].map((_, i) => L(-150 + i * 16, 0, -158 + i * 16, 8)).join(''), 0]
  };

  const KINDS = {
    // coordinates: x 0..320, y 0..220 (down). "on": id places an object on top of another
    scene(d) {
      need(Array.isArray(d.objects) && d.objects.length, 'scene needs objects');
      const at = {};
      let out = '';
      d.objects.forEach(o => {
        need(OBJ[o.type], 'unknown object type ' + o.type);
        const base = o.on && at[o.on];
        need(!o.on || base, '"on" must name an earlier object: ' + o.on);
        const x = num(o.x ?? base?.x, 'x'), y = base ? base.y - OBJ[base.type][1] : num(o.y, 'y');
        at[o.id] = { x, y, type: o.type };
        out += `<g transform="translate(${x},${y})">${OBJ[o.type][0](o)}</g>` + T(x, y + 20, o.label);
      });
      (d.arrows || []).forEach(a => {
        const o = at[a.target]; need(o, 'arrow target not found: ' + a.target);
        const r = num(a.angle, 'arrow angle (degrees, anticlockwise from +x)') * Math.PI / 180;
        const x = o.x, y = o.y - OBJ[o.type][1] / 2;
        out += A(x, y, x + 55 * Math.cos(r), y - 55 * Math.sin(r), a.label);
      });
      return out;
    },
    incline(d) {
      const a = num(d.angle, 'angle'); need(a > 0 && a < 75, 'angle must be between 0 and 75');
      const t = a * Math.PI / 180, len = Math.min(240, 150 / Math.sin(t)), w = len * Math.cos(t), h = len * Math.sin(t);
      const cx = 40 + w / 2, cy = 190 - h / 2, bx = cx - 15 * Math.sin(t), by = cy - 15 * Math.cos(t);
      const f = (deg, t2) => A(bx, by, bx + 55 * Math.cos(deg * Math.PI / 180), by - 55 * Math.sin(deg * Math.PI / 180), t2);
      return P(`M40,190H${40 + w}V${190 - h}Z`) + T(75, 186, a + '°') +
        `<g transform="translate(${cx},${cy}) rotate(${-a})">${R(-22, -30, 44, 30, '#d9d9d9')}</g>` +
        (d.forces ? f(270, 'mg') + f(90 + a, 'N') + (d.friction ? f(d.friction === 'down' ? 180 + a : a, 'f') : '') : '');
    },
    pulley(d) {
      return L(90, 10, 230, 10) + L(160, 10, 160, 40) + C(160, 62, 22) + L(138, 62, 138, 150) + L(182, 62, 182, 120) +
        R(116, 150, 44, 34, '#d9d9d9') + R(160, 120, 44, 34, '#d9d9d9') + T(138, 172, d.m1 || 'm1') + T(182, 142, d.m2 || 'm2');
    },
    projectile(d) {
      const a = num(d.angle, 'angle'); need(a > 0 && a < 90, 'angle must be between 0 and 90');
      const t = a * Math.PI / 180, k = Math.min(260 / Math.sin(2 * t), 320 / Math.sin(t) ** 2);
      const pts = [...Array(31)].map((_, i) => { const x = k * Math.sin(2 * t) * i / 30; return `${30 + x},${190 - (x * Math.tan(t) - x * x / (2 * k * Math.cos(t) ** 2))}`; });
      return L(15, 190, 305, 190) + P('M' + pts.join('L'), 'none', 'stroke-dasharray="5 3"') +
        A(30, 190, 30 + 55 * Math.cos(t), 190 - 55 * Math.sin(t), d.u || 'u') + T(85, 186, a + '°');
    },
    // points: [[x,y],...]  or sine: {amplitude, period, cycles}
    graph(d) {
      let p = d.points;
      if (d.sine) {
        const A0 = num(d.sine.amplitude, 'amplitude'), Tp = num(d.sine.period, 'period'), n = d.sine.cycles || 2;
        p = [...Array(n * 32 + 1)].map((_, i) => [i * Tp / 32, A0 * Math.sin(2 * Math.PI * i / 32)]);
      }
      need(Array.isArray(p) && p.length > 1 && p.every(q => q.length === 2 && q.every(Number.isFinite)), 'graph needs points');
      const xs = p.map(q => q[0]), ys = p.map(q => q[1]);
      const x0 = Math.min(0, ...xs), x1 = Math.max(0, ...xs), y0 = Math.min(0, ...ys), y1 = Math.max(0, ...ys);
      need(x1 > x0 && y1 > y0, 'graph range is empty');
      const X = v => 40 + (v - x0) / (x1 - x0) * 250, Y = v => 190 - (v - y0) / (y1 - y0) * 165, f = v => +v.toFixed(2);
      return A(X(x0), Y(0), 305, Y(0)) + A(X(0), Y(y0), X(0), 12) + T(305, Y(0) - 8, d.xLabel, 'end') + T(X(0) + 6, 14, d.yLabel, 'start') +
        T(X(x1), Y(0) + 14, f(x1)) + T(X(0) - 4, Y(y1) + 4, f(y1), 'end') + (y0 < 0 ? T(X(0) - 4, Y(y0), f(y0), 'end') : '') +
        P('M' + p.map(q => X(q[0]) + ',' + Y(q[1])).join('L'), 'none', 'stroke-width="2.5"');
    },
    // circuit tree, so every connection is valid: {type,label} | {series:[]} | {parallel:[]}
    circuit(d) {
      const cell = (n, depth = 0) => {
        need(n && depth < 5, 'circuit is empty or too deep');
        const list = n.series || n.parallel;
        if (list) {
          need(Array.isArray(list) && list.length > 1, 'series/parallel need at least 2 items');
          const c = list.map(m => cell(m, depth + 1)), s = !!n.series;
          const w = s ? c.reduce((a, b) => a + b.w, 0) : Math.max(...c.map(b => b.w)) + 20;
          const h = s ? Math.max(...c.map(b => b.h)) : c.reduce((a, b) => a + b.h, 0);
          return { w, h, draw(x, y) {
            if (s) return c.map(b => { const o = b.draw(x, y); x += b.w; return o; }).join('');
            let yy = y, last = y;
            const o = c.map(b => { last = yy; const pad = (w - b.w) / 2, g = L(x, yy, x + pad, yy) + b.draw(x + pad, yy) + L(x + pad + b.w, yy, x + w, yy); yy += b.h; return g; }).join('');
            return o + L(x, y, x, last) + L(x + w, y, x + w, last);
          } };
        }
        const S = {
          resistor: P('M-18,0l3,-7l6,14l6,-14l6,14l6,-14l6,14l3,-7'), battery: L(-4, -13, -4, 13) + L(4, -6, 4, 6, 'stroke-width="4"') + L(-18, 0, -4, 0) + L(4, 0, 18, 0),
          capacitor: L(-4, -11, -4, 11) + L(4, -11, 4, 11) + L(-18, 0, -4, 0) + L(4, 0, 18, 0), switch: C(-14, 0, 2) + C(14, 0, 2) + L(-12, 0, 11, -11) + L(-18, 0, -16, 0) + L(16, 0, 18, 0),
          diode: P('M-8,-9L8,0L-8,9Z', '#000') + L(8, -9, 8, 9) + L(-18, 0, -8, 0) + L(8, 0, 18, 0),
          bulb: C(0, 0, 11) + P('M-8,-8L8,8M8,-8L-8,8') + L(-18, 0, -11, 0) + L(11, 0, 18, 0),
          ammeter: C(0, 0, 11) + T(0, 4, 'A') + L(-18, 0, -11, 0) + L(11, 0, 18, 0), voltmeter: C(0, 0, 11) + T(0, 4, 'V') + L(-18, 0, -11, 0) + L(11, 0, 18, 0)
        }[n.type];
        need(S, 'unknown component ' + n.type);
        return { w: 60, h: 46, draw: (x, y) => L(x, y, x + 12, y) + `<g transform="translate(${x + 30},${y})">${S}</g>` + L(x + 48, y, x + 60, y) + T(x + 30, y - 15, n.label) };
      };
      need(d.source, 'circuit needs a source'); need(d.load, 'circuit needs a load');
      const s = cell(d.source), m = cell(d.load), w = Math.max(s.w, m.w) + 40, by = 35 + m.h + 20;
      return { w: w + 20, h: by + 30, body: L(10, 35, 30, 35) + m.draw(30, 35) + L(30 + m.w, 35, 10 + w, 35) + L(10, 35, 10, by) + L(10 + w, 35, 10 + w, by) +
        L(10, by, 30, by) + s.draw(30, by) + L(30 + s.w, by, 10 + w, by) };
    },
    field(d) {
      need(['positive', 'negative'].includes(d.charge), 'charge must be positive or negative');
      const out = (d.direction || (d.charge === 'positive' ? 'outward' : 'inward')) === 'outward';
      return [...Array(8)].map((_, i) => {
        const c = Math.cos(i * Math.PI / 4), s = Math.sin(i * Math.PI / 4), a = [160 + 18 * c, 110 + 18 * s], b = [160 + 90 * c, 110 + 90 * s];
        return out ? A(...a, ...b) : A(...b, ...a);
      }).join('') + C(160, 110, 18, '#fff') + T(160, 114, d.charge === 'positive' ? '+q' : '−q');
    },
    // ray diagram computed from the lens formula
    lens(d) {
      const u = num(d.u, 'u'), f0 = num(d.f, 'f'); need(u > 0 && f0 > 0, 'u and f must be positive magnitudes');
      need(['convex', 'concave'].includes(d.type), 'type must be convex or concave');
      const f = d.type === 'convex' ? f0 : -f0; need(Math.abs(u - f) > 0.05 * f0, 'object at the focus: no image');
      const v = 1 / (1 / f - 1 / u), h = f0 / 2, hi = -h * v / u, X = Math.max(u, Math.abs(v), f0) * 1.15, Y = Math.max(h, Math.abs(hi)) * 1.25;
      const k = Math.min(150 / X, 95 / Y), x = a => 160 + a * k, y = b => 110 - b * k;
      const ray = (x1, y1, x2, y2, e) => L(x(x1), y(y1), x(x2), y(y2), e);
      const dash = 'stroke-dasharray="4 3"';
      return L(5, 110, 315, 110) + P(`M160,10Q${d.type === 'convex' ? 178 : 163},110 160,210Q${d.type === 'convex' ? 142 : 157},110 160,10`) +
        [-1, 1].map(s => C(x(s * f0), 110, 2, '#000') + T(x(s * f0), 124, 'F')).join('') +
        A(x(-u), 110, x(-u), y(h)) + A(x(v), 110, x(v), y(hi), 'image') +
        ray(-u, h, 0, h) + ray(0, h, X, h + (hi - h) / v * X) + ray(-u, h, X, -h * X / u) +
        (v < 0 ? ray(0, h, v, hi, dash) + ray(-u, h, v, hi, dash) : '');
    }
  };

  function svg(json) {
    need(!/[<>&$]/.test(json), 'characters < > & $ are not allowed');
    const d = JSON.parse(json);
    need(KINDS.hasOwnProperty(d.kind), 'unknown kind ' + d.kind);
    let r = KINDS[d.kind](d);
    if (typeof r === 'string') r = { w: 320, h: 220, body: r };
    need(!/NaN|Infinity|undefined/.test(r.body), 'incomplete diagram data');
    if (d.marks) r.body += (root.NeelaxmiAnnotate || require(__filename.endsWith('.cjs') ? './annotate.cjs' : './annotate.js')).overlay(d.marks, r.w, r.h);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r.w} ${r.h}" fill="none" stroke="#000" stroke-width="1.5" style="width:100%;height:auto;background:#fff;border-radius:8px" role="img" aria-label="physics diagram">${r.body}</svg>`;
  }
  function validateText(text) {
    const errors = [];
    const rest = String(text).replace(TAG, (_, j) => { try { svg(j); } catch (e) { errors.push('Physics diagram: ' + e.message); } return ''; });
    if (rest.includes('{{phy')) errors.push('Physics tag must end with :phy}}');
    return errors;
  }
  const api = { svg, validateText };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  root.NeelaxmiScience.add(TAG, m => root.NeelaxmiScience.box(320, () => svg(m[1])));
})(typeof window !== 'undefined' ? window : globalThis);
