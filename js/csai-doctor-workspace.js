// MUC CSAI Doctor Portal — Student-Style Workspace Shell + Quick Doctor Alerts (v16.0)
(function () {
  if (location.pathname.includes("admin")) return;

  let wsMode = "home"; // home | schedule | settings | course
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

  function isCourseToday(course) {
    const daysAr = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
    const daysEn = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
    const dIdx = new Date().getDay();
    const tAr = daysAr[dIdx];
    const tEn = daysEn[dIdx];
    const blob = JSON.stringify([course.day, course.scheduleDay, course.schedule, course.lectureSlots, course.taSlots || ""]).toLowerCase();
    return blob.includes(tAr) || blob.includes(tEn);
  }

  function buildQuickAlerts(courses) {
    const alerts = [];
    const me = (window.AppState && window.AppState.currentDoctor) || {};
    const isTA = me.role === "ta";
    const sessions = (window.AppState && Array.isArray(window.AppState.sessions)) ? window.AppState.sessions : [];

    // 1) Today's lectures/sections ready to launch
    for (const c of courses) {
      if (isCourseToday(c)) {
        const type = isTA ? "section" : "lecture";
        alerts.push({
          kind: "live",
          icon: "fa-calendar-check",
          title: L(`موعد اليوم: ${c.courseName}`, `Today's Class: ${c.courseName}`),
          sub: L(`القاعة: ${c.room || "قاعة المحاضرة"} · جاهز لفتح جلسة الحضور`, `Room: ${c.room || "Main Hall"} · Ready to launch attendance`),
          courseId: String(c.id),
          room: c.room || "",
          type,
          isToday: true
        });
      }
    }

    // 2) Unfinalized offline sessions waiting for review
    for (const c of courses) {
      const pendingOff = sessions.filter((s) => String(s.courseId) === String(c.id) && s.qrOffline && !s.finalized && s.status !== "deleted");
      if (pendingOff.length > 0) {
        alerts.push({
          kind: "warn",
          icon: "fa-clock",
          title: L(`جلسات أوفلاين بانتظار الاعتماد (${pendingOff.length}) — ${c.courseCode || c.courseName}`, `Pending Offline Sessions (${pendingOff.length}) — ${c.courseCode || c.courseName}`),
          sub: L("اضغط لمراجعة كشف الحضور واعتماد الغياب النهائي (✔)", "Click to review Attendance Sheet & finalize absences (✔)"),
          courseId: String(c.id),
          targetTab: "sheet"
        });
      }
    }

    // 3) Students needing absence warnings (using existing buildCourseMatrix if available)
    if (!isTA && typeof window.buildCourseMatrix === "function") {
      const warnAt = Number(me.settings?.warn1At || 4);
      for (const c of courses) {
        try {
          const mat = window.buildCourseMatrix(c);
          const rows = (mat && Array.isArray(mat.rows)) ? mat.rows : [];
          let riskCnt = 0;
          for (const r of rows) {
            if (Number(r.absent || 0) >= warnAt) riskCnt++;
          }
          if (riskCnt > 0) {
            alerts.push({
              kind: "danger",
              icon: "fa-triangle-exclamation",
              title: L(`${riskCnt} طالب تجاوزوا حد الغياب في ${c.courseName}`, `${riskCnt} student(s) crossed absence limit in ${c.courseName}`),
              sub: L("اضغط لفتح كشف الحضور وإصدار الإنذار الأكاديمي", "Click to open Attendance Sheet & issue warning"),
              courseId: String(c.id),
              targetTab: "sheet"
            });
          }
        } catch {}
      }
    }

    return alerts;
  }

  function ensureShellDOM() {
    const appShell = document.getElementById("app-shell") || document.querySelector(".main-wrapper")?.parentElement;
    const mainWrap = document.querySelector(".main-wrapper");
    const pageContent = document.querySelector(".page-content");
    if (!mainWrap || !pageContent) return false;

    // Only activate workspace shell once logged in (when auth screen is hidden)
    const authScreen = document.getElementById("auth-screen");
    if (authScreen && !authScreen.classList.contains("d-none") && getComputedStyle(authScreen).display !== "none") {
      document.body.classList.remove("muc-ws-active");
      document.getElementById("muc-doc-topbar")?.remove();
      document.getElementById("muc-doc-bottomnav")?.remove();
      return false;
    }

    document.body.classList.add("muc-ws-active");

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

  function renderNavBars() {
    const topbar = document.getElementById("muc-doc-topbar");
    const bnav = document.getElementById("muc-doc-bottomnav");
    if (!topbar || !bnav) return;

    const isDark = document.body.classList.contains("theme-dark");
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
        <button id="mdw-logout-btn" type="button" class="mdw-pill-btn danger" title="${L("تسجيل الخروج", "Sign Out")}">
          <i class="fa-solid fa-right-from-bracket"></i>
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
      setTimeout(renderNavBars, 40);
    };
    topbar.querySelector("#mdw-logout-btn").onclick = () => {
      document.getElementById("btn-logout")?.click();
    };
  }

  function renderHomeScreen() {
    const home = document.getElementById("muc-doc-home");
    if (!home) return;
    home.dir = isAr() ? "rtl" : "ltr";

    const me = (window.AppState && window.AppState.currentDoctor) || {};
    const docName = me.name || document.getElementById("sidebar-doctor-name")?.textContent || L("عضو هيئة التدريس", "Faculty Member");
    const isTA = me.role === "ta";
    const courses = getUniqueCourses();
    const alerts = buildQuickAlerts(courses);
    const todayStr = new Date().toLocaleDateString(isAr() ? "ar-EG" : "en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

    home.innerHTML = `
      <div class="mdw-welcome">
        <div>
          <h1>${L(`مرحباً، ${esc(docName)}`, `Welcome, ${esc(docName)}`)}</h1>
          <p>${esc(todayStr)} · ${L("كلية الحاسبات والذكاء الاصطناعي — جامعة مايو بالقاهرة", "Faculty of Computers & AI — May University in Cairo")}</p>
        </div>
        <button id="mdw-open-sched-quick" type="button" class="lms-btn primary">
          <i class="fa-solid fa-calendar-day"></i>
          <span>${L("عرض الجدول الأسبوعي", "View Weekly Schedule")}</span>
        </button>
      </div>

      <div class="mdw-alerts-card">
        <div class="mdw-sec-head">
          <h2><i class="fa-solid fa-bell"></i> ${L("تنبيهات سريعة للدكتور", "Quick Faculty Alerts")}</h2>
          <span class="lms-pill ${alerts.length ? "warn" : "ok"}">${alerts.length ? `${alerts.length} ${L("تنبيهات", "alerts")}` : L("مستقر ✓", "All Clear ✓")}</span>
        </div>
        <div class="mdw-alerts-list">
          ${alerts.length === 0 ? `
            <div class="mdw-alert-row ok">
              <div class="mdw-alert-main">
                <span class="mdw-alert-ic"><i class="fa-solid fa-circle-check"></i></span>
                <div>
                  <div class="mdw-alert-title">${L("كل مقرراتك مستقرة ولا توجد تنبيهات عاجلة اليوم", "All your courses are on track — no urgent alerts today")}</div>
                  <div class="mdw-alert-sub">${L("اضغط على أي مقرر بالأسفل لفتح QR الحضور أو إدارة المحتوى والدرجات.", "Select any course below to launch attendance QR or manage content & grades.")}</div>
                </div>
              </div>
            </div>` : alerts.map((a) => `
            <div class="mdw-alert-row ${a.kind}">
              <div class="mdw-alert-main">
                <span class="mdw-alert-ic"><i class="fa-solid ${a.icon}"></i></span>
                <div>
                  <div class="mdw-alert-title">${esc(a.title)}</div>
                  <div class="mdw-alert-sub">${esc(a.sub)}</div>
                </div>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                ${a.isToday ? `
                  <button type="button" class="lms-btn sm primary btn-start-direct-qr" data-course-id="${esc(a.courseId)}" data-type="${esc(a.type)}" data-room="${esc(a.room)}" data-group="">
                    <i class="fa-solid fa-qrcode"></i> ${L("QR أونلاين", "Online QR")}
                  </button>
                  <button type="button" class="lms-btn sm warn-soft btn-start-offline" data-course-id="${esc(a.courseId)}" data-type="${esc(a.type)}" data-room="${esc(a.room)}" data-group="">
                    <i class="fa-solid fa-wifi"></i> ${L("بدون نت", "Offline")}
                  </button>
                ` : `
                  <button type="button" class="lms-btn sm primary mdw-alert-go" data-cid="${esc(a.courseId)}" data-tab="${esc(a.targetTab || "sheet")}">
                    <i class="fa-solid fa-arrow-up-right-from-square"></i> ${L("فتح المقرر", "Open Course")}
                  </button>`}
              </div>
            </div>`).join("")}
        </div>
      </div>

      <div>
        <div class="mdw-sec-head" style="padding:0 4px;">
          <h2><i class="fa-solid fa-book-open"></i> ${L(`مقرراتي الدراسية (${courses.length})`, `My Assigned Courses (${courses.length})`)}</h2>
        </div>
        ${courses.length === 0 ? `
          <div class="mdw-alerts-card" style="text-align:center;padding:36px;color:var(--text-muted);font-weight:700;">
            <i class="fa-solid fa-spinner fa-spin" style="color:#7A0C16;margin-inline-end:8px;"></i>
            ${L("جاري تحميل مقرراتك الدراسية...", "Loading your assigned courses...")}
          </div>` : `
          <div class="mdw-courses-grid">
            ${courses.map((c, idx) => {
              const stuCnt = getCourseStudentsCount(c);
              const dayTxt = c.day || c.scheduleDay || L("جدول المقرر", "Course Schedule");
              return `
                <article class="mdw-course-card" data-open-course="${esc(c.id)}">
                  <div class="mdw-course-cover c${idx % 4}">
                    <span class="mdw-code-pill">${esc(c.courseCode || c.id)}</span>
                    <h3 class="mdw-course-name">${esc(c.courseName || c.name || c.id)}</h3>
                  </div>
                  <div class="mdw-course-body">
                    <div class="mdw-meta-row">
                      <span><i class="fa-solid fa-location-dot" style="color:#7A0C16;margin-inline-end:4px;"></i>${esc(c.room || L("قاعة المقرر", "Lecture Hall"))}</span>
                      <span><i class="fa-solid fa-user-group" style="color:#7A0C16;margin-inline-end:4px;"></i>${stuCnt} ${L("طالب", "students")}</span>
                    </div>
                    <div class="mdw-meta-row">
                      <span><i class="fa-regular fa-calendar" style="color:#7A0C16;margin-inline-end:4px;"></i>${esc(dayTxt)}</span>
                      <span>${isTA ? L("معيد السكشن", "TA / Section") : L("دكتور المادة", "Course Instructor")}</span>
                    </div>
                    <div class="mdw-course-foot">
                      <span>${L("دخول مساحة المقرر (QR · محتوى · حضور · درجات)", "Open Course Workspace")}</span>
                      <i class="fa-solid ${isAr() ? "fa-arrow-left" : "fa-arrow-right"}"></i>
                    </div>
                  </div>
                </article>`;
            }).join("")}
          </div>`}
      </div>
    `;

    home.querySelector("#mdw-open-sched-quick").onclick = () => switchWorkspaceMode("schedule");
    home.querySelectorAll("[data-open-course]").forEach((card) => {
      card.onclick = () => openCourseWorkspace(card.dataset.openCourse, "course-content");
    });
    home.querySelectorAll(".mdw-alert-go").forEach((b) => {
      b.onclick = () => openCourseWorkspace(b.dataset.cid, b.dataset.tab || "sheet");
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
          <h2 style="margin:0;font-size:20px;font-weight:900;color:#fff;">${esc(course.courseName || course.name || course.id)}</h2>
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
    wsMode = "course";
    document.body.classList.add("muc-in-course-ws");
    activeCourseId = String(courseId);
    activeCourseTab = tabKey;

    const home = document.getElementById("muc-doc-home");
    if (home) home.classList.remove("active");
    renderNavBars();
    renderCourseWorkspaceHeader();

    // Trigger the original sidebar nav item so all existing loaders (LMS, Sheet, Grades, Course Mgmt) run natively!
    const navEl = document.querySelector(`.nav-item[data-view="${tabKey}"]`);
    if (navEl) {
      navEl.click();
    } else {
      hideAllLegacyViews();
      document.getElementById(`view-${tabKey}`)?.classList.add("active");
    }

    syncCourseDropdownForTab(tabKey, activeCourseId);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function switchWorkspaceMode(mode) {
    if (!ensureShellDOM()) return;
    wsMode = mode;
    document.body.classList.remove("muc-in-course-ws");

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
      // Move day filter cleanly into Schedule view header so doctor can switch Today / All Days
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

  // Re-render Home screen automatically whenever courses/students finish loading in script.js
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
