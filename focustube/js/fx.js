/* ==========================================================================
   NEELAXMI FocusTube — visual effects only (loader, cursor dot, parallax,
   sticky-nav state). Page logic lives in main.js.
   ========================================================================== */
(() => {
  "use strict";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const loader = document.getElementById("loader");
  const word = document.getElementById("loaderWord");
  const pct = document.getElementById("loaderPct");
  const bar = document.getElementById("loaderBar");
  if (loader) {
    if (reduce) loader.classList.add("done");
    else {
      const DURATION = 1700, t0 = performance.now();
      let loaded = document.readyState === "complete";
      window.addEventListener("load", () => loaded = true);
      (function tick(now) {
        let p = Math.min(1, (now - t0) / DURATION);
        p = 1 - Math.pow(1 - p, 2.2);
        const shown = loaded ? p : Math.min(p, 0.92);
        const v = Math.round(shown * 100);
        word.style.setProperty("--p", v + "%");
        pct.textContent = v + "%";
        bar.style.width = v + "%";
        if (v >= 100) setTimeout(() => loader.classList.add("done"), 250);
        else requestAnimationFrame(tick);
      })(t0);
    }
  }
  const nav = document.getElementById("nav");
  const onScroll = () => nav && nav.classList.toggle("scrolled", window.scrollY > 24);
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  const cur = document.getElementById("cursor");
  const fine = window.matchMedia("(hover:hover) and (pointer:fine)").matches;
  if (cur && fine && !reduce) {
    document.body.classList.add("has-cursor");
    let x = -100, y = -100, cx = -100, cy = -100;
    window.addEventListener("mousemove", e => { x = e.clientX; y = e.clientY; }, { passive: true });
    (function loop() {
      cx += (x - cx) * 0.18; cy += (y - cy) * 0.18;
      cur.style.transform = `translate(${cx - 8}px, ${cy - 8}px)`;
      requestAnimationFrame(loop);
    })();
    document.addEventListener("mouseover", e => cur.classList.toggle("big", !!e.target.closest("a, button, .demo-card, input, textarea")));
  }
  const hero = document.getElementById("home");
  if (hero && fine && !reduce) {
    const layers = hero.querySelectorAll("[data-depth]");
    hero.addEventListener("mousemove", e => {
      const r = hero.getBoundingClientRect(), mx = (e.clientX-r.left)/r.width-.5, my = (e.clientY-r.top)/r.height-.5;
      layers.forEach(el => { const d = Number(el.dataset.depth)||10; el.style.translate = `${(-mx*d).toFixed(1)}px ${(-my*d).toFixed(1)}px`; });
    });
  }
})();