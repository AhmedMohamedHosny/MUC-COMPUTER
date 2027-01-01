// MUC CSAI Doctor Portal — Flagship Workspace Shell, Geometric Course Cards & Profile Screen (v16.3)
(function () {
  if (document.getElementById("admin-app-view")) return;

  let wsMode = "home"; // home | schedule | settings | profile | course
  let activeCourseId = "";
  let activeCourseTab = "course-content"; // course-content | sheet | grades | course-mgmt

  const isAr = () => {
    const hl = (document.documentElement.lang || "").toLowerCase();
    if (hl.startsWith("ar")) return true;
    if (hl.startsWith("en")) return false;
    return (localStorage.getItem("muc_lang") || "ar").toLowerCase().startsWith("ar");
  };
  const L = (ar, en) => (isAr() ? ar : en);
  const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  // Clean Default User Profile Silhouette SVG (replaces initials everywhere!)
  const DEFAULT_AVATAR_SVG = (size = 22) => `
    <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="8.2" r="4.1" fill="currentColor" opacity="0.95"/>
      <path d="M4.5 20.2C4.5 16.4 7.8 13.8 12 13.8C16.2 13.8 19.5 16.4 19.5 20.2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="currentColor" fill-opacity="0.22"/>
    </svg>`;

  // 6 Distinct Clean Geometric SVG Artworks for Course Cards & Hero Banners
  const COURSE_GEO_SVGS = [
    // 0: Concentric Orbital Rings & Nodes
    `<svg class="mdw-geo-svg" viewBox="0 0 320 140" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
      <circle cx="275" cy="24" r="88" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="1.5"/>
      <circle cx="275" cy="24" r="58" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="1.5" stroke-dasharray="5 5"/>
      <circle cx="275" cy="24" r="28" fill="rgba(255,255,255,0.09)"/>
      <circle cx="217" cy="24" r="4" fill="rgba(243,210,133,0.75)"/>
      <circle cx="242" cy="96" r="3.5" fill="rgba(255,255,255,0.55)"/>
      <path d="M180 140 Q 240 85 320 112" fill="none" stroke="rgba(243,210,133,0.22)" stroke-width="1.5"/>
    </svg>`,
    // 1: Isometric Hexagonal Tech Grid
    `<svg class="mdw-geo-svg" viewBox="0 0 320 140" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
      <g fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="1.4">
        <polygon points="260,12 292,30 292,66 260,84 228,66 228,30"/>
        <polygon points="292,66 324,84 324,120 292,138 260,120 260,84"/>
        <polygon points="228,66 260,84 260,120 228,138 196,120 196,84" fill="rgba(255,255,255,0.05)"/>
        <polygon points="196,12 228,30 228,66 196,84 164,66 164,30" opacity="0.65"/>
      </g>
      <circle cx="260" cy="84" r="4" fill="rgba(243,210,133,0.8)"/>
      <circle cx="228" cy="30" r="3" fill="rgba(255,255,255,0.6)"/>
    </svg>`,
    // 2: Faceted Geometric Diamonds & Prism Lines
    `<svg class="mdw-geo-svg" viewBox="0 0 320 140" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
      <polygon points="265,6 318,59 265,112 212,59" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.18)" stroke-width="1.5"/>
      <polygon points="265,26 298,59 265,92 232,59" fill="none" stroke="rgba(243,210,133,0.34)" stroke-width="1.4"/>
      <polygon points="205,72 238,105 205,138 172,105" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.13)" stroke-width="1.2"/>
      <line x1="150" y1="140" x2="290" y2="0" stroke="rgba(255,255,255,0.12)" stroke-width="1.2"/>
    </svg>`,
    // 3: Architectural Layered Rounded Squares
    `<svg class="mdw-geo-svg" viewBox="0 0 320 140" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
      <rect x="220" y="14" width="76" height="76" rx="18" transform="rotate(14 258 52)" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.18)" stroke-width="1.5"/>
      <rect x="242" y="34" width="66" height="66" rx="16" transform="rotate(-10 275 67)" fill="none" stroke="rgba(243,210,133,0.32)" stroke-width="1.4"/>
      <rect x="176" y="70" width="46" height="46" rx="12" transform="rotate(22 199 93)" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.13)" stroke-width="1.2"/>
    </svg>`,
    // 4: Minimalist Geometric Waves & Arcs
    `<svg class="mdw-geo-svg" viewBox="0 0 320 140" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
      <path d="M150 140 C 190 90, 230 120, 270 65 C 292 34, 308 26, 325 22" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="1.6"/>
      <path d="M175 140 C 215 95, 248 122, 286 76 C 304 52, 314 46, 325 44" fill="none" stroke="rgba(243,210,133,0.28)" stroke-width="1.5"/>
      <path d="M205 140 C 238 106, 268 124, 302 88" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1.4"/>
      <circle cx="270" cy="65" r="4.5" fill="rgba(243,210,133,0.8)"/>
      <circle cx="218" cy="108" r="3" fill="rgba(255,255,255,0.55)"/>
    </svg>`,
    // 5: Precision Triangle Constellation
    `<svg class="mdw-geo-svg" viewBox="0 0 320 140" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
      <polygon points="274,14 316,94 232,94" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.18)" stroke-width="1.5"/>
      <polygon points="234,54 268,122 200,122" fill="none" stroke="rgba(243,210,133,0.3)" stroke-width="1.4"/>
      <line x1="178" y1="30" x2="274" y2="14" stroke="rgba(255,255,255,0.12)" stroke-width="1.2"/>
      <circle cx="274" cy="14" r="3.5" fill="rgba(243,210,133,0.85)"/>
      <circle cx="232" cy="94" r="3" fill="rgba(255,255,255,0.6)"/>
      <circle cx="178" cy="30" r="2.8" fill="rgba(255,255,255,0.45)"/>
    </svg>`
  ];

  function hashCourseIdx(seedStr) {
    let h = 0;
    const s = String(seedStr || "");
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h % COURSE_GEO_SVGS.length;
  }

  function getUniqueCourses() {
    const raw = (window.AppState && Array.isArray(window.AppState.courses)) ? window.AppState.courses : [];
    const map = new Map();
    for (const c of raw) {
      if (!c || !c.id) continue;
      if (!map.has(String(c.id))) map.set(String(c.id), c);
    }
    return [...map.values()];
  }

  function getCourseStudentsCount(course) {
    const studs = (window.AppState && Array.isArray(window.AppState.students)) ? window.AppState.students : [];
    const cid = String(course.id);
    return studs.filter((s) => Array.isArray(s.enrolledCourses) && s.enrolledCourses.map(String).includes(cid)).length;
  }

  function getDoctorProfile() {
    const me = (window.AppState && window.AppState.currentDoctor) || {};
    const name = String(me.name || document.getElementById("sidebar-doctor-name")?.textContent || L("عضو هيئة التدريس", "Faculty Member")).trim();
    const email = String(me.email || "").trim();
    const isTA = me.role === "ta";
    const roleLbl = isTA ? L("معيد / مدرس مساعد", "Teaching Assistant") : L("عضو هيئة تدريس", "Faculty Member");
    const dept = String(me.department || document.getElementById("sidebar-doctor-dept")?.textContent || L("كلية الحاسبات والذكاء الاصطناعي", "Computers & AI")).trim();
    return { name, email, isTA, roleLbl, dept };
  }

  function setWsActiveClasses(active, inCourse = false) {
    document.documentElement.classList.toggle("muc-ws-active", active);
    document.body.classList.toggle("muc-ws-active", active);
    document.documentElement.classList.toggle("muc-in-course-ws", active && inCourse);
    document.body.classList.toggle("muc-in-course-ws", active && inCourse);
  }

  function ensureShellDOM() {
    const mainWrap = document.querySelector(".main-wrapper");
    const pageContent = document.querySelector(".page-content");
    if (!mainWrap || !pageContent) return false;

    const authScreen = document.getElementById("auth-screen");
    if (authScreen && !authScreen.classList.contains("d-none") && getComputedStyle(authScreen).display !== "none") {
      setWsActiveClasses(false, false);
      document.getElementById("muc-doc-topbar")?.remove();
      document.getElementById("muc-doc-bottomnav")?.remove();
      return false;
    }

    setWsActiveClasses(true, wsMode === "course");

    if (!document.getElementById("muc-doc-topbar")) {
      const topbar = document.createElement("header");
      topbar.id = "muc-doc-topbar";
      document.body.appendChild(topbar);
    }
    if (!document.getElementById("muc-doc-bottomnav")) {
      const bnav = document.createElement("nav");
      bnav.id = "muc-doc-bottomnav";
      document.body.appendChild(bnav);
    }
    if (!document.getElementById("muc-course-ws-header")) {
      const wsHead = document.createElement("div");
      wsHead.id = "muc-course-ws-header";
      pageContent.insertBefore(wsHead, pageContent.firstChild);
    }
    if (!document.getElementById("muc-doc-profile")) {
      const prof = document.createElement("section");
      prof.id = "muc-doc-profile";
      pageContent.insertBefore(prof, pageContent.firstChild);
    }
    if (!document.getElementById("muc-doc-home")) {
      const home = document.createElement("section");
      home.id = "muc-doc-home";
      pageContent.insertBefore(home, pageContent.firstChild);
    }
    return true;
  }

  function renderNavBars() {
    const topbar = document.getElementById("muc-doc-topbar");
    const bnav = document.getElementById("muc-doc-bottomnav");
    if (!topbar || !bnav) return;

    const isDark = document.body.classList.contains("theme-dark") || localStorage.getItem("muc_theme") === "dark";
    const doc = getDoctorProfile();
    const topNavItems = [
      { key: "home", icon: "fa-house", label: L("الرئيسية", "Home") },
      { key: "schedule", icon: "fa-calendar-days", label: L("الجدول الأسبوعي", "Schedule") },
      { key: "settings", icon: "fa-gear", label: L("الإعدادات", "Settings") }
    ];
    const mobileNavItems = [
      ...topNavItems,
      { key: "profile", icon: "fa-user", label: L("حسابي", "Profile") }
    ];
    const activeKey = wsMode === "course" ? "home" : wsMode;

    topbar.dir = isAr() ? "rtl" : "ltr";
    topbar.innerHTML = `
      <div class="mdw-brand" id="mdw-go-home">
        <img src="./assets/images/logo.jpg" alt="MUC" />
        <div class="mdw-brand-txt">
          <strong>${L("بوابة عضو هيئة التدريس", "Faculty Portal")}</strong>
          <span>${L("كلية الحاسبات والذكاء الاصطناعي · MUC", "Computers & AI · MUC")}</span>
        </div>
      </div>

      <nav class="mdw-nav-links">
        ${topNavItems.map((n) => `
          <button type="button" class="mdw-nav-btn ${activeKey === n.key ? "active" : ""}" data-mdw-nav="${n.key}">
            <i class="fa-solid ${n.icon}"></i>
            <span>${n.label}</span>
          </button>`).join("")}
      </nav>

      <div class="mdw-actions">
        <button id="mdw-lang-btn" type="button" class="mdw-pill-btn" title="${L("تبديل اللغة", "Switch Language")}">
          <i class="fa-solid fa-globe"></i>
          <span>${isAr() ? "EN" : "عربي"}</span>
        </button>
        <button id="mdw-theme-btn" type="button" class="mdw-pill-btn" title="${L("تبديل المظهر", "Toggle Theme")}">
          <i class="fa-solid ${isDark ? "fa-sun" : "fa-moon"}"></i>
        </button>
        <button id="mdw-avatar-btn" type="button" class="mdw-avatar-circle-btn ${wsMode === "profile" ? "active" : ""}" title="${esc(doc.name)}" aria-label="${L("حساب الدكتور", "Doctor Profile")}">
          ${DEFAULT_AVATAR_SVG(21)}
        </button>
      </div>
    `;

    bnav.dir = isAr() ? "rtl" : "ltr";
    bnav.innerHTML = mobileNavItems.map((n) => `
      <button type="button" class="mdw-bnav-btn ${activeKey === n.key ? "active" : ""}" data-mdw-nav="${n.key}">
        <i class="fa-solid ${n.icon}"></i>
        <span>${n.label}</span>
      </button>`).join("");

    topbar.querySelector("#mdw-go-home").onclick = () => switchWorkspaceMode("home");
    topbar.querySelectorAll("[data-mdw-nav]").forEach((b) => (b.onclick = () => switchWorkspaceMode(b.dataset.mdwNav)));
    bnav.querySelectorAll("[data-mdw-nav]").forEach((b) => (b.onclick = () => switchWorkspaceMode(b.dataset.mdwNav)));

    topbar.querySelector("#mdw-lang-btn").onclick = () => {
      const next = isAr() ? "en" : "ar";
      localStorage.setItem("muc_lang", next);
      const sel = document.getElementById("setting-language-select");
      if (sel) sel.value = next;
      document.documentElement.lang = next;
      document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
      location.reload();
    };
    topbar.querySelector("#mdw-theme-btn").onclick = () => {
      document.getElementById("theme-toggle-btn")?.click();
      setWsActiveClasses(true, wsMode === "course");
      setTimeout(() => {
        setWsActiveClasses(true, wsMode === "course");
        renderNavBars();
      }, 30);
    };
    topbar.querySelector("#mdw-avatar-btn").onclick = () => switchWorkspaceMode("profile");
  }

  function renderHomeScreen() {
    const home = document.getElementById("muc-doc-home");
    if (!home) return;
    home.dir = isAr() ? "rtl" : "ltr";

    const doc = getDoctorProfile();
    const courses = getUniqueCourses();
    const todayStr = new Date().toLocaleDateString(isAr() ? "ar-EG" : "en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

    home.innerHTML = `
      <div class="mdw-welcome">
        <div class="mdw-welcome-left">
          <button type="button" id="mdw-welcome-avatar-go" class="mdw-welcome-avatar-clean" title="${L("عرض ملف الدكتور", "View Doctor Profile")}">
            ${DEFAULT_AVATAR_SVG(26)}
          </button>
          <div>
            <h1>${L("مرحباً،", "Welcome,")} <bdi>${esc(doc.name)}</bdi></h1>
            <p>${esc(todayStr)} · ${L("كلية الحاسبات والذكاء الاصطناعي — جامعة مايو بالقاهرة", "Faculty of Computers & AI — May University in Cairo")}</p>
          </div>
        </div>
        <button id="mdw-open-sched-quick" type="button" class="lms-btn primary">
          <i class="fa-solid fa-calendar-day"></i>
          <span>${L("الجدول الأسبوعي", "Weekly Schedule")}</span>
        </button>
      </div>

      <div class="mdw-courses-full">
        <div class="mdw-sec-head" style="padding:0 4px;">
          <h2><i class="fa-solid fa-book-open"></i> ${L(`مقرراتي الدراسية (${courses.length})`, `My Assigned Courses (${courses.length})`)}</h2>
        </div>
        ${courses.length === 0 ? `
          <div class="mdw-empty-card">
            <i class="fa-solid fa-spinner fa-spin" style="color:#b91c2c;margin-inline-end:8px;"></i>
            ${L("جاري تحميل مقرراتك الدراسية...", "Loading your assigned courses...")}
          </div>` : `
          <div class="mdw-courses-grid">
            ${courses.map((c, idx) => {
              const stuCnt = getCourseStudentsCount(c);
              const dayTxt = c.day || c.scheduleDay || L("جدول المقرر", "Course Schedule");
              const type = doc.isTA ? "section" : "lecture";
              const nextNum = typeof window.nextLectureNumber === "function" ? window.nextLectureNumber(c, type) : 1;
              const patIdx = (hashCourseIdx(c.courseCode || c.id) + idx) % COURSE_GEO_SVGS.length;
              return `
                <article class="mdw-course-card" data-open-course="${esc(c.id)}">
                  <div class="mdw-course-cover c${patIdx}">
                    ${COURSE_GEO_SVGS[patIdx]}
                    <div class="mdw-cover-content">
                      <div class="mdw-cover-top-row">
                        <span class="mdw-code-pill">${esc(c.courseCode || c.id)}</span>
                        <span class="mdw-next-pill">${doc.isTA ? L(`سكشن #${nextNum}`, `Sec #${nextNum}`) : L(`محاضرة #${nextNum}`, `Lec #${nextNum}`)}</span>
                      </div>
                      <h3 class="mdw-course-name"><bdi>${esc(c.courseName || c.name || c.id)}</bdi></h3>
                    </div>
                  </div>
                  <div class="mdw-course-body">
                    <div class="mdw-chip-meta-row">
                      <span class="mdw-info-chip"><i class="fa-solid fa-location-dot mdw-ic"></i>${esc(c.room || L("قاعة المقرر", "Lecture Hall"))}</span>
                      <span class="mdw-info-chip"><i class="fa-solid fa-user-group mdw-ic"></i>${stuCnt} ${L("طالب", "students")}</span>
                      <span class="mdw-info-chip"><i class="fa-regular fa-calendar mdw-ic"></i>${esc(dayTxt)}</span>
                    </div>
                    <div class="mdw-course-foot">
                      <span>${L("دخول مساحة المقرر", "Open Course Workspace")}</span>
                      <span class="mdw-foot-arrow"><i class="fa-solid ${isAr() ? "fa-arrow-left" : "fa-arrow-right"}"></i></span>
                    </div>
                  </div>
                </article>`;
            }).join("")}
          </div>`}
      </div>
    `;

    home.querySelector("#mdw-open-sched-quick").onclick = () => switchWorkspaceMode("schedule");
    home.querySelector("#mdw-welcome-avatar-go").onclick = () => switchWorkspaceMode("profile");
    home.querySelectorAll("[data-open-course]").forEach((card) => {
      card.onclick = () => openCourseWorkspace(card.dataset.openCourse, "course-content");
    });
  }

  function renderProfileScreen() {
    const prof = document.getElementById("muc-doc-profile");
    if (!prof) return;
    prof.dir = isAr() ? "rtl" : "ltr";

    const doc = getDoctorProfile();
    const courses = getUniqueCourses();
    const totalStudents = courses.reduce((sum, c) => sum + getCourseStudentsCount(c), 0);

    prof.innerHTML = `
      <div class="mdw-prof-wrap">
        <div class="mdw-prof-hero">
          ${COURSE_GEO_SVGS[0]}
          <div class="mdw-prof-hero-inner">
            <button type="button" id="mdw-prof-back" class="mdw-ws-back">
              <i class="fa-solid ${isAr() ? "fa-arrow-right" : "fa-arrow-left"}"></i>
              <span>${L("العودة للرئيسية", "Back to Home")}</span>
            </button>
            <div class="mdw-prof-identity">
              <div class="mdw-prof-avatar-lg">${DEFAULT_AVATAR_SVG(46)}</div>
              <div>
                <span class="mdw-prof-role-pill">${esc(doc.roleLbl)}</span>
                <h1 class="mdw-prof-name"><bdi>${esc(doc.name)}</bdi></h1>
                ${doc.email ? `<div class="mdw-prof-email" dir="ltr">${esc(doc.email)}</div>` : ""}
              </div>
            </div>
          </div>
        </div>

        <div class="mdw-prof-grid">
          <div class="mdw-prof-card">
            <h3><i class="fa-solid fa-id-card mdw-ic"></i> ${L("بيانات عضو هيئة التدريس", "Faculty Account Details")}</h3>
            <div class="mdw-prof-rows">
              <div class="mdw-prof-row">
                <span>${L("الاسم الكامل", "Full Name")}</span>
                <strong><bdi>${esc(doc.name)}</bdi></strong>
              </div>
              <div class="mdw-prof-row">
                <span>${L("الصفة الأكاديمية", "Academic Role")}</span>
                <strong>${esc(doc.roleLbl)}</strong>
              </div>
              <div class="mdw-prof-row">
                <span>${L("البريد الجامعي", "University Email")}</span>
                <strong dir="ltr">${esc(doc.email || "—")}</strong>
              </div>
              <div class="mdw-prof-row">
                <span>${L("الكلية / القسم", "Faculty / Department")}</span>
                <strong>${esc(doc.dept)}</strong>
              </div>
              <div class="mdw-prof-row">
                <span>${L("المقررات المسندة", "Assigned Courses")}</span>
                <strong>${courses.length} ${L("مقرر", "course(s)")} · ${totalStudents} ${L("طالب", "student(s)")}</strong>
              </div>
            </div>
            <div class="mdw-prof-actions">
              <button type="button" id="mdw-prof-settings" class="lms-btn primary" style="flex:1;">
                <i class="fa-solid fa-gear"></i> ${L("إعدادات الحساب وكلمة المرور", "Account Settings & Password")}
              </button>
              <button type="button" id="mdw-prof-logout" class="lms-btn danger-soft" style="flex:1;">
                <i class="fa-solid fa-right-from-bracket"></i> ${L("تسجيل الخروج", "Sign Out")}
              </button>
            </div>
          </div>

          <div class="mdw-prof-card">
            <h3><i class="fa-solid fa-book-open mdw-ic"></i> ${L(`المقررات المسندة (${courses.length})`, `Assigned Courses (${courses.length})`)}</h3>
            <div class="mdw-prof-courses-list">
              ${courses.length === 0 ? `<p style="color:var(--text-muted);font-size:13px;">${L("لا توجد مقررات مسندة حالياً.", "No assigned courses yet.")}</p>` :
                courses.map((c) => `
                  <button type="button" class="mdw-prof-course-row" data-prof-cid="${esc(c.id)}">
                    <div>
                      <span class="mdw-prof-ccode">${esc(c.courseCode || c.id)}</span>
                      <strong><bdi>${esc(c.courseName || c.name || c.id)}</bdi></strong>
                      <small>${esc(c.room || "")} · ${getCourseStudentsCount(c)} ${L("طالب", "students")}</small>
                    </div>
                    <i class="fa-solid ${isAr() ? "fa-chevron-left" : "fa-chevron-right"}"></i>
                  </button>`).join("")}
            </div>
          </div>
        </div>
      </div>
    `;

    prof.querySelector("#mdw-prof-back").onclick = () => switchWorkspaceMode("home");
    prof.querySelector("#mdw-prof-settings").onclick = () => switchWorkspaceMode("settings");
    prof.querySelector("#mdw-prof-logout").onclick = () => document.getElementById("btn-logout")?.click();
    prof.querySelectorAll("[data-prof-cid]").forEach((b) => {
      b.onclick = () => openCourseWorkspace(b.dataset.profCid, "course-content");
    });
  }

  function renderCourseWorkspaceHeader() {
    const head = document.getElementById("muc-course-ws-header");
    if (!head) return;
    const courses = getUniqueCourses();
    const course = courses.find((c) => String(c.id) === String(activeCourseId)) || courses[0];
    if (!course) { head.classList.remove("active"); return; }

    activeCourseId = String(course.id);
    const me = (window.AppState && window.AppState.currentDoctor) || {};
    const type = me.role === "ta" ? "section" : "lecture";
    const stuCnt = getCourseStudentsCount(course);
    const nextNum = typeof window.nextLectureNumber === "function" ? window.nextLectureNumber(course, type) : 1;
    const typeLblAr = type === "lab" ? "معمل" : (type === "section" ? "سكشن" : "محاضرة");
    const typeLblEn = type === "lab" ? "Lab" : (type === "section" ? "Section" : "Lecture");
    const patIdx = hashCourseIdx(course.courseCode || course.id);

    const tabs = [
      { key: "course-content", icon: "fa-folder-open", label: L("المحتوى والاختبارات", "Content & Quizzes") },
      { key: "sheet", icon: "fa-table", label: L("كشف الحضور", "Attendance Sheet") },
      { key: "grades", icon: "fa-award", label: L("شيت الدرجات", "Gradebook") },
      { key: "course-mgmt", icon: "fa-sliders", label: L("إدارة المقرر والسكاشن", "Course & Sections") }
    ];

    head.dir = isAr() ? "rtl" : "ltr";
    head.classList.add("active");
    head.innerHTML = `
      <div class="mdw-ws-hero">
        ${COURSE_GEO_SVGS[patIdx]}
        <div class="mdw-ws-hero-inner">
          <div class="mdw-ws-hero-top">
            <button id="mdw-ws-back" type="button" class="mdw-ws-back">
              <i class="fa-solid ${isAr() ? "fa-arrow-right" : "fa-arrow-left"}"></i>
              <span>${L("العودة لمقرراتي", "All Courses")}</span>
            </button>
            <div class="mdw-ws-cta-group">
              <button type="button" class="mdw-ws-cta qr btn-start-direct-qr"
                data-course-id="${esc(course.id)}"
                data-type="${esc(type)}"
                data-room="${esc(course.room || "")}"
                data-group="">
                <i class="fa-solid fa-qrcode"></i>
                <span>${L(`ابدأ ${typeLblAr} #${nextNum} (QR)`, `Start ${typeLblEn} #${nextNum} (QR)`)}</span>
              </button>
              <button type="button" class="mdw-ws-cta off btn-start-offline"
                data-course-id="${esc(course.id)}"
                data-type="${esc(type)}"
                data-room="${esc(course.room || "")}"
                data-group="">
                <i class="fa-solid fa-wifi"></i>
                <span>${L(`بدون نت #${nextNum}`, `Offline #${nextNum}`)}</span>
              </button>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <span class="mdw-code-pill" style="margin:0;">${esc(course.courseCode || course.id)}</span>
            <h2 style="margin:0;font-size:20px;font-weight:900;color:#fff;"><bdi>${esc(course.courseName || course.name || course.id)}</bdi></h2>
          </div>
          <div style="font-size:12.5px;color:rgba(255,238,240,0.88);margin-top:6px;font-weight:600;">
            <i class="fa-solid fa-location-dot"></i> ${esc(course.room || L("قاعة المقرر", "Main Hall"))} ·
            <i class="fa-solid fa-user-group"></i> ${stuCnt} ${L("طالب مقيد", "enrolled students")}
          </div>
        </div>
      </div>

      <div class="mdw-ws-tabs">
        ${tabs.map((tb) => `
          <button type="button" class="mdw-ws-tab ${activeCourseTab === tb.key ? "active" : ""}" data-ws-tab="${tb.key}">
            <i class="fa-solid ${tb.icon}"></i>
            <span>${tb.label}</span>
          </button>`).join("")}
      </div>
    `;

    head.querySelector("#mdw-ws-back").onclick = () => switchWorkspaceMode("home");
    head.querySelectorAll("[data-ws-tab]").forEach((b) => {
      b.onclick = () => openCourseWorkspace(activeCourseId, b.dataset.wsTab);
    });
  }

  function syncCourseDropdownForTab(tabKey, cid) {
    const selId =
      tabKey === "course-content" ? "lms-course-select" :
      tabKey === "sheet" ? "sheet-course-select" :
      tabKey === "grades" ? "grades-course-select" :
      tabKey === "course-mgmt" ? "mgmt-course-select" : "";
    if (!selId || !cid) return;

    const trySelect = (attempt = 0) => {
      const sel = document.getElementById(selId);
      if (sel && Array.from(sel.options).some((o) => String(o.value) === String(cid))) {
        if (String(sel.value) !== String(cid)) {
          sel.value = String(cid);
          sel.dispatchEvent(new Event("change", { bubbles: true }));
        }
      } else if (attempt < 10) {
        setTimeout(() => trySelect(attempt + 1), 160);
      }
    };
    trySelect(0);
  }

  function hideAllLegacyViews() {
    document.querySelectorAll(".content-view").forEach((v) => v.classList.remove("active"));
  }

  function openCourseWorkspace(courseId, tabKey = "course-content") {
    if (!ensureShellDOM()) return;
    wsMode = "course";
    activeCourseId = String(courseId);
    activeCourseTab = tabKey;
    setWsActiveClasses(true, true);

    document.getElementById("muc-doc-home")?.classList.remove("active");
    document.getElementById("muc-doc-profile")?.classList.remove("active");
    renderNavBars();
    renderCourseWorkspaceHeader();

    const navEl = document.querySelector(`.nav-item[data-view="${tabKey}"]`);
    if (navEl) navEl.click();
    else {
      hideAllLegacyViews();
      document.getElementById(`view-${tabKey}`)?.classList.add("active");
    }

    syncCourseDropdownForTab(tabKey, activeCourseId);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function switchWorkspaceMode(mode) {
    if (!ensureShellDOM()) return;
    wsMode = mode;
    setWsActiveClasses(true, false);

    const home = document.getElementById("muc-doc-home");
    const prof = document.getElementById("muc-doc-profile");
    const wsHead = document.getElementById("muc-course-ws-header");
    if (wsHead) wsHead.classList.remove("active");
    if (home) home.classList.remove("active");
    if (prof) prof.classList.remove("active");

    if (mode === "home") {
      hideAllLegacyViews();
      if (home) home.classList.add("active");
      renderHomeScreen();
    } else if (mode === "profile") {
      hideAllLegacyViews();
      if (prof) prof.classList.add("active");
      renderProfileScreen();
    } else if (mode === "schedule") {
      const dashNav = document.querySelector('.nav-item[data-view="dashboard"]');
      if (dashNav) dashNav.click();
      else {
        hideAllLegacyViews();
        document.getElementById("view-dashboard")?.classList.add("active");
      }
      const dayWrap = document.getElementById("topbar-day-filter-container");
      const dashCardHead = document.querySelector("#view-dashboard .section-card .card-header-flex");
      if (dayWrap && dashCardHead && !dashCardHead.contains(dayWrap)) {
        dashCardHead.appendChild(dayWrap);
      }
    } else if (mode === "settings") {
      const setNav = document.querySelector('.nav-item[data-view="settings"]');
      if (setNav) setNav.click();
      else {
        hideAllLegacyViews();
        document.getElementById("view-settings")?.classList.add("active");
      }
    }

    renderNavBars();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  let lastDataSig = "";
  function watchDoctorDataReady() {
    const ok = ensureShellDOM();
    if (!ok) return;
    const courses = getUniqueCourses();
    const stuLen = (window.AppState && Array.isArray(window.AppState.students)) ? window.AppState.students.length : 0;
    const sessLen = (window.AppState && Array.isArray(window.AppState.sessions)) ? window.AppState.sessions.length : 0;
    const docName = (window.AppState && window.AppState.currentDoctor && window.AppState.currentDoctor.name) || "";
    const sig = `${courses.length}_${stuLen}_${sessLen}_${docName}`;

    if (sig !== lastDataSig) {
      lastDataSig = sig;
      renderNavBars();
      if (wsMode === "home") {
        hideAllLegacyViews();
        document.getElementById("muc-doc-home")?.classList.add("active");
        renderHomeScreen();
      } else if (wsMode === "profile") {
        hideAllLegacyViews();
        document.getElementById("muc-doc-profile")?.classList.add("active");
        renderProfileScreen();
      } else if (wsMode === "course") {
        renderCourseWorkspaceHeader();
      }
    }
  }

  function boot() {
    setInterval(watchDoctorDataReady, 650);
    setTimeout(() => {
      if (ensureShellDOM()) switchWorkspaceMode("home");
    }, 180);
  }

  window.MUC_DOC_WORKSPACE = {
    openCourse: openCourseWorkspace,
    go: switchWorkspaceMode,
    refresh: () => { lastDataSig = ""; watchDoctorDataReady(); }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
