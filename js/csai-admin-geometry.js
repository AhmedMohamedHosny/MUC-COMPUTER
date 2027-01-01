// MUC CSAI Architectural Geometric Command UI Layer (v17.8)
(function () {
  if (!document.getElementById("admin-app-view")) return;

  const isEn = () => (document.documentElement.lang || localStorage.getItem("muc_lang") || "ar").toLowerCase().startsWith("en");
  const L = (ar, en) => (isEn() ? en : ar);
  const getJwt = () => localStorage.getItem("muc_csai_jwt") || sessionStorage.getItem("muc_csai_jwt") || "";

  let clockTimer = null;

  function injectGeometryStyles() {
    if (document.getElementById("muc-geom-ui-css")) return;
    const st = document.createElement("style");
    st.id = "muc-geom-ui-css";
    st.textContent = `
      /* 1. Architectural Blueprint Dot-Grid Canvas & Ambient Depth */
      body.muc-shell-active {
        background-color: #EEF2F7 !important;
        background-image:
          radial-gradient(circle at 12% 8%, rgba(139, 26, 43, 0.08) 0%, transparent 38%),
          radial-gradient(circle at 88% 12%, rgba(212, 168, 67, 0.10) 0%, transparent 34%),
          radial-gradient(rgba(15, 23, 42, 0.09) 1px, transparent 1px) !important;
        background-size: 100% 100%, 100% 100%, 24px 24px !important;
        background-attachment: fixed !important;
      }
      body.muc-shell-active.dark-mode {
        background-color: #090B10 !important;
        background-image:
          radial-gradient(circle at 10% 4%, rgba(152, 24, 41, 0.20) 0%, transparent 40%),
          radial-gradient(circle at 90% 8%, rgba(212, 168, 67, 0.11) 0%, transparent 36%),
          radial-gradient(rgba(148, 163, 184, 0.11) 1px, transparent 1px) !important;
        background-size: 100% 100%, 100% 100%, 26px 26px !important;
        background-attachment: fixed !important;
      }

      /* 2. Sidebar Geometric Mesh & Gold Active Laser Rail */
      body.muc-shell-active #muc-as-sidebar {
        background:
          linear-gradient(180deg, rgba(152, 24, 41, 0.15) 0%, transparent 24%),
          radial-gradient(rgba(255, 255, 255, 0.045) 1px, transparent 1px),
          #0D1017 !important;
        background-size: 100% 100%, 18px 18px, 100% 100% !important;
        box-shadow: 0 0 40px rgba(0, 0, 0, 0.36);
      }
      body.muc-shell-active .mas-brand { position: relative; overflow: hidden; }
      body.muc-shell-active .mas-brand::after {
        content: "";
        position: absolute;
        inset-inline: 16px;
        bottom: 0;
        height: 1px;
        background: linear-gradient(90deg, transparent, rgba(212, 168, 67, 0.58), transparent);
      }
      body.muc-shell-active .mas-nav-btn { position: relative; border-radius: 10px !important; }
      body.muc-shell-active .mas-nav-btn.active {
        background: linear-gradient(135deg, rgba(152, 24, 41, 0.94), rgba(102, 11, 24, 0.96)) !important;
        border: 1px solid rgba(248, 113, 113, 0.34) !important;
        box-shadow: 0 8px 22px rgba(139, 26, 43, 0.36), inset 0 1px 0 rgba(255, 255, 255, 0.14) !important;
      }
      body.muc-shell-active .mas-nav-btn.active::before {
        content: "";
        position: absolute;
        inset-inline-start: -12px;
        top: 6px;
        bottom: 6px;
        width: 3.5px;
        border-radius: 99px;
        background: linear-gradient(180deg, #FDE68A, #D4A843);
        box-shadow: 0 0 12px rgba(212, 168, 67, 0.85);
      }

      /* 3. Sticky Glass Topbar + Integrated Spotlight Search */
      body.muc-shell-active #muc-as-topbar {
        background: rgba(255, 255, 255, 0.82) !important;
        border-bottom: 1px solid rgba(15, 23, 42, 0.08) !important;
        padding: 10px 24px !important;
      }
      body.muc-shell-active.dark-mode #muc-as-topbar {
        background: rgba(11, 14, 21, 0.84) !important;
        border-bottom: 1px solid rgba(255, 255, 255, 0.07) !important;
      }
      #mgeo-top-search-slot {
        flex: 1;
        max-width: 440px;
        min-width: 220px;
        position: relative;
      }
      #mgeo-top-search-slot #ap-command-bar { width: 100%; }
      #mgeo-top-search-slot .ap-search-row { margin: 0 !important; }
      #mgeo-top-search-slot #ap-global-search {
        padding: 8.5px 38px 8.5px 56px !important;
        font-size: 12.5px !important;
        border-radius: 12px !important;
        background: rgba(148, 163, 184, 0.10) !important;
        border: 1px solid var(--sh-border) !important;
        box-shadow: none !important;
      }
      #mgeo-top-search-slot #ap-global-search:focus {
        background: var(--sh-surface) !important;
        border-color: rgba(212, 168, 67, 0.65) !important;
        box-shadow: 0 0 0 3px rgba(212, 168, 67, 0.16) !important;
      }
      .mgeo-kbd {
        position: absolute;
        inset-inline-end: 10px;
        top: 50%;
        transform: translateY(-50%);
        font-size: 10px;
        font-weight: 800;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        color: var(--sh-muted);
        background: var(--sh-surface-2);
        border: 1px solid var(--sh-border);
        border-radius: 6px;
        padding: 2px 6px;
        pointer-events: none;
      }
      @media (max-width: 1120px) { #mgeo-top-search-slot { display: none; } }

      /* 4. Bento Geometric Telemetry Hero Ribbon */
      #mgeo-hero-bento {
        display: grid;
        grid-template-columns: 1.2fr 1.4fr 0.95fr;
        gap: 14px;
      }
      .mgeo-card {
        position: relative;
        overflow: hidden;
        background: var(--sh-surface);
        border: 1px solid var(--sh-border);
        border-radius: 18px;
        padding: 16px 18px;
        box-shadow: var(--sh-shadow);
      }
      body.dark-mode .mgeo-card {
        background: linear-gradient(155deg, rgba(24, 29, 41, 0.94), rgba(15, 18, 26, 0.96));
        border-color: rgba(255, 255, 255, 0.08);
      }
      /* Precision architectural corner reticles */
      .mgeo-card::before,
      .mgeo-card::after {
        content: "";
        position: absolute;
        width: 11px;
        height: 11px;
        pointer-events: none;
        opacity: 0.68;
      }
      .mgeo-card::before {
        top: 8px;
        inset-inline-start: 8px;
        border-top: 2px solid #D4A843;
        border-inline-start: 2px solid #D4A843;
        border-start-start-radius: 3px;
      }
      .mgeo-card::after {
        bottom: 8px;
        inset-inline-end: 8px;
        border-bottom: 2px solid rgba(139, 26, 43, 0.78);
        border-inline-end: 2px solid rgba(139, 26, 43, 0.78);
        border-end-end-radius: 3px;
      }
      .mgeo-bg-svg {
        position: absolute;
        inset-inline-end: -10px;
        bottom: -14px;
        width: 128px;
        height: 128px;
        opacity: 0.09;
        pointer-events: none;
      }
      body.dark-mode .mgeo-bg-svg { opacity: 0.14; }

      .mgeo-pulse-row {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        font-size: 11px;
        font-weight: 800;
        color: #16a34a;
        background: rgba(22, 163, 74, 0.12);
        border: 1px solid rgba(22, 163, 74, 0.28);
        padding: 3px 10px;
        border-radius: 999px;
      }
      body.dark-mode .mgeo-pulse-row { color: #86efac; }
      .mgeo-pulse-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #22c55e;
        box-shadow: 0 0 0 0 rgba(34, 197, 94, 0.7);
        animation: mgeoPulse 2s infinite;
      }
      @keyframes mgeoPulse {
        0% { box-shadow: 0 0 0 0 rgba(34, 197, 94, 0.75); }
        70% { box-shadow: 0 0 0 8px rgba(34, 197, 94, 0); }
        100% { box-shadow: 0 0 0 0 rgba(34, 197, 94, 0); }
      }
      .mgeo-clock {
        font-size: 24px;
        font-weight: 900;
        letter-spacing: 0.5px;
        font-variant-numeric: tabular-nums;
        margin-top: 8px;
        background: linear-gradient(135deg, var(--sh-text) 30%, #D4A843 100%);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
      }
      .mgeo-date { font-size: 11.5px; color: var(--sh-muted); font-weight: 700; margin-top: 2px; }

      .mgeo-sec-title {
        font-size: 12px;
        font-weight: 800;
        color: var(--sh-muted);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .mgeo-seg-track {
        height: 12px;
        border-radius: 6px;
        background: rgba(148, 163, 184, 0.14);
        display: flex;
        gap: 3px;
        overflow: hidden;
        margin: 12px 0 11px;
        padding: 2px;
      }
      .mgeo-seg {
        height: 100%;
        border-radius: 4px;
        transition: width 0.55s cubic-bezier(0.22, 1, 0.36, 1);
        min-width: 0;
      }
      .mgeo-seg.y1 { background: linear-gradient(90deg, #b91c1c, #ef4444); }
      .mgeo-seg.y2 { background: linear-gradient(90deg, #d97706, #f59e0b); }
      .mgeo-seg.y3 { background: linear-gradient(90deg, #2563eb, #60a5fa); }
      .mgeo-seg.y4 { background: linear-gradient(90deg, #15803d, #22c55e); }
      .mgeo-legend {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 6px;
      }
      .mgeo-leg-item {
        background: rgba(148, 163, 184, 0.08);
        border: 1px solid var(--sh-border);
        border-radius: 9px;
        padding: 5px 7px;
        display: flex;
        flex-direction: column;
        gap: 1px;
      }
      .mgeo-leg-top { display: flex; align-items: center; gap: 5px; font-size: 10.5px; font-weight: 800; color: var(--sh-muted); }
      .mgeo-leg-dot { width: 7px; height: 7px; border-radius: 2px; transform: rotate(45deg); flex-shrink: 0; }
      .mgeo-leg-num { font-size: 14px; font-weight: 900; color: var(--sh-text); font-variant-numeric: tabular-nums; }

      .mgeo-gauge-wrap {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        height: 100%;
      }
      .mgeo-gauge-svg { width: 112px; height: 68px; overflow: visible; flex-shrink: 0; }
      .mgeo-gauge-pct { font-size: 20px; font-weight: 900; fill: var(--sh-text); font-family: Cairo, Inter, sans-serif; }

      /* 5. Sculptural Hexagonal KPI Cards */
      body.muc-shell-active #mas-kpi-strip .mas-kpi-card {
        position: relative;
        overflow: hidden;
        border-radius: 16px !important;
        padding: 16px 18px !important;
        border: 1px solid var(--sh-border) !important;
        background: var(--sh-surface) !important;
      }
      body.muc-shell-active.dark-mode #mas-kpi-strip .mas-kpi-card {
        background: linear-gradient(155deg, rgba(23, 28, 39, 0.92), rgba(15, 18, 26, 0.96)) !important;
        border-color: rgba(255, 255, 255, 0.08) !important;
      }
      body.muc-shell-active #mas-kpi-strip .mas-kpi-card::before {
        content: "";
        position: absolute;
        top: 0;
        inset-inline: 0;
        height: 2.5px;
        background: linear-gradient(90deg, transparent, var(--kpi-accent, #D4A843), transparent);
        opacity: 0.88;
      }
      body.muc-shell-active #mas-kpi-strip .mas-kpi-card:nth-child(1) { --kpi-accent: #e11d48; }
      body.muc-shell-active #mas-kpi-strip .mas-kpi-card:nth-child(2) { --kpi-accent: #3b82f6; }
      body.muc-shell-active #mas-kpi-strip .mas-kpi-card:nth-child(3) { --kpi-accent: #f59e0b; }
      body.muc-shell-active #mas-kpi-strip .mas-kpi-card:nth-child(4) { --kpi-accent: #22c55e; }
      body.muc-shell-active #mas-kpi-strip .mas-kpi-card:hover {
        transform: translateY(-3px) !important;
        border-color: var(--kpi-accent) !important;
        box-shadow: 0 14px 32px rgba(0, 0, 0, 0.24) !important;
      }
      body.muc-shell-active #mas-kpi-strip .mas-kpi-ic {
        width: 48px !important;
        height: 48px !important;
        border-radius: 0 !important;
        clip-path: polygon(50% 0%, 95% 25%, 95% 75%, 50% 100%, 5% 75%, 5% 25%) !important;
        font-size: 18px !important;
      }
      body.muc-shell-active #mas-kpi-strip .mas-kpi-val {
        font-size: 26px !important;
        letter-spacing: -0.5px;
      }
      .mgeo-kpi-bars {
        margin-inline-start: auto;
        display: flex;
        align-items: flex-end;
        gap: 3px;
        height: 28px;
        opacity: 0.65;
      }
      .mgeo-kpi-bars span {
        width: 4px;
        border-radius: 2px;
        background: var(--kpi-accent, #D4A843);
      }

      /* 6. Architectural Octagon Quick Command Tiles */
      body.muc-shell-active #mops-quick-dock .mops-qa-btn {
        position: relative;
        overflow: hidden;
        border-radius: 15px !important;
        padding: 13px 15px !important;
        background: var(--sh-surface) !important;
      }
      body.muc-shell-active.dark-mode #mops-quick-dock .mops-qa-btn {
        background: linear-gradient(155deg, rgba(22, 27, 38, 0.90), rgba(14, 17, 24, 0.95)) !important;
        border-color: rgba(255, 255, 255, 0.08) !important;
      }
      body.muc-shell-active #mops-quick-dock .mops-qa-btn.featured {
        background: linear-gradient(135deg, rgba(139, 26, 43, 0.22), rgba(212, 168, 67, 0.14)) !important;
        border-color: rgba(212, 168, 67, 0.52) !important;
      }
      body.muc-shell-active #mops-quick-dock .mops-qa-ic {
        clip-path: polygon(16% 0%, 84% 0%, 100% 16%, 100% 84%, 84% 100%, 16% 100%, 0% 84%, 0% 16%);
        border-radius: 0 !important;
        width: 42px !important;
        height: 42px !important;
      }
      body.muc-shell-active #mops-quick-dock .mops-qa-btn::after {
        content: "";
        position: absolute;
        inset-inline-end: 0;
        top: 0;
        width: 44px;
        height: 44px;
        background: linear-gradient(225deg, rgba(212, 168, 67, 0.15) 0%, transparent 58%);
        pointer-events: none;
      }

      /* 7. Unified Workspace Table & Sub-Tabs Polish */
      body.muc-shell-active #mas-stu-subtabs { border-radius: 15px !important; padding: 7px 9px !important; background: var(--sh-surface) !important; }
      body.muc-shell-active.dark-mode #mas-stu-subtabs,
      body.muc-shell-active.dark-mode .panel,
      body.muc-shell-active.dark-mode .table-filter-bar,
      body.muc-shell-active.dark-mode .table-wrapper {
        background: rgba(18, 22, 31, 0.92) !important;
        border-color: rgba(255, 255, 255, 0.08) !important;
      }
      body.muc-shell-active .mas-subtab-btn.active {
        background: linear-gradient(135deg, #981829, #7A0C16) !important;
        box-shadow: 0 5px 16px rgba(139, 26, 43, 0.34) !important;
      }
      body.muc-shell-active table tbody tr { transition: background 0.14s ease; }
      body.muc-shell-active.dark-mode table tbody tr:hover { background: rgba(212, 168, 67, 0.07) !important; }

      /* 8. Harmonize Floating Geo Exemptions Button with Obsidian-Gold Palette */
      #csai-admin-geo-fab {
        bottom: 20px !important;
        left: 20px !important;
        background: linear-gradient(135deg, rgba(20, 24, 34, 0.94), rgba(14, 17, 25, 0.98)) !important;
        color: #FDE68A !important;
        border: 1.5px solid rgba(212, 168, 67, 0.52) !important;
        border-radius: 13px !important;
        padding: 9px 15px !important;
        font-size: 12.5px !important;
        font-weight: 800 !important;
        box-shadow: 0 12px 30px rgba(0, 0, 0, 0.42) !important;
        backdrop-filter: blur(10px);
        transition: transform 0.15s ease, border-color 0.15s ease;
      }
      #csai-admin-geo-fab:hover { transform: translateY(-2px); border-color: #FDE68A !important; }

      @media (max-width: 1120px) {
        #mgeo-hero-bento { grid-template-columns: 1fr 1fr; }
        #mgeo-hero-bento > :first-child { grid-column: 1 / -1; }
      }
      @media (max-width: 680px) {
        #mgeo-hero-bento { grid-template-columns: 1fr; }
        .mgeo-legend { grid-template-columns: repeat(2, 1fr); }
      }
    `;
    document.head.appendChild(st);
  }

  function decorateKpiCards() {
    const strip = document.getElementById("mas-kpi-strip");
    if (!strip) return;
    const patterns = [
      [42, 72, 55, 90, 68],
      [60, 48, 82, 70, 95],
      [50, 88, 64, 78, 84],
      [35, 62, 76, 58, 92]
    ];
    strip.querySelectorAll(".mas-kpi-card").forEach((card, idx) => {
      if (card.querySelector(".mgeo-kpi-bars")) return;
      const bars = document.createElement("div");
      bars.className = "mgeo-kpi-bars";
      const heights = patterns[idx % patterns.length];
      bars.innerHTML = heights.map((h) => `<span style="height:${h}%;"></span>`).join("");
      card.appendChild(bars);
    });
  }

  function dockSearchIntoTopbar() {
    const topbar = document.getElementById("muc-as-topbar");
    const topRight = document.getElementById("mas-top-actions");
    const cmdBar = document.getElementById("ap-command-bar");
    const content = document.getElementById("muc-as-content");
    if (!topbar || !topRight || !cmdBar || !content) return;

    let slot = document.getElementById("mgeo-top-search-slot");
    if (!slot) {
      slot = document.createElement("div");
      slot.id = "mgeo-top-search-slot";
      topbar.insertBefore(slot, topRight);
    }

    if (window.innerWidth > 1120) {
      if (cmdBar.parentNode !== slot) {
        slot.appendChild(cmdBar);
        if (!slot.querySelector(".mgeo-kbd")) {
          const kbd = document.createElement("span");
          kbd.className = "mgeo-kbd";
          kbd.textContent = "Ctrl+K";
          slot.appendChild(kbd);
        }
      }
    } else {
      const mainEl = document.querySelector(".admin-main");
      if (cmdBar.parentNode !== content && mainEl) {
        content.insertBefore(cmdBar, mainEl);
      }
    }
  }

  function buildHeroBento() {
    const content = document.getElementById("muc-as-content");
    const kpiStrip = document.getElementById("mas-kpi-strip");
    if (!content || !kpiStrip || document.getElementById("mgeo-hero-bento")) return;

    const hero = document.createElement("section");
    hero.id = "mgeo-hero-bento";
    hero.innerHTML = `
      <div class="mgeo-card">
        <svg class="mgeo-bg-svg" viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.2">
          <polygon points="60,8 106,34 106,86 60,112 14,86 14,34" />
          <polygon points="60,24 92,42 92,78 60,96 28,78 28,42" />
          <line x1="60" y1="8" x2="60" y2="112" />
          <line x1="14" y1="34" x2="106" y2="86" />
          <line x1="106" y1="34" x2="14" y2="86" />
        </svg>
        <div class="mgeo-pulse-row">
          <span class="mgeo-pulse-dot"></span>
          <span>${L("\u0627\u0644\u0645\u0646\u0638\u0648\u0645\u0629 \u0646\u0634\u0637\u0629 \u00b7 Cloudflare Edge", "SYSTEM ONLINE | CLOUDFLARE EDGE")}</span>
        </div>
        <div class="mgeo-clock" id="mgeo-clock">--:--:--</div>
        <div class="mgeo-date" id="mgeo-date">${L("\u0644\u0648\u062d\u0629 \u0627\u0644\u0642\u064a\u0627\u062f\u0629 \u0627\u0644\u0647\u0646\u062f\u0633\u064a\u0629 \u2014 \u0643\u0644\u064a\u0629 \u0627\u0644\u062d\u0627\u0633\u0628\u0627\u062a \u0648\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064a", "Engineering Command Center - CSAI MUC")}</div>
      </div>

      <div class="mgeo-card">
        <div class="mgeo-sec-title">
          <span><i class="fa-solid fa-layer-group" style="color:#D4A843;margin-inline-end:6px;"></i>${L("\u062a\u0648\u0632\u064a\u0639 \u0627\u0644\u0637\u0644\u0627\u0628 \u062d\u0633\u0628 \u0627\u0644\u0641\u0631\u0642 \u0627\u0644\u062f\u0631\u0627\u0633\u064a\u0629", "Students by Academic Year")}</span>
          <span id="mgeo-yr-total" style="font-family:monospace;color:#D4A843;font-weight:900;">0</span>
        </div>
        <div class="mgeo-seg-track">
          <div class="mgeo-seg y1" id="mgeo-seg-1" style="width:25%;"></div>
          <div class="mgeo-seg y2" id="mgeo-seg-2" style="width:25%;"></div>
          <div class="mgeo-seg y3" id="mgeo-seg-3" style="width:25%;"></div>
          <div class="mgeo-seg y4" id="mgeo-seg-4" style="width:25%;"></div>
        </div>
        <div class="mgeo-legend">
          <div class="mgeo-leg-item"><div class="mgeo-leg-top"><span class="mgeo-leg-dot" style="background:#ef4444;"></span>${L("\u0641\u0631\u0642\u0629 1", "Year 1")}</div><div class="mgeo-leg-num" id="mgeo-cnt-1">-</div></div>
          <div class="mgeo-leg-item"><div class="mgeo-leg-top"><span class="mgeo-leg-dot" style="background:#f59e0b;"></span>${L("\u0641\u0631\u0642\u0629 2", "Year 2")}</div><div class="mgeo-leg-num" id="mgeo-cnt-2">-</div></div>
          <div class="mgeo-leg-item"><div class="mgeo-leg-top"><span class="mgeo-leg-dot" style="background:#3b82f6;"></span>${L("\u0641\u0631\u0642\u0629 3", "Year 3")}</div><div class="mgeo-leg-num" id="mgeo-cnt-3">-</div></div>
          <div class="mgeo-leg-item"><div class="mgeo-leg-top"><span class="mgeo-leg-dot" style="background:#22c55e;"></span>${L("\u0641\u0631\u0642\u0629 4", "Year 4")}</div><div class="mgeo-leg-num" id="mgeo-cnt-4">-</div></div>
        </div>
      </div>

      <div class="mgeo-card">
        <div class="mgeo-gauge-wrap">
          <div style="min-width:0;">
            <div style="font-size:12px;font-weight:800;color:var(--sh-muted);">${L("\u0646\u0633\u0628\u0629 \u0631\u0628\u0637 \u0627\u0644\u0647\u0648\u0627\u062a\u0641", "Device Binding Rate")}</div>
            <div id="mgeo-bind-sub" style="font-size:12px;font-weight:800;color:var(--sh-text);margin-top:6px;">- / -</div>
            <div style="font-size:11px;color:var(--sh-muted);margin-top:3px;">Zero-Trust Device Lock</div>
          </div>
          <svg class="mgeo-gauge-svg" viewBox="0 0 120 74">
            <defs>
              <linearGradient id="mgeoArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="#8B1A2B" />
                <stop offset="55%" stop-color="#D4A843" />
                <stop offset="100%" stop-color="#22c55e" />
              </linearGradient>
            </defs>
            <path d="M 12 62 A 48 48 0 0 1 108 62" fill="none" stroke="rgba(148,163,184,0.18)" stroke-width="9" stroke-linecap="round" />
            <path id="mgeo-arc-val" d="M 12 62 A 48 48 0 0 1 108 62" fill="none" stroke="url(#mgeoArcGrad)" stroke-width="9" stroke-linecap="round" stroke-dasharray="151" stroke-dashoffset="151" style="transition:stroke-dashoffset 0.7s cubic-bezier(0.22,1,0.36,1);" />
            <text id="mgeo-arc-txt" x="60" y="56" text-anchor="middle" class="mgeo-gauge-pct">0%</text>
          </svg>
        </div>
      </div>
    `;

    content.insertBefore(hero, kpiStrip);
    startLiveClock();
    refreshTelemetry();
  }

  function startLiveClock() {
    if (clockTimer) return;
    const tick = () => {
      const ck = document.getElementById("mgeo-clock");
      const dt = document.getElementById("mgeo-date");
      if (!ck) return;
      const now = new Date();
      try {
        ck.textContent = now.toLocaleTimeString(isEn() ? "en-US" : "ar-EG", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
        if (dt) {
          dt.textContent = now.toLocaleDateString(isEn() ? "en-US" : "ar-EG", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
        }
      } catch {}
    };
    tick();
    clockTimer = setInterval(tick, 1000);
  }

  async function refreshTelemetry() {
    const jwt = getJwt();
    if (!jwt) return;
    try {
      const res = await fetch("/api/admin/overview", { headers: { Authorization: "Bearer " + jwt } });
      if (!res.ok) return;
      const d = await res.json();

      const students = d.students || [];
      const locks = d.locks || [];
      const counts = { "1": 0, "2": 0, "3": 0, "4": 0 };
      students.forEach((s) => {
        const y = String(s.academicYear || "1");
        if (counts[y] !== undefined) counts[y]++;
        else counts["1"]++;
      });

      const total = students.length;
      const totEl = document.getElementById("mgeo-yr-total");
      if (totEl) totEl.textContent = total > 0 ? total.toLocaleString() : L("\u0628\u0627\u0646\u062a\u0638\u0627\u0631 \u0642\u064a\u062f \u0627\u0644\u0637\u0644\u0627\u0628", "0");

      for (const y of ["1", "2", "3", "4"]) {
        const cEl = document.getElementById("mgeo-cnt-" + y);
        const sEl = document.getElementById("mgeo-seg-" + y);
        if (cEl) cEl.textContent = counts[y].toLocaleString();
        if (sEl) {
          const pct = total > 0 ? Math.round((counts[y] / total) * 100) : 25;
          sEl.style.width = (total > 0 && counts[y] === 0 ? 0 : Math.max(4, pct)) + "%";
        }
      }

      const boundPct = total > 0 ? Math.min(100, Math.round((locks.length / total) * 100)) : 0;
      const arc = document.getElementById("mgeo-arc-val");
      const txt = document.getElementById("mgeo-arc-txt");
      const sub = document.getElementById("mgeo-bind-sub");
      if (arc) arc.style.strokeDashoffset = String(Math.round(151 - (151 * boundPct) / 100));
      if (txt) txt.textContent = boundPct + "%";
      if (sub) sub.textContent = `${locks.length.toLocaleString()} ${L("\u062c\u0647\u0627\u0632 \u0645\u0631\u0628\u0648\u0637 \u0645\u0646", "of")} ${total.toLocaleString()}`;
    } catch {}
  }

  function applyGeometryLayer() {
    if (!document.getElementById("muc-admin-app-shell")) return;
    injectGeometryStyles();
    buildHeroBento();
    decorateKpiCards();
    dockSearchIntoTopbar();
  }

  window.MUC_GEOM_REFRESH = refreshTelemetry;
  window.addEventListener("resize", () => dockSearchIntoTopbar());

  setInterval(applyGeometryLayer, 850);
  setTimeout(applyGeometryLayer, 350);
  setTimeout(refreshTelemetry, 1600);
})();
