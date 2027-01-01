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
    const surface2 = isDark ? "#20232A" : "#f8fafc";
    const fg = isDark ? "#EAECEF" : "#0f172a";
    const sub = isDark ? "#9CA3AF" : "#475569";
    const brd = isDark ? "#2B2F38" : "#e2e8f0";
    const accent = isDark ? "#E57A87" : "#7A0C16";
    const dir = en ? "ltr" : "rtl";
    const align = en ? "left" : "right";

    const section = (num, heading, points) => `
      <div style="background:${surface2};border:1px solid ${brd};border-radius:12px;padding:13px 15px;margin-bottom:11px;text-align:${align};">
        <div style="font-size:13.5px;font-weight:800;color:${accent};margin-bottom:6px;display:flex;align-items:center;gap:7px;">
          <span style="display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:7px;background:rgba(122,12,22,0.14);color:${accent};font-size:11.5px;font-weight:900;flex-shrink:0;">${num}</span>
          <span>${heading}</span>
        </div>
        <ul style="margin:0;padding-${en ? "left" : "right"}:18px;display:grid;gap:5px;font-size:12.8px;line-height:1.85;color:${fg};opacity:0.93;">
          ${points.map((p) => `<li>${p}</li>`).join("")}
        </ul>
      </div>`;

    const title = en
      ? (isTerms ? "Terms & Conditions — Faculty Portal" : "Privacy Policy — Faculty Portal")
      : (isTerms ? "الشروط والأحكام — بوابة أعضاء هيئة التدريس" : "سياسة الخصوصية وحماية البيانات — بوابة أعضاء هيئة التدريس");

    const metaLine = en
      ? "Faculty of Computers & AI · May University in Cairo (MUC) · Academic Year 2026/2027 · v2.0"
      : "كلية الحاسبات والذكاء الاصطناعي · جامعة مايو بالقاهرة (MUC) · العام الجامعي 2026/2027 · الإصدار 2.0";

    const body = en
      ? (isTerms
          ? [
              section("1", "Scope & Acceptance of Use", [
                "This portal is an official academic system exclusively reserved for faculty members, teaching assistants, and authorized academic coordinators at the Faculty of Computers &amp; Artificial Intelligence, May University in Cairo.",
                "Signing in or using any feature of the portal constitutes full acceptance of these terms and all institutional academic guidelines."
              ]),
              section("2", "Account Security & Course Isolation", [
                "Each faculty account is personal and strictly scoped to the courses officially assigned to it by the college administration.",
                "Sharing login credentials, allowing unauthorized persons to operate the account, or attempting to access courses outside your assignment is strictly prohibited.",
                "When using shared lecture hall or laboratory computers, instructors must sign out immediately after ending the session."
              ]),
              section("3", "Attendance, Warnings & Gradebook Governance", [
                "Attendance sessions (online QR/PIN or offline mode), manual attendance adjustments, academic warnings, and gradebook entries are officially logged with timestamps.",
                "Instructors are responsible for reviewing pending offline sessions before finalizing absence columns and verifying quiz grades prior to publishing them to students."
              ]),
              section("4", "Academic Content & Intellectual Property", [
                "All uploaded lectures, lab sheets, announcements, and online assessments remain the academic property of their authors and May University in Cairo.",
                "Uploaded content must strictly serve course instruction and comply with university ethics and academic standards."
              ]),
              section("5", "Offline Mode & Service Continuity", [
                "Offline attendance mode is provided to ensure uninterrupted lecture management in halls with limited connectivity. Instructors should reconnect the device after class so recorded sessions sync automatically.",
                "The college administration reserves the right to perform scheduled maintenance or update system features and usage terms when needed."
              ])
            ].join("")
          : [
              section("1", "Information Managed on the Portal", [
                "<b>Faculty Account Data:</b> Name, university email, academic title/role, department, and assigned courses and sections.",
                "<b>Academic Course Records:</b> Enrolled student lists, attendance histories, warning records, uploaded materials, quizzes, and gradebook scores.",
                "<b>Security &amp; Activity Logs:</b> Sign-in timestamps and critical administrative actions (such as exports or grade updates) to safeguard academic integrity."
              ]),
              section("2", "How Data Is Used", [
                "All data is processed solely to deliver educational management, verify lecture attendance, publish materials, administer online quizzes, and generate official faculty reports.",
                "Portal data is never sold, rented, or shared with external commercial or advertising parties under any circumstances."
              ]),
              section("3", "Confidentiality of Student Records", [
                "Student IDs, attendance rates, warning statuses, and grades visible inside the portal are confidential academic records.",
                "Exported attendance or grade sheets must be handled responsibly and restricted exclusively to official college and departmental purposes."
              ]),
              section("4", "Security &amp; Local Offline Storage", [
                "All portal communications are fully encrypted end-to-end, with strict server-side verification protecting every course and account.",
                "The portal stores temporary offline session data locally on your browser so lectures can continue without internet; this data clears automatically once synchronized or upon signing out."
              ]),
              section("5", "Retention, Updates &amp; Support", [
                "Academic records are retained across the semester and archived according to the policies of the Faculty of Computers &amp; AI.",
                "To update account details, reset passwords, or request technical support, please contact the College Administration / Academic IT Support unit."
              ])
            ].join(""))
      : (isTerms
          ? [
              section("1", "نطاق الاستخدام والموافقة", [
                "تُعد هذه البوابة منظومة أكاديمية رسمية مخصصة حصرياً لأعضاء هيئة التدريس والهيئة المعاونة والإدارة الأكاديمية بكلية الحاسبات والذكاء الاصطناعي – جامعة مايو بالقاهرة.",
                "يُعد تسجيل الدخول أو استخدام أي من خدمات البوابة موافقةً كاملةً على هذه الشروط والضوابط التنظيمية المعتمدة بالكلية."
              ]),
              section("2", "أمان الحساب وعزل المقررات", [
                "حساب عضو هيئة التدريس شخصي ومقصور تماماً على المقررات والسكاشن المسندة إليه رسمياً من إدارة الكلية.",
                "يُحظر مشاركة بيانات الدخول مع أي طرف آخر أو محاولة الوصول إلى بيانات مقررات غير مسندة للحساب.",
                "عند استخدام أجهزة الكمبيوتر المشتركة داخل المدرجات أو المعامل، يلتزم عضو هيئة التدريس بتسجيل الخروج فور انتهاء المحاضرة."
              ]),
              section("3", "نزاهة الحضور والإنذارات ورصد الدرجات", [
                "تُوثّق جميع جلسات الحضور (أونلاين أو أوفلاين) والتعديلات اليدوية والإنذارات الأكاديمية وتعديلات شيت الدرجات بالتوقيت الرسمي داخل المنظومة.",
                "يتولى عضو هيئة التدريس مراجعة جلسات الأوفلاين المعلّقة قبل اعتماد الغياب النهائي، ومراجعة درجات الاختبارات الإلكترونية قبل نشرها للطلاب."
              ]),
              section("4", "المحتوى العلمي والملكية الفكرية", [
                "تظل جميع المحاضرات والشيتات والاختبارات والملاحظات المرفوعة ملكية فكرية لأعضاء هيئة التدريس وجامعة مايو بالقاهرة.",
                "يُشترط أن يقتصر المحتوى المرفوع على الأغراض التعليمية والأكاديمية للمقرر وبما يتوافق مع الأعراف الجامعية."
              ]),
              section("5", "وضع الأوفلاين واستمرارية الخدمة", [
                "تم توفير وضع الحضور بدون إنترنت لضمان سير المحاضرة بسلاسة في القاعات ضعيفة التغطية، ويُنصح بإعادة اتصال الجهاز بالإنترنت عقب المحاضرة لإتمام المزامنة التلقائية.",
                "تحتفظ إدارة الكلية بحق إجراء التحديثات التقنية أو تعديل هذه الشروط مستقبلاً بما يخدم تطوير العملية التعليمية."
              ])
            ].join("")
          : [
              section("1", "البيانات التي تتعامل معها البوابة", [
                "<b>بيانات عضو هيئة التدريس:</b> الاسم، البريد الجامعي، الصفة الأكاديمية، القسم، والمقررات والسكاشن المسندة.",
                "<b>سجلات المقررات والطلاب:</b> قوائم الطلاب المقيدين، كشوف الحضور والغياب، الإنذارات الأكاديمية، الملفات المرفوعة، ودرجات الاختبارات وأعمال السنة.",
                "<b>سجلات الأمان والتدقيق:</b> توقيت تسجيل الدخول والعمليات الأساسية لحماية سلامة البيانات الأكاديمية ومنع أي استخدام غير مصرح به."
              ]),
              section("2", "أغراض استخدام البيانات", [
                "تُستخدم جميع البيانات حصرياً لإدارة العملية التعليمية وتنظيم الحضور ونشر المحتوى العلمي وإجراء الاختبارات وإصدار التقارير الأكاديمية الرسمية.",
                "لا يتم بيع أو مشاركة أو استغلال أي بيانات لأغراض تجارية أو إعلانية مع أي جهة خارجية نهائياً."
              ]),
              section("3", "سرية سجلات الطلاب", [
                "تُعد الأرقام الجامعية وكشوف الحضور وحالات الإنذار ودرجات الطلاب المتاحة داخل البوابة بيانات أكاديمية سرية.",
                "يلتزم المستخدم بالحفاظ على سرية الملفات والتقارير المُصدّرة وقصر تداولها على النطاق الجامعي الرسمي فقط."
              ]),
              section("4", "حماية البيانات والتخزين الأوفلاين", [
                "تُؤمّن جميع اتصالات البوابة بتشفير كامل وآليات تحقق صارمة تحمي كل مقرر وحساب من أي وصول غير مصرح به.",
                "تستخدم البوابة ذاكرة المتصفح المؤقتة لحفظ جلسات الأوفلاين لحين عودة الاتصال بالإنترنت، وتُمسح البيانات المؤقتة تلقائياً بعد المزامنة أو تسجيل الخروج."
              ]),
              section("5", "الاحتفاظ بالبيانات والدعم الفني", [
                "تُحفظ السجلات الأكاديمية طوال الفصل الدراسي وتُؤرشف وفق القواعد التنظيمية لكلية الحاسبات والذكاء الاصطناعي.",
                "لتحديث بيانات الحساب أو إعادة تعيين كلمة المرور أو طلب الدعم الفني، يرجى التواصل مع إدارة الكلية أو وحدة الدعم التقني للمنظومة."
              ])
            ].join(""));

    const ov = document.createElement("div");
    ov.id = "muc-legal-modal";
    ov.style.cssText = "position:fixed;inset:0;z-index:99998;background:rgba(10,12,16,0.74);display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(6px);";
    ov.innerHTML = `
      <div style="background:${bg};color:${fg};border:1px solid ${brd};border-radius:20px;max-width:650px;width:100%;max-height:88vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 28px 70px rgba(0,0,0,0.45);direction:${dir};">
        <div style="padding:18px 22px 14px;border-bottom:1px solid ${brd};flex-shrink:0;">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;">
            <div>
              <h3 style="margin:0;font-size:17px;font-weight:900;color:${fg};">${title}</h3>
              <div style="font-size:11.5px;color:${sub};margin-top:4px;font-weight:600;">${metaLine}</div>
            </div>
            <button type="button" id="muc-leg-x" style="border:none;background:${surface2};color:${fg};width:32px;height:32px;border-radius:9px;font-size:18px;cursor:pointer;flex-shrink:0;font-weight:800;">×</button>
          </div>
          <div style="display:flex;gap:8px;margin-top:12px;">
            <button type="button" id="muc-leg-sw-terms" style="padding:6px 13px;border-radius:8px;border:1px solid ${isTerms ? accent : brd};background:${isTerms ? accent : surface2};color:${isTerms ? "#fff" : fg};font-size:12px;font-weight:800;cursor:pointer;font-family:inherit;">${en ? "Terms & Conditions" : "الشروط والأحكام"}</button>
            <button type="button" id="muc-leg-sw-priv" style="padding:6px 13px;border-radius:8px;border:1px solid ${!isTerms ? accent : brd};background:${!isTerms ? accent : surface2};color:${!isTerms ? "#fff" : fg};font-size:12px;font-weight:800;cursor:pointer;font-family:inherit;">${en ? "Privacy Policy" : "سياسة الخصوصية"}</button>
          </div>
        </div>
        <div style="padding:16px 22px;overflow-y:auto;flex:1 1 auto;">${body}</div>
        <div style="padding:13px 22px;border-top:1px solid ${brd};display:flex;align-items:center;justify-content:space-between;gap:10px;flex-shrink:0;background:${surface2};">
          <span style="font-size:11.5px;color:${sub};font-weight:600;">${en ? "May University in Cairo · CSAI" : "جامعة مايو بالقاهرة · كلية الحاسبات"}</span>
          <button type="button" id="muc-leg-ok" style="background:#8b1a2b;color:#fff;border:none;padding:9px 22px;border-radius:10px;font-weight:800;cursor:pointer;font-family:inherit;">${en ? "I Understand" : "تم الفهم والموافقة"}</button>
        </div>
      </div>`;
    document.body.appendChild(ov);
    ov.querySelector("#muc-leg-x").onclick = () => ov.remove();
    ov.querySelector("#muc-leg-ok").onclick = () => ov.remove();
    ov.querySelector("#muc-leg-sw-terms").onclick = () => { if (!isTerms) openFacultyLegalModal("terms"); };
    ov.querySelector("#muc-leg-sw-priv").onclick = () => { if (isTerms) openFacultyLegalModal("privacy"); };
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
