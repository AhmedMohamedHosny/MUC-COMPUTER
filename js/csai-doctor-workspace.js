// MUC CSAI Doctor Portal — Flagship Workspace Shell & Doctor Profile (v16.2)
(function () {
  if (location.pathname.includes("admin")) return;

  let wsMode = "home"; // home | schedule | settings | course
  let activeCourseId = "";
  let activeCourseTab = "course-content"; // course-content | sheet | grades | course-mgmt
  let profileMenuOpen = false;

  const isAr = () => {
    const hl = (document.documentElement.lang || "").toLowerCase();
    if (hl.startsWith("ar")) return true;
    if (hl.startsWith("en")) return false;
    return (localStorage.getItem("muc_lang") || "ar").toLowerCase().startsWith("ar");
  };
  const L = (ar, en) => (isAr() ? ar : en);
  const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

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
    const cleanForInit = name.replace(/^(د\.|أ\.د\.|م\.|Dr\.|Prof\.|Eng\.)\s*/i, "").trim();
    const parts = cleanForInit.split(/\s+/).filter(Boolean);
    const initials = parts.length >= 2 ? (parts[0][0] + parts[1][0]).toUpperCase() : (cleanForInit.slice(0, 2) || "DR").toUpperCase();
    return { name, email, isTA, roleLbl, dept, initials };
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
    if (!document.getElementById("muc-doc-home")) {
      const home = document.createElement("section");
      home.id = "muc-doc-home";
      pageContent.insertBefore(home, pageContent.firstChild);
    }
    return true;
  }

  function closeProfileMenu() {
    profileMenuOpen = false;
    document.getElementById("mdw-profile-pop")?.remove();
  }

  function toggleProfileMenu(anchorBtn) {
    if (profileMenuOpen) { closeProfileMenu(); return; }
    profileMenuOpen = true;
    const doc = getDoctorProfile();
    const coursesCnt = getUniqueCourses().length;

    const pop = document.createElement("div");
    pop.id = "mdw-profile-pop";
    pop.dir = isAr() ? "rtl" : "ltr";
    pop.innerHTML = `
      <div class="mdw-pop-head">
        <div class="mdw-pop-avatar">${esc(doc.initials)}</div>
        <div style="min-width:0;flex:1;">
          <div class="mdw-pop-name"><bdi>${esc(doc.name)}</bdi></div>
          <div class="mdw-pop-role">${esc(doc.roleLbl)}</div>
          ${doc.email ? `<div class="mdw-pop-email" dir="ltr">${esc(doc.email)}</div>` : ""}
        </div>
      </div>
      <div class="mdw-pop-meta">
        <span><i class="fa-solid fa-building-columns"></i> ${esc(doc.dept)}</span>
        <span><i class="fa-solid fa-book-open"></i> ${coursesCnt} ${L("مقرر مسند", "assigned course(s)")}</span>
      </div>
      <div class="mdw-pop-actions">
        <button type="button" id="mdw-pop-settings" class="mdw-pop-btn">
          <i class="fa-solid fa-gear"></i> <span>${L("إعدادات الحساب", "Account Settings")}</span>
        </button>
        <button type="button" id="mdw-pop-logout" class="mdw-pop-btn danger">
          <i class="fa-solid fa-right-from-bracket"></i> <span>${L("تسجيل الخروج", "Sign Out")}</span>
        </button>
      </div>
    `;
    document.body.appendChild(pop);

    pop.querySelector("#mdw-pop-settings").onclick = () => { closeProfileMenu(); switchWorkspaceMode("settings"); };
    pop.querySelector("#mdw-pop-logout").onclick = () => { closeProfileMenu(); document.getElementById("btn-logout")?.click(); };

    setTimeout(() => {
      const onOut = (ev) => {
        if (!pop.contains(ev.target) && !anchorBtn.contains(ev.target)) {
          closeProfileMenu();
          document.removeEventListener("click", onOut, true);
        }
      };
      document.addEventListener("click", onOut, true);
    }, 10);
  }

  function renderNavBars() {
    const topbar = document.getElementById("muc-doc-topbar");
    const bnav = document.getElementById("muc-doc-bottomnav");
    if (!topbar || !bnav) return;

    const isDark = document.body.classList.contains("theme-dark") || localStorage.getItem("muc_theme") === "dark";
    const doc = getDoctorProfile();
    const navItems = [
      { key: "home", icon: "fa-house", label: L("الرئيسية", "Home") },
      { key: "schedule", icon: "fa-calendar-days", label: L("الجدول الأسبوعي", "Schedule") },
      { key: "settings", icon: "fa-gear", label: L("الإعدادات", "Settings") }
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
        ${navItems.map((n) => `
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
        <button id="mdw-profile-btn" type="button" class="mdw-profile-pill" title="${esc(doc.name)}">
          <span class="mdw-avatar-dot">${esc(doc.initials)}</span>
          <span class="mdw-profile-meta">
            <strong class="mdw-profile-name"><bdi>${esc(doc.name)}</bdi></strong>
            <small class="mdw-profile-role">${esc(doc.roleLbl)}</small>
          </span>
          <i class="fa-solid fa-chevron-down" style="font-size:10px;opacity:0.75;"></i>
        </button>
      </div>
    `;

    bnav.dir = isAr() ? "rtl" : "ltr";
    bnav.innerHTML = navItems.map((n) => `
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
      // Immediately re-assert workspace classes so legacy sidebar can NEVER flash back!
      setWsActiveClasses(true, wsMode === "course");
      setTimeout(() => {
        setWsActiveClasses(true, wsMode === "course");
        renderNavBars();
      }, 30);
    };
    const profBtn = topbar.querySelector("#mdw-profile-btn");
    profBtn.onclick = (e) => {
      e.stopPropagation();
      toggleProfileMenu(profBtn);
    };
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
          <div class="mdw-welcome-avatar">${esc(doc.initials)}</div>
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

      <div class="mdw-home-layout">
        <div class="mdw-courses-col">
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
                return `
                  <article class="mdw-course-card" data-open-course="${esc(c.id)}">
                    <div class="mdw-course-cover c${idx % 4}">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
                        <span class="mdw-code-pill" style="margin:0;">${esc(c.courseCode || c.id)}</span>
                        <span class="mdw-next-pill">${doc.isTA ? L(`سكشن #${nextNum}`, `Sec #${nextNum}`) : L(`محاضرة #${nextNum}`, `Lec #${nextNum}`)}</span>
                      </div>
                      <h3 class="mdw-course-name"><bdi>${esc(c.courseName || c.name || c.id)}</bdi></h3>
                    </div>
                    <div class="mdw-course-body">
                      <div class="mdw-meta-row">
                        <span><i class="fa-solid fa-location-dot mdw-ic"></i> ${esc(c.room || L("قاعة المقرر", "Lecture Hall"))}</span>
                        <span><i class="fa-solid fa-user-group mdw-ic"></i> ${stuCnt} ${L("طالب", "students")}</span>
                      </div>
                      <div class="mdw-meta-row">
                        <span><i class="fa-regular fa-calendar mdw-ic"></i> ${esc(dayTxt)}</span>
                        <span>${esc(doc.roleLbl)}</span>
                      </div>
                      <div class="mdw-course-foot">
                        <span>${L("دخول مساحة المقرر", "Open Course Workspace")}</span>
                        <i class="fa-solid ${isAr() ? "fa-arrow-left" : "fa-arrow-right"}"></i>
                      </div>
                    </div>
                  </article>`;
              }).join("")}
            </div>`}
        </div>

        <aside class="mdw-doc-side-card">
          <div class="mdw-side-head">
            <div class="mdw-side-avatar">${esc(doc.initials)}</div>
            <div class="mdw-side-name"><bdi>${esc(doc.name)}</bdi></div>
            <div class="mdw-side-role">${esc(doc.roleLbl)}</div>
            ${doc.email ? `<div class="mdw-side-email" dir="ltr">${esc(doc.email)}</div>` : ""}
          </div>
          <div class="mdw-side-rows">
            <div class="mdw-side-row">
              <span><i class="fa-solid fa-building-columns mdw-ic"></i> ${L("الكلية / القسم", "Department")}</span>
              <strong>${esc(doc.dept)}</strong>
            </div>
            <div class="mdw-side-row">
              <span><i class="fa-solid fa-book-open mdw-ic"></i> ${L("المقررات المسندة", "Courses")}</span>
              <strong>${courses.length}</strong>
            </div>
          </div>
          <div class="mdw-side-btns">
            <button type="button" id="mdw-side-settings" class="lms-btn" style="flex:1;">
              <i class="fa-solid fa-gear"></i> ${L("الإعدادات", "Settings")}
            </button>
            <button type="button" id="mdw-side-logout" class="lms-btn danger-soft" style="flex:1;">
              <i class="fa-solid fa-right-from-bracket"></i> ${L("خروج", "Sign Out")}
            </button>
          </div>
        </aside>
      </div>
    `;

    home.querySelector("#mdw-open-sched-quick").onclick = () => switchWorkspaceMode("schedule");
    home.querySelector("#mdw-side-settings").onclick = () => switchWorkspaceMode("settings");
    home.querySelector("#mdw-side-logout").onclick = () => document.getElementById("btn-logout")?.click();
    home.querySelectorAll("[data-open-course]").forEach((card) => {
      card.onclick = () => openCourseWorkspace(card.dataset.openCourse, "course-content");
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
    closeProfileMenu();
    wsMode = "course";
    activeCourseId = String(courseId);
    activeCourseTab = tabKey;
    setWsActiveClasses(true, true);

    const home = document.getElementById("muc-doc-home");
    if (home) home.classList.remove("active");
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
    closeProfileMenu();
    wsMode = mode;
    setWsActiveClasses(true, false);

    const home = document.getElementById("muc-doc-home");
    const wsHead = document.getElementById("muc-course-ws-header");
    if (wsHead) wsHead.classList.remove("active");

    if (mode === "home") {
      hideAllLegacyViews();
      if (home) home.classList.add("active");
      renderHomeScreen();
    } else if (mode === "schedule") {
      if (home) home.classList.remove("active");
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
      if (home) home.classList.remove("active");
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
