/* ==========================================================================
   NEELAXMI FocusTube — landing page behaviour. Vanilla JS, no dependencies.
   ========================================================================== */
(() => {
  "use strict";

  document.getElementById("year").textContent = new Date().getFullYear();

  /* ---------------------------- custom modal ------------------------------ */
  const overlay = document.getElementById("modalOverlay");
  const modalIcon = document.getElementById("modalIcon");
  const modalTitle = document.getElementById("modalTitle");
  const modalMsg = document.getElementById("modalMsg");
  let lastFocused = null;

  function showModal({ type = "success", title = "", message = "" }) {
    modalIcon.className = `modal-icon ${type}`;
    modalIcon.textContent = type === "success" ? "✔" : "✕";
    modalTitle.textContent = title;
    modalMsg.textContent = message;
    lastFocused = document.activeElement;
    overlay.classList.add("open");
    document.getElementById("modalClose").focus();
  }
  function closeModal() {
    overlay.classList.remove("open");
    if (lastFocused) lastFocused.focus();
  }
  document.getElementById("modalClose").addEventListener("click", closeModal);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) closeModal(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && overlay.classList.contains("open")) closeModal(); });

  /* ---------------------------- nav: mobile menu --------------------------- */
  const nav = document.getElementById("nav");
  const navToggle = document.getElementById("navToggle");
  navToggle.addEventListener("click", () => {
    const open = nav.classList.toggle("menu-open");
    navToggle.setAttribute("aria-expanded", String(open));
  });
  nav.querySelectorAll(".nav-links a").forEach((a) =>
    a.addEventListener("click", () => { nav.classList.remove("menu-open"); navToggle.setAttribute("aria-expanded", "false"); })
  );

  /* ---------------------------- install CTA -------------------------------- */
  document.querySelectorAll("[data-install-cta]").forEach((btn) => {
    if (INSTALL_URL) {
      btn.href = INSTALL_URL;
      btn.target = "_blank";
      btn.rel = "noopener";
    } else {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        showModal({
          type: "success",
          title: "Install link coming soon",
          message: "The direct install link hasn't been added to this page yet. Once NEELAXMI FocusTube is published, this button will take you straight to the install page.",
        });
      });
    }
  });

  /* ---------------------------- hero countdown (NEET UG 2027) -------------- */
  const TARGET = new Date("2027-05-02T00:00:00+05:30").getTime();
  function renderCountdown() {
    const el = document.getElementById("heroCountdown");
    if (!el) return;
    const diff = Math.max(0, TARGET - Date.now());
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    el.textContent = diff > 0 ? `${d}D ${h}H ${m}M` : "TODAY";
  }
  renderCountdown();
  setInterval(renderCountdown, 30000);

  /* ---------------------------- reveal-on-scroll ---------------------------- */
  // Several sections below insert their own ".reveal" cards dynamically (features,
  // team, demo), so this observer is created once and then reused via observeReveal()
  // for anything added after this point, rather than only querying once up front.
  const hasIO = "IntersectionObserver" in window;
  const revealIO = hasIO
    ? new IntersectionObserver(
        (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); revealIO.unobserve(e.target); } }),
        { threshold: 0.15 }
      )
    : null;
  function observeReveal(root = document) {
    root.querySelectorAll(".reveal:not(.in)").forEach((el) => (hasIO ? revealIO.observe(el) : el.classList.add("in")));
  }
  observeReveal();

  /* ---------------------------- animated stat counters ---------------------- */
  const statEls = document.querySelectorAll(".stat-num[data-count]");
  function animateCount(el) {
    const target = Number(el.dataset.count);
    const suffix = el.dataset.suffix || "";
    const unitSpan = el.querySelector(".unit");
    const dur = 1200;
    const start = performance.now();
    function tick(now) {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      const val = Math.round(target * eased);
      el.firstChild.textContent = String(val);
      if (p < 1) requestAnimationFrame(tick);
    }
    el.textContent = "";
    el.append(document.createTextNode("0"));
    if (unitSpan) el.append(unitSpan);
    requestAnimationFrame(tick);
  }
  if ("IntersectionObserver" in window) {
    const statIo = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { animateCount(e.target); statIo.unobserve(e.target); } }),
      { threshold: 0.5 }
    );
    statEls.forEach((el) => statIo.observe(el));
  }

  /* ---------------------------- interactive demo ----------------------------- */
  const demoCardsEl = document.getElementById("demoCards");
  const demoPanel = document.getElementById("demoPanel");
  const demoEmpty = document.getElementById("demoEmpty");
  let demoRunId = 0;

  function renderDemoCards() {
    demoCardsEl.replaceChildren(
      ...DEMO_VIDEOS.map((v) => {
        const card = document.createElement("div");
        card.className = "panel demo-card";
        card.setAttribute("role", "button");
        card.tabIndex = 0;
        card.dataset.id = v.id;
        card.innerHTML = `
          <div class="demo-thumb"><div class="ph-bars"><i style="height:55%"></i><i style="height:85%"></i><i style="height:35%"></i><i style="height:65%"></i></div></div>
          <div class="demo-info"><div class="t">${escapeHtml(v.title)}</div><div class="m">${escapeHtml(v.channel)} · ${escapeHtml(v.duration)}</div></div>
          <div class="demo-arrow">▶</div>`;
        const run = () => runDemo(v);
        card.addEventListener("click", run);
        card.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); run(); } });
        return card;
      })
    );
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function runDemo(video) {
    const myRun = ++demoRunId;
    demoCardsEl.querySelectorAll(".demo-card").forEach((c) => c.classList.toggle("active", c.dataset.id === video.id));
    demoEmpty.hidden = true;

    demoPanel.innerHTML = `
      <div class="demo-scan"><span>ANALYZING</span><div class="bar"><i id="scanBar"></i></div></div>
      <div class="demo-title">${escapeHtml(video.title)}</div>
      <div class="demo-sub">${escapeHtml(video.channel)} · ${escapeHtml(video.duration)}</div>
      <div class="demo-steps" id="demoSteps">
        ${video.steps.map((s, i) => `<div class="demo-step" data-i="${i}"><div class="n">${i + 1}</div><div>${escapeHtml(s)}</div></div>`).join("")}
      </div>
      <div class="demo-result ${video.result}" id="demoResult"><span class="dot"></span><span>${escapeHtml(video.resultLabel)}</span></div>
      <div class="demo-explain">${escapeHtml(video.explain)}</div>`;

    requestAnimationFrame(() => { const bar = document.getElementById("scanBar"); if (bar) bar.style.width = "100%"; });

    const steps = demoPanel.querySelectorAll(".demo-step");
    steps.forEach((el, i) => {
      setTimeout(() => {
        if (myRun !== demoRunId) return;
        el.classList.add("hit");
        setTimeout(() => { if (myRun === demoRunId) el.classList.replace("hit", "done"); }, 260);
      }, 350 + i * 420);
    });
    setTimeout(() => {
      if (myRun !== demoRunId) return;
      const r = document.getElementById("demoResult");
      if (r) r.classList.add("show");
    }, 350 + steps.length * 420 + 150);
  }

  renderDemoCards();

  /* ---------------------------- feature cards -------------------------------- */
  const featureGrid = document.getElementById("featureGrid");
  featureGrid.replaceChildren(
    ...FEATURES.map((f) => {
      const d = document.createElement("div");
      d.className = "panel feature-card reveal";
      d.innerHTML = `<div class="feature-icon">${f.icon}</div><h3>${escapeHtml(f.title)}</h3><p>${escapeHtml(f.text)}</p>`;
      return d;
    })
  );
  observeReveal(featureGrid);

  /* ---------------------------- focus time calculator ------------------------ */
  const calcRange = document.getElementById("calcRange");
  const calcValue = document.getElementById("calcValue");
  const calcWeek = document.getElementById("calcWeek");
  const calcMonth = document.getElementById("calcMonth");
  const calcYear = document.getElementById("calcYear");

  function fmtHours(mins) {
    const h = mins / 60;
    return h >= 100 ? `${Math.round(h).toLocaleString("en-IN")}h` : `${h.toFixed(1)}h`;
  }
  function updateCalc() {
    const perDay = Number(calcRange.value);
    calcValue.textContent = perDay;
    calcRange.style.setProperty("--pct", `${((perDay - 5) / (240 - 5)) * 100}%`);
    calcWeek.textContent = fmtHours(perDay * 7);
    calcMonth.textContent = fmtHours(perDay * 30);
    calcYear.textContent = fmtHours(perDay * 365);
  }
  calcRange.addEventListener("input", updateCalc);
  updateCalc();

  /* ---------------------------- team cards ------------------------------------ */
  const teamGrid = document.getElementById("teamGrid");
  teamGrid.replaceChildren(
    ...TEAM.map((m) => {
      const d = document.createElement("div");
      d.className = "panel team-card reveal";
      const links = (m.links || []).map((l) => `<a href="${escapeHtml(l.url)}" target="_blank" rel="noopener" aria-label="${escapeHtml(l.label)}">↗</a>`).join("");
      d.innerHTML = `
        <div class="team-avatar">${escapeHtml(m.initials)}</div>
        <div class="team-name">${escapeHtml(m.role)}</div>
        <div class="team-role">Placeholder — add name</div>
        <p class="team-bio">${escapeHtml(m.bio)}</p>
        ${links ? `<div class="team-links">${links}</div>` : ""}`;
      return d;
    })
  );
  observeReveal(teamGrid);

  /* ---------------------------- FAQ accordion --------------------------------- */
  document.getElementById("faqList").replaceChildren(
    ...FAQ.map((item, i) => {
      const wrap = document.createElement("div");
      wrap.className = "panel faq-item";
      const btnId = `faqBtn${i}`;
      const panelId = `faqPanel${i}`;
      wrap.innerHTML = `
        <button class="faq-q" id="${btnId}" aria-expanded="false" aria-controls="${panelId}">
          <span>${escapeHtml(item.q)}</span><span class="plus">+</span>
        </button>
        <div class="faq-a" id="${panelId}" role="region" aria-labelledby="${btnId}"><p>${escapeHtml(item.a)}</p></div>`;
      const btn = wrap.querySelector(".faq-q");
      const panel = wrap.querySelector(".faq-a");
      btn.addEventListener("click", () => {
        const open = wrap.classList.toggle("open");
        btn.setAttribute("aria-expanded", String(open));
        panel.style.maxHeight = open ? `${panel.scrollHeight}px` : "0px";
      });
      return wrap;
    })
  );

  /* ---------------------------- contact email fill-in -------------------------- */
  document.querySelectorAll('[data-fill="support-email"]').forEach((el) => {
    const a = document.createElement("a");
    a.href = `mailto:${SUPPORT_EMAIL}`;
    a.textContent = SUPPORT_EMAIL;
    el.replaceChildren(a);
  });

  /* ---------------------------- contact form (mailto hand-off) ------------------ */
  const form = document.getElementById("contactForm");
  function setError(id, msg) {
    const el = form.querySelector(`[data-err="${id}"]`);
    if (el) el.textContent = msg || "";
  }
  function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = form.elements.namedItem("name").value.trim();
    const email = form.elements.namedItem("email").value.trim();
    const subject = form.elements.namedItem("subject").value.trim();
    const message = form.elements.namedItem("message").value.trim();
    let ok = true;

    setError("cName", ""); setError("cEmail", ""); setError("cSubject", ""); setError("cMessage", "");
    if (!name) { setError("cName", "Please enter your name."); ok = false; }
    if (!validEmail(email)) { setError("cEmail", "Please enter a valid email."); ok = false; }
    if (!subject) { setError("cSubject", "Please enter a subject."); ok = false; }
    if (message.length < 10) { setError("cMessage", "Please write a bit more (at least 10 characters)."); ok = false; }
    if (!ok) return;

    const body = [
      "Hello NEELAXMI FocusTube Support,", "",
      "A new message has been submitted through the FocusTube website contact form.", "",
      `Name: ${name}`, `Email: ${email}`, `Subject: ${subject}`, "",
      "Message:", message, "", "— Sent via NEELAXMI FocusTube website"
    ].join("\r\n");
    const mailto = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`[FocusTube] ${subject}`)}&body=${encodeURIComponent(body)}`;

    showModal({
      type: "success",
      title: "Opening your email app",
      message: "Your email app will open with all the details filled in. Please review the message and press Send there to deliver it to NEELAXMI Support."
    });
    window.location.href = mailto;
  });
})();
