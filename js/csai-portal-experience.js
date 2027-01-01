// MUC CSAI Faculty Portal Experience: Flagship Splash + Loading Pill + Anti-Copy + Stylized Footer & Privacy/Terms (v16.5)
(function () {
  function isEn() {
    const html = document.documentElement;
    if (html.dir && html.dir.toLowerCase() === "ltr") return true;
    if (html.lang && html.lang.toLowerCase().startsWith("en")) return true;
    const ls = (localStorage.getItem("muc_lang") || "ar").toLowerCase();
    return ls.startsWith("en");
  }

  function injectFontsAndStyles() {
    if (!document.getElementById("muc-sig-font")) {
      const link = document.createElement("link");
      link.id = "muc-sig-font";
      link.rel = "stylesheet";
      link.href = "https://fonts.googleapis.com/css2?family=Great+Vibes&display=swap";
      document.head.appendChild(link);
    }
    if (document.getElementById("muc-portal-exp-style")) return;
    const st = document.createElement("style");
    st.id = "muc-portal-exp-style";
    st.textContent = `
      /* ===== 1) Global Anti-Copy & No-Selection Lock (allows inputs/textareas/selects) ===== */
      html, body, body * {
        -webkit-user-select: none !important;
        -moz-user-select: none !important;
        -ms-user-select: none !important;
        user-select: none !important;
        -webkit-touch-callout: none !important;
      }
      input, textarea, select, [contenteditable="true"] {
        -webkit-user-select: text !important;
        -moz-user-select: text !important;
        -ms-user-select: text !important;
        user-select: text !important;
        -webkit-touch-callout: default !important;
      }

      /* ===== 2) Flagship Cinematic Launch Splash Screen ===== */
      #muc-splash-screen {
        position: fixed;
        inset: 0;
        z-index: 999999;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        background:
          radial-gradient(circle at 50% 34%, rgba(212, 168, 83, 0.18), transparent 46%),
          radial-gradient(circle at 50% 42%, rgba(165, 22, 42, 0.55), transparent 68%),
          linear-gradient(165deg, #680d18 0%, #531210 48%, #2e0709 100%);
        color: #fff;
        overflow: hidden;
        transition: opacity 0.44s cubic-bezier(0.22, 1, 0.36, 1), transform 0.44s cubic-bezier(0.22, 1, 0.36, 1);
      }
      #muc-splash-screen.muc-splash-exit {
        opacity: 0;
        transform: scale(1.05);
        pointer-events: none;
      }
      .muc-wave-pattern {
        position: absolute;
        inset: 0;
        opacity: 0.11;
        background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'%3E%3Cpath d='M0 120 A120 120 0 0 1 120 0 M0 80 A80 80 0 0 1 80 0 M0 40 A40 40 0 0 1 40 0 M40 120 A80 80 0 0 1 120 40 M80 120 A40 40 0 0 1 120 80' fill='none' stroke='%23f3d285' stroke-width='1.2'/%3E%3C/svg%3E");
        background-size: 135px 135px;
        pointer-events: none;
      }
      .muc-splash-orb {
        position: absolute;
        border-radius: 50%;
        filter: blur(54px);
        pointer-events: none;
        opacity: 0.45;
      }
      .muc-splash-orb.o1 {
        width: 260px; height: 260px;
        top: -60px; left: -60px;
        background: radial-gradient(circle, rgba(243, 210, 133, 0.38), transparent 70%);
        animation: mucOrbFloat 6s ease-in-out infinite alternate;
      }
      .muc-splash-orb.o2 {
        width: 280px; height: 280px;
        bottom: -80px; right: -60px;
        background: radial-gradient(circle, rgba(185, 28, 56, 0.52), transparent 70%);
        animation: mucOrbFloat 7s ease-in-out infinite alternate-reverse;
      }
      .muc-splash-center {
        position: relative;
        z-index: 2;
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        padding: 24px;
      }
      .muc-splash-badge-wrap {
        position: relative;
        width: 114px;
        height: 114px;
        display: flex;
        align-items: center;
        justify-content: center;
        margin-bottom: 22px;
        animation: mucSplashPop 0.7s cubic-bezier(0.16, 1, 0.3, 1) both;
      }
      .muc-splash-halo {
        position: absolute;
        inset: -8px;
        border-radius: 34px;
        background: conic-gradient(from 0deg, transparent 0deg, rgba(243, 210, 133, 0.78) 65deg, transparent 140deg, rgba(255, 255, 255, 0.38) 230deg, transparent 360deg);
        animation: mucHaloSpin 3.2s linear infinite;
        -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
        -webkit-mask-composite: xor;
        mask-composite: exclude;
        padding: 2px;
      }
      .muc-splash-ring {
        position: absolute;
        inset: -16px;
        border-radius: 38px;
        border: 1.5px solid rgba(243, 210, 133, 0.34);
        animation: mucRingPulse 1.7s ease-out infinite;
      }
      .muc-splash-badge {
        width: 104px;
        height: 104px;
        border-radius: 28px;
        background: linear-gradient(145deg, rgba(255, 255, 255, 0.96), rgba(248, 240, 241, 0.92));
        border: 2px solid rgba(243, 210, 133, 0.55);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 10px;
        box-shadow: 0 22px 54px rgba(0, 0, 0, 0.42);
      }
      .muc-splash-badge img {
        width: 100%;
        height: 100%;
        border-radius: 16px;
        object-fit: contain;
      }
      .muc-splash-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 12px;
        border-radius: 999px;
        background: rgba(243, 210, 133, 0.15);
        border: 1px solid rgba(243, 210, 133, 0.36);
        color: #f7dfa0;
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.7px;
        margin-bottom: 10px;
        animation: mucFadeUp 0.55s 0.12s cubic-bezier(0.16, 1, 0.3, 1) both;
      }
      .muc-splash-title {
        font-size: 24px;
        font-weight: 900;
        letter-spacing: 0.3px;
        margin: 0 0 6px;
        background: linear-gradient(90deg, #ffffff 0%, #f9e4ad 50%, #ffffff 100%);
        background-size: 200% auto;
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        animation: mucFadeUp 0.6s 0.18s cubic-bezier(0.16, 1, 0.3, 1) both, mucTextShimmer 2.4s linear infinite;
      }
      .muc-splash-sub {
        font-size: 14px;
        color: rgba(255, 236, 240, 0.9);
        font-weight: 700;
        margin: 0 0 24px;
        animation: mucFadeUp 0.6s 0.28s cubic-bezier(0.16, 1, 0.3, 1) both;
      }
      .muc-splash-loader {
        width: 176px;
        height: 4px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.16);
        overflow: hidden;
        animation: mucFadeUp 0.5s 0.34s both;
      }
      .muc-splash-bar {
        height: 100%;
        width: 0%;
        border-radius: 999px;
        background: linear-gradient(90deg, #d4a853, #fff6db, #d4a853);
        box-shadow: 0 0 12px rgba(243, 210, 133, 0.7);
        animation: mucBarFill 1.35s 0.15s cubic-bezier(0.4, 0, 0.2, 1) forwards;
      }
      .muc-splash-foot {
        position: absolute;
        bottom: 24px;
        z-index: 2;
        font-size: 12px;
        letter-spacing: 0.45px;
        color: rgba(255, 240, 220, 0.72);
        font-weight: 700;
        animation: mucFadeUp 0.6s 0.4s both;
      }
      @keyframes mucSplashPop { 0% { opacity: 0; transform: scale(0.65) translateY(16px); } 100% { opacity: 1; transform: scale(1) translateY(0); } }
      @keyframes mucHaloSpin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
      @keyframes mucRingPulse { 0% { transform: scale(0.95); opacity: 0.7; } 100% { transform: scale(1.22); opacity: 0; } }
      @keyframes mucOrbFloat { 0% { transform: translate(0, 0) scale(1); } 100% { transform: translate(22px, 16px) scale(1.08); } }
      @keyframes mucTextShimmer { 0% { background-position: 0% center; } 100% { background-position: 200% center; } }
      @keyframes mucFadeUp { 0% { opacity: 0; transform: translateY(12px); } 100% { opacity: 1; transform: translateY(0); } }
      @keyframes mucBarFill { 0% { width: 0%; } 65% { width: 82%; } 100% { width: 100%; } }

      /* ===== 3) Centered Floating "يتم التحميل" Pill (Matches Student Portal) ===== */
      #muc-loading-pill {
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%) scale(0.94);
        z-index: 99985;
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 14px 22px;
        border-radius: 14px;
        background: rgba(255, 255, 255, 0.96);
        color: #1e293b;
        border: 1px solid rgba(15, 23, 42, 0.08);
        box-shadow: 0 16px 42px rgba(15, 23, 42, 0.22);
        font-size: 14px;
        font-weight: 700;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.18s ease, transform 0.18s ease;
        backdrop-filter: blur(10px);
      }
      body.theme-dark #muc-loading-pill {
        background: rgba(26, 28, 33, 0.96);
        color: #eaecef;
        border: 1px solid rgba(255, 255, 255, 0.1);
        box-shadow: 0 18px 46px rgba(0, 0, 0, 0.55);
      }
      #muc-loading-pill.show {
        opacity: 1;
        transform: translate(-50%, -50%) scale(1);
      }
      .muc-pill-spin {
        width: 20px;
        height: 20px;
        border-radius: 50%;
        border: 2.5px solid rgba(148, 163, 184, 0.28);
        border-top-color: #8b1a2b;
        animation: mucPillSpin 0.72s linear infinite;
        flex-shrink: 0;
      }
      body.theme-dark .muc-pill-spin {
        border-color: rgba(255, 255, 255, 0.14);
        border-top-color: #d4a853;
      }
      @keyframes mucPillSpin { to { transform: rotate(360deg); } }

      /* ===== 4) Enterprise Footer & Stylized Eng : Ahmed M Hosny Signature ===== */
      .site-credit.muc-pro-footer {
        margin-top: auto;
        padding: 18px 16px 22px !important;
        border-top: 1px solid var(--border-color, rgba(148,163,184,0.22)) !important;
        background: var(--bg-surface, #ffffff) !important;
        text-align: center;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        font-size: 12.5px;
        color: var(--text-muted, #64748b) !important;
      }
      body.theme-dark .site-credit.muc-pro-footer {
        background: #16181D !important;
        border-top-color: #2B2F38 !important;
        color: #9CA3AF !important;
      }
      .muc-legal-links {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        flex-wrap: wrap;
      }
      .muc-legal-btn {
        background: transparent;
        border: none;
        color: var(--text-muted, #64748b);
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 700;
        cursor: pointer;
        padding: 3px 8px;
        border-radius: 6px;
        transition: color 0.15s, background 0.15s;
      }
      .muc-legal-btn:hover {
        color: #c89b3c;
        background: rgba(200, 155, 60, 0.12);
      }
      .muc-dev-credit {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        flex-wrap: wrap;
        font-size: 12.5px;
      }
      .muc-dev-sig {
        font-family: "Great Vibes", "Brush Script MT", cursive !important;
        font-size: 28px;
        font-weight: 400;
        letter-spacing: 0.6px;
        background: linear-gradient(135deg, #a31c2e 0%, #d4a644 55%, #a31c2e 100%);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        padding: 0 6px;
        line-height: 1.25;
        direction: ltr;
        display: inline-block;
      }
      body.theme-dark .muc-dev-sig,
      .credit-on-dark .muc-dev-sig {
        background: linear-gradient(135deg, #f3d285 0%, #ffffff 50%, #e57a87 100%);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
      }
      .credit-on-dark .muc-dev-sig {
        font-size: 22px;
      }
    `;
    document.head.appendChild(st);
  }

  // 1) Anti-Copy & Selection Event Lock
  (function installAntiCopy() {
    if (window.__mucPortalAntiCopy) return;
    window.__mucPortalAntiCopy = true;
    const isInput = (t) => Boolean(t && t.closest && t.closest("input, textarea, select, [contenteditable='true']"));
    document.addEventListener("copy", (e) => { if (!isInput(e.target)) e.preventDefault(); }, true);
    document.addEventListener("cut", (e) => { if (!isInput(e.target)) e.preventDefault(); }, true);
    document.addEventListener("contextmenu", (e) => { if (!isInput(e.target)) e.preventDefault(); }, true);
    document.addEventListener("selectstart", (e) => { if (!isInput(e.target)) e.preventDefault(); }, true);
  })();

  // 2) Cinematic Launch Splash Screen
  function launchSplash() {
    if (document.getElementById("muc-splash-screen")) return;
    const en = isEn();
    const isAdminPage = Boolean(document.getElementById("admin-app-view"));
    const sp = document.createElement("div");
    sp.id = "muc-splash-screen";
    sp.dir = en ? "ltr" : "rtl";
    sp.innerHTML = `
      <div class="muc-wave-pattern"></div>
      <div class="muc-splash-orb o1"></div>
      <div class="muc-splash-orb o2"></div>
      <div class="muc-splash-center">
        <div class="muc-splash-badge-wrap">
          <div class="muc-splash-ring"></div>
          <div class="muc-splash-halo"></div>
          <div class="muc-splash-badge">
            <img src="./assets/images/logo.jpg" alt="MUC" onerror="this.style.display='none';" />
          </div>
        </div>
        <div class="muc-splash-pill">CSAI · MUC 2026</div>
        <h1 class="muc-splash-title">May University in Cairo</h1>
        <p class="muc-splash-sub">${en ? "Faculty of Computers &amp; Artificial Intelligence" : "كلية الحاسبات والذكاء الاصطناعي"}</p>
        <div class="muc-splash-loader"><div class="muc-splash-bar"></div></div>
      </div>
      <div class="muc-splash-foot">${isAdminPage
        ? (en ? "Academic Administration Portal · MUC" : "بوابة الإدارة الأكاديمية · جامعة مايو")
        : (en ? "Smart Faculty Portal · Offline Ready" : "بوابة عضو هيئة التدريس الذكية · تعمل أوفلاين")}</div>
    `;
    document.body.appendChild(sp);
    setTimeout(() => {
      sp.classList.add("muc-splash-exit");
      setTimeout(() => { if (sp.parentNode) sp.remove(); }, 460);
    }, 1450);
  }

  // 3) Centered Floating "يتم التحميل" Pill on Slow API Fetches (>220ms)
  let pillCount = 0;
  let pillDelayTimer = null;

  function ensurePill() {
    let el = document.getElementById("muc-loading-pill");
    if (!el && document.body) {
      el = document.createElement("div");
      el.id = "muc-loading-pill";
      el.innerHTML = '<span class="muc-pill-spin"></span><span id="muc-pill-txt"></span>';
      document.body.appendChild(el);
    }
    if (el) {
      const en = isEn();
      el.dir = en ? "ltr" : "rtl";
      const txt = el.querySelector("#muc-pill-txt");
      if (txt) txt.textContent = en ? "Loading..." : "يتم التحميل...";
    }
    return el;
  }

  function showLoadingPill() {
    if (document.getElementById("muc-splash-screen")) return;
    pillCount++;
    if (!pillDelayTimer) {
      pillDelayTimer = setTimeout(() => {
        pillDelayTimer = null;
        if (pillCount > 0 && !document.getElementById("muc-splash-screen")) {
          const el = ensurePill();
          if (el) el.classList.add("show");
        }
      }, 220);
    }
  }

  function hideLoadingPill() {
    pillCount = Math.max(0, pillCount - 1);
    if (pillCount > 0) return;
    if (pillDelayTimer) { clearTimeout(pillDelayTimer); pillDelayTimer = null; }
    const el = document.getElementById("muc-loading-pill");
    if (el) el.classList.remove("show");
  }

  if (!window.__mucPortalFetchHooked && typeof window.fetch === "function") {
    window.__mucPortalFetchHooked = true;
    const prevFetch = window.fetch.bind(window);
    window.fetch = async function (input, init) {
      const urlStr = typeof input === "string" ? input : (input && input.url) || "";
      const isTracked =
        urlStr.includes("/api/") &&
        !urlStr.includes("/api/time") &&
        !urlStr.includes("/api/health") &&
        !urlStr.includes("/api/session/live-code/") &&
        !urlStr.includes("/api/docs/query");
      if (isTracked) showLoadingPill();
      try {
        return await prevFetch(input, init);
      } finally {
        if (isTracked) hideLoadingPill();
      }
    };
  }

  // 4) Faculty Privacy Policy & Terms Modals + Stylized Eng : Ahmed M Hosny Footer
  function openFacultyLegalModal(type) {
    document.getElementById("muc-legal-modal")?.remove();
    const en = isEn();
    const isTerms = type === "terms";
    const isDark = document.body.classList.contains("theme-dark");
    const bg = isDark ? "#1A1C21" : "#ffffff";
    const fg = isDark ? "#EAECEF" : "#0f172a";
    const brd = isDark ? "#2B2F38" : "#e2e8f0";
    const dir = en ? "ltr" : "rtl";
    const padSide = en ? "padding-left:18px;text-align:left;" : "padding-right:18px;text-align:right;";

    const title = en
      ? (isTerms ? "Faculty Terms & Academic Governance" : "Faculty Privacy Policy & Data Protection")
      : (isTerms ? "الشروط والأحكام وضوابط الاستخدام" : "سياسة الخصوصية وحماية البيانات الأكاديمية");

    const body = en
      ? (isTerms
          ? `<ul style="${padSide}line-height:1.85;margin:0;display:grid;gap:9px;">
              <li><b>Authorized Faculty Access:</b> This portal is strictly reserved for authorized faculty members, teaching assistants, and academic administrators of the Faculty of Computers &amp; AI – May University in Cairo (MUC).</li>
              <li><b>Course Ownership &amp; Data Isolation:</b> Each instructor is strictly isolated to their assigned courses. Sharing faculty credentials or attempting unauthorized access to other courses is prohibited.</li>
              <li><b>Attendance &amp; Grading Integrity:</b> All attendance records, manual overrides, warning documents, and grade modifications are timestamped and audited according to university bylaws.</li>
              <li><b>Intellectual Property:</b> Uploaded lectures, lab sheets, and online quizzes remain the academic property of the instructor and May University in Cairo.</li>
            </ul>`
          : `<ul style="${padSide}line-height:1.85;margin:0;display:grid;gap:9px;">
              <li><b>Confidentiality of Student Records:</b> Student academic IDs, attendance sheets, and grades accessed through this portal are strictly confidential and may only be used for official educational duties.</li>
              <li><b>Zero-Trust Security &amp; Encryption:</b> All API traffic is encrypted via HTTPS and protected by signed session tokens (JWT) and server-side course ownership verification on Cloudflare Edge.</li>
              <li><b>Offline Session Caching:</b> Offline QR/PIN sessions are temporarily stored locally in the instructor's browser until network connectivity resumes and syncs securely to the university database.</li>
              <li><b>Account Responsibility:</b> Faculty members are advised to sign out when using shared lecture hall computers and to update their passwords periodically from Account Settings.</li>
            </ul>`)
      : (isTerms
          ? `<ul style="${padSide}line-height:1.9;margin:0;display:grid;gap:8px;">
              <li><b>الاستخدام الأكاديمي المصرح به:</b> هذه البوابة مخصصة حصرياً لأعضاء هيئة التدريس والهيئة المعاونة والإدارة الأكاديمية بكلية الحاسبات والذكاء الاصطناعي – جامعة مايو بالقاهرة.</li>
              <li><b>عزل المقررات وأمان الحساب:</b> يقتصر وصول كل عضو هيئة تدريس على مقرراته المسندة فقط، ويُحظر مشاركة بيانات الدخول أو محاولة الوصول لبيانات مقررات أخرى.</li>
              <li><b>نزاهة الحضور والدرجات:</b> جميع سجلات الحضور والتعديلات اليدوية والإنذارات الأكاديمية وتعديلات الدرجات موثّقة بالتوقيت وتخضع للوائح المعتمدة بالجامعة.</li>
              <li><b>حقوق الملكية الفكرية:</b> تظل جميع المحاضرات والشيتات والاختبارات المرفوعة ملكية فكرية لأعضاء هيئة التدريس وجامعة مايو بالقاهرة.</li>
            </ul>`
          : `<ul style="${padSide}line-height:1.9;margin:0;display:grid;gap:8px;">
              <li><b>سرية بيانات الطلاب:</b> كافة الأرقام الجامعية وكشوف الحضور والدرجات المتاحة في هذه البوابة تُعد بيانات أكاديمية سرية لا يجوز تداولها خارج نطاق العمل الجامعي الرسمي.</li>
              <li><b>التشفير والحماية السحابية:</b> كافة الاتصالات مشفّرة بالكامل (HTTPS) ومحمية برموز جلسة موقّعة (JWT) وتحقق ملكية صارم على خوادم Cloudflare Edge.</li>
              <li><b>التخزين المؤقت للأوفلاين:</b> جلسات الحضور بدون إنترنت تُحفظ مؤقتاً ومشفّرة على متصفح الدكتور وتُزامن تلقائياً فور عودة الاتصال بالشبكة.</li>
              <li><b>مسؤولية الجهاز المشترك:</b> يُنصح بتسجيل الخروج فور انتهاء المحاضرة عند استخدام أجهزة المدرجات المشتركة وتحديث كلمة المرور دورياً من الإعدادات.</li>
            </ul>`);

    const ov = document.createElement("div");
    ov.id = "muc-legal-modal";
    ov.style.cssText = "position:fixed;inset:0;z-index:99998;background:rgba(15,23,42,0.72);display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(5px);";
    ov.innerHTML = `
      <div style="background:${bg};color:${fg};border:1px solid ${brd};border-radius:18px;max-width:560px;width:100%;padding:22px;box-shadow:0 24px 60px rgba(0,0,0,0.4);direction:${dir};">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid ${brd};">
          <h3 style="margin:0;font-size:16.5px;font-weight:800;color:${fg};">${title}</h3>
          <button type="button" id="muc-leg-x" style="border:none;background:transparent;color:${fg};font-size:20px;cursor:pointer;padding:2px 6px;">×</button>
        </div>
        <div style="font-size:13.5px;color:${fg};opacity:0.92;">${body}</div>
        <div style="display:flex;justify-content:flex-end;margin-top:18px;">
          <button type="button" id="muc-leg-ok" style="background:#8b1a2b;color:#fff;border:none;padding:9px 22px;border-radius:10px;font-weight:800;cursor:pointer;font-family:inherit;">${en ? "I Understand" : "تم الفهم"}</button>
        </div>
      </div>`;
    document.body.appendChild(ov);
    ov.querySelector("#muc-leg-x").onclick = () => ov.remove();
    ov.querySelector("#muc-leg-ok").onclick = () => ov.remove();
    ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  }

  function enhanceFooters() {
    const lang = isEn() ? "en" : "ar";
    const copyText = lang === "en"
      ? "Faculty of Computers &amp; AI · May University in Cairo © 2026"
      : "كلية الحاسبات والذكاء الاصطناعي · جامعة مايو بالقاهرة © 2026";
    const termsLbl = lang === "en" ? "Terms &amp; Conditions" : "الشروط والأحكام";
    const privLbl = lang === "en" ? "Privacy Policy" : "سياسة الخصوصية";
    const applyLbl = lang === "en" ? "Academic governance &amp; privacy apply" : "تطبق ضوابط الخصوصية واللوائح الأكاديمية";
    const devLbl = lang === "en" ? "Designed &amp; developed by" : "تم تصميم وتطوير الموقع بواسطة";

    document.querySelectorAll("footer.site-credit, footer.auth-credit, .auth-credit").forEach((el) => {
      if (el.dataset.mucLang === lang) return;
      el.dataset.mucLang = lang;
      el.classList.add("muc-pro-footer");
      el.dir = lang === "en" ? "ltr" : "rtl";
      el.innerHTML = `
        <div style="font-weight:700;">${copyText}</div>
        <div class="muc-legal-links">
          <button type="button" class="muc-legal-btn" data-legal="terms">${termsLbl}</button>
          <span style="opacity:.4;">•</span>
          <button type="button" class="muc-legal-btn" data-legal="privacy">${privLbl}</button>
          <span style="opacity:.4;">•</span>
          <span style="font-size:11.5px;opacity:.85;">${applyLbl}</span>
        </div>
        <div class="muc-dev-credit">
          <span>${devLbl}</span>
          <span class="muc-dev-sig">Eng : Ahmed M Hosny</span>
        </div>`;
      el.querySelectorAll(".muc-legal-btn").forEach((b) => {
        b.onclick = () => openFacultyLegalModal(b.dataset.legal);
      });
    });

    // Also upgrade QR & Offline projector footer bars with the signature
    document.querySelectorAll(".credit-on-dark").forEach((el) => {
      if (el.dataset.mucLang === lang) return;
      el.dataset.mucLang = lang;
      el.dir = lang === "en" ? "ltr" : "rtl";
      el.innerHTML = `
        <span style="opacity:0.9;">${devLbl}</span>
        <span class="muc-dev-sig">Eng : Ahmed M Hosny</span>
        <span style="opacity:0.75;font-size:11.5px;">· ${copyText}</span>`;
    });
  }

  injectFontsAndStyles();
  const boot = () => {
    launchSplash();
    enhanceFooters();
    setInterval(enhanceFooters, 1200);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
