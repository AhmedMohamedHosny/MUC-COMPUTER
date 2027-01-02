// MUC CSAI Delegation Workspace Obsidian Polish & Live TA Enforcement UI Layer (v17.13)
(function () {
  if (document.getElementById("admin-app-view")) return;

  const isEn = () => (document.documentElement.lang || localStorage.getItem("muc_lang") || "ar").toLowerCase().startsWith("en");
  const L = (ar, en) => (isEn() ? en : ar);
  const getJwt = () => localStorage.getItem("muc_csai_jwt") || sessionStorage.getItem("muc_csai_jwt") || "";

  let lastCourseId = "";
  let lastPermsResp = null;
  let fetchingKey = "";

  function injectDelegationStyles() {
    if (document.getElementById("muc-deleg-polish-css")) return;
    const st = document.createElement("style");
    st.id = "muc-deleg-polish-css";
    st.textContent = `
      /* ===== 1. FIX BLINDING WHITE CARDS & UNREADABLE CHIPS IN DELEGATION WORKSPACE ===== */
      body.dark-mode #modal-grant-ta-permission {
        background:
          radial-gradient(circle at 12% 8%, rgba(152, 24, 41, 0.18), transparent 36%),
          radial-gradient(circle at 88% 12%, rgba(212, 168, 67, 0.10), transparent 34%),
          radial-gradient(rgba(148, 163, 184, 0.10) 1px, transparent 1px),
          #0B0E14 !important;
        background-size: 100% 100%, 100% 100%, 24px 24px, 100% 100% !important;
      }
      body.dark-mode #modal-grant-ta-permission #form-submit-grant-perm > div > div {
        background: linear-gradient(155deg, rgba(21, 26, 38, 0.96), rgba(14, 18, 26, 0.98)) !important;
        border: 1px solid rgba(255, 255, 255, 0.09) !important;
        border-radius: 16px !important;
        box-shadow: 0 16px 40px rgba(0, 0, 0, 0.42) !important;
      }
      body.dark-mode #modal-grant-ta-permission h4,
      body.dark-mode #modal-grant-ta-permission label,
      body.dark-mode #modal-grant-ta-permission strong {
        color: #F1F5F9 !important;
      }
      body.dark-mode #modal-grant-ta-permission .perm-ta-card,
      body.dark-mode #modal-grant-ta-permission .btn-preset-perm,
      body.dark-mode #modal-grant-ta-permission #perm-groups-box,
      body.dark-mode #modal-grant-ta-permission #perm-columns-box,
      body.dark-mode #modal-grant-ta-permission #perm-live-summary-box {
        background: #171D2B !important;
        border-color: #2A3346 !important;
        color: #E2E8F0 !important;
      }
      body.dark-mode #modal-grant-ta-permission #perm-live-summary-box {
        background: transparent !important;
        border: none !important;
      }
      body.dark-mode #modal-grant-ta-permission #perm-live-summary-box:parent,
      body.dark-mode #modal-grant-ta-permission div:has(> #perm-live-summary-box) {
        background: linear-gradient(135deg, rgba(139, 26, 43, 0.14), rgba(21, 26, 38, 0.96)) !important;
        border: 1px solid rgba(212, 168, 67, 0.34) !important;
        border-inline-start: 4px solid #D4A843 !important;
        border-radius: 12px !important;
      }
      body.dark-mode #modal-grant-ta-permission .btn-preset-perm:hover,
      body.dark-mode #modal-grant-ta-permission .perm-ta-card:hover {
        border-color: rgba(212, 168, 67, 0.65) !important;
        background: #1E2638 !important;
      }
      body.dark-mode #modal-grant-ta-permission .btn-preset-perm > div:first-child {
        color: #FDE68A !important;
      }
      body.dark-mode #modal-grant-ta-permission .btn-preset-perm > div:last-child,
      body.dark-mode #modal-grant-ta-permission .perm-ta-card span,
      body.dark-mode #modal-grant-ta-permission small {
        color: #94A3B8 !important;
      }
      body.dark-mode #modal-grant-ta-permission .perm-chip-label,
      body.dark-mode #modal-grant-ta-permission #perm-grade-cols-list label {
        background: #10141F !important;
        border: 1px solid #334155 !important;
        color: #F1F5F9 !important;
      }
      body.dark-mode #modal-grant-ta-permission .perm-chip-label span,
      body.dark-mode #modal-grant-ta-permission #perm-grade-cols-list label span {
        color: #F1F5F9 !important;
      }
      body.dark-mode #modal-grant-ta-permission select,
      body.dark-mode #modal-grant-ta-permission input[type="text"] {
        background: #10141F !important;
        color: #F8FAFC !important;
        border-color: #334155 !important;
      }
      body.dark-mode #table-delegated-permissions tbody tr {
        background: #131823 !important;
        color: #E2E8F0 !important;
      }
      body.dark-mode #table-delegated-permissions .tag {
        background: #1E293B !important;
        color: #FDE68A !important;
      }

      /* Light mode clean polish for chips */
      #modal-grant-ta-permission #perm-grade-cols-list label,
      #modal-grant-ta-permission .perm-chip-label {
        color: #0F172A !important;
      }

      /* ===== 2. TA ACTIVE DELEGATIONS LIVE BAR IN COURSE CONTENT (LMS) ===== */
      #muc-ta-lms-perms-bar {
        margin-bottom: 14px;
        padding: 13px 16px;
        border-radius: 14px;
        background: linear-gradient(135deg, rgba(15, 23, 42, 0.94), rgba(24, 30, 44, 0.96));
        border: 1px solid rgba(212, 168, 67, 0.36);
        color: #EEF2F7;
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 10px;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.16);
      }
      .mtlp-head {
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: 13px;
        font-weight: 800;
        color: #FDE68A;
      }
      .mtlp-pills {
        display: flex;
        flex-wrap: wrap;
        gap: 7px;
      }
      .mtlp-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 5px 11px;
        border-radius: 999px;
        font-size: 11.5px;
        font-weight: 800;
        border: 1px solid transparent;
      }
      .mtlp-pill.on {
        background: rgba(22, 163, 74, 0.18);
        color: #86EFAC;
        border-color: rgba(34, 197, 94, 0.42);
      }
      .mtlp-pill.off {
        background: rgba(148, 163, 184, 0.12);
        color: #94A3B8;
        border-color: rgba(148, 163, 184, 0.25);
      }
      .muc-ta-locked-btn {
        opacity: 0.45 !important;
        cursor: not-allowed !important;
        filter: grayscale(0.5);
      }
    `;
    document.head.appendChild(st);
  }

  function isCurrentUserTA() {
    try {
      const u = window.AppState?.currentDoctor || JSON.parse(localStorage.getItem("muc_csai_user") || sessionStorage.getItem("muc_csai_user") || "null");
      return Boolean(u && String(u.role || "").toLowerCase() === "ta");
    } catch { return false; }
  }

  function getSelectedLmsCourseId() {
    const sel = document.querySelector("#csai-course-content-root select");
    if (sel && sel.value) return sel.value;
    if (window.AppState?.sheetCourse?.id) return window.AppState.sheetCourse.id;
    return "";
  }

  async function syncTALmsPermissions() {
    injectDelegationStyles();
    if (!isCurrentUserTA()) return;
    const root = document.getElementById("csai-course-content-root");
    if (!root || root.offsetParent === null) return;

    const cid = getSelectedLmsCourseId();
    if (!cid) return;

    const jwt = getJwt();
    if (!jwt) return;

    if (lastCourseId !== cid || !lastPermsResp) {
      if (fetchingKey === cid) return;
      fetchingKey = cid;
      try {
        const res = await fetch("/api/lms/ta-permissions/my/" + encodeURIComponent(cid), {
          headers: { Authorization: "Bearer " + jwt }
        });
        if (res.ok) {
          lastPermsResp = await res.json();
          lastCourseId = cid;
        }
      } catch {}
      fetchingKey = "";
    }

    if (!lastPermsResp || lastPermsResp.isFullOwner) return;
    const can = lastPermsResp.can || {};
    const perms = lastPermsResp.activePerms || [];

    const remLabel = (mod) => {
      const p = perms.find((x) => (x.module === mod || x.module === "all") && x.action === "edit");
      if (!p) return L("\u0645\u063a\u0644\u0642", "Locked");
      if (p.remainingHours === null) return L("\u0645\u0641\u0639\u0651\u0644 \u00b7 \u0637\u0648\u0627\u0644 \u0627\u0644\u0641\u0635\u0644", "Active | Full Term");
      return L(`\u0645\u0641\u0639\u0651\u0644 \u00b7 \u0645\u062a\u0628\u0642\u064a ${p.remainingHours}\u0633`, `Active | ${p.remainingHours}h left`);
    };

    let bar = document.getElementById("muc-ta-lms-perms-bar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "muc-ta-lms-perms-bar";
      bar.dir = isEn() ? "ltr" : "rtl";
      root.insertBefore(bar, root.firstChild);
    }
    bar.innerHTML = `
      <div class="mtlp-head">
        <i class="fa-solid fa-user-shield"></i>
        <span>${L("\u0635\u0644\u0627\u062d\u064a\u0627\u062a \u0627\u0644\u0645\u0639\u064a\u062f \u0627\u0644\u0645\u0641\u0648\u0651\u0636\u0629 \u0645\u0646 \u0623\u0633\u062a\u0627\u0630 \u0627\u0644\u0645\u0642\u0631\u0631:", "Active Instructor Delegations:")}</span>
      </div>
      <div class="mtlp-pills">
        <span class="mtlp-pill ${can.materials ? "on" : "off"}"><i class="fa-solid ${can.materials ? "fa-circle-check" : "fa-lock"}"></i> ${L("\u0627\u0644\u0645\u062d\u0627\u0636\u0631\u0627\u062a \u0648\u0627\u0644\u0645\u0644\u0641\u0627\u062a", "Materials")}: ${remLabel("materials")}</span>
        <span class="mtlp-pill ${can.quizzes ? "on" : "off"}"><i class="fa-solid ${can.quizzes ? "fa-circle-check" : "fa-lock"}"></i> ${L("\u0627\u0644\u0627\u062e\u062a\u0628\u0627\u0631\u0627\u062a (Quizzes)", "Quizzes")}: ${remLabel("quizzes")}</span>
        <span class="mtlp-pill ${can.announcements ? "on" : "off"}"><i class="fa-solid ${can.announcements ? "fa-circle-check" : "fa-lock"}"></i> ${L("\u0627\u0644\u0625\u0639\u0644\u0627\u0646\u0627\u062a", "Announcements")}: ${remLabel("announcements")}</span>
      </div>`;

    // Enforce clean visual lock on LMS write controls when not delegated
    const lockBtn = (btn, reason) => {
      if (!btn || btn.dataset.mucTaLocked) return;
      btn.dataset.mucTaLocked = "1";
      btn.classList.add("muc-ta-locked-btn");
      btn.title = reason;
      btn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        alert(reason);
      }, true);
    };

    if (!can.materials) {
      const msg = L("\u0631\u0641\u0639 \u0648\u062a\u0639\u062f\u064a\u0644 \u0627\u0644\u0645\u062d\u0627\u0636\u0631\u0627\u062a \u0645\u063a\u0644\u0642 \u2014 \u064a\u062a\u0637\u0644\u0628 \u062a\u0641\u0648\u064a\u0636\u0627\u064b \u0645\u0646 \u0623\u0633\u062a\u0627\u0630 \u0627\u0644\u0645\u0642\u0631\u0631.", "Materials management requires an active delegation from the course professor.");
      lockBtn(document.getElementById("lms-add-section-btn"), msg);
      root.querySelectorAll("button").forEach((b) => {
        const txt = (b.textContent || "").trim();
        if (/Add Content|Add Item|\u0625\u0636\u0627\u0641\u0629 \u0645\u062d\u062a\u0648\u0649|Delete Section|Rename|\u062d\u0630\u0641|\u062a\u0639\u062f\u064a\u0644/i.test(txt) && !/Quiz|Announcement/i.test(txt)) {
          lockBtn(b, msg);
        }
      });
    }
    if (!can.quizzes) {
      const msg = L("\u0625\u0646\u0634\u0627\u0621 \u0648\u0646\u0634\u0631 \u0627\u0644\u0627\u062e\u062a\u0628\u0627\u0631\u0627\u062a \u0645\u063a\u0644\u0642 \u2014 \u064a\u062a\u0637\u0644\u0628 \u062a\u0641\u0648\u064a\u0636\u0627\u064b \u0645\u0646 \u0623\u0633\u062a\u0627\u0630 \u0627\u0644\u0645\u0642\u0631\u0631.", "Quiz management requires an active delegation from the course professor.");
      root.querySelectorAll("button").forEach((b) => {
        const txt = (b.textContent || "").trim();
        if (/Create Quiz|New Quiz|Publish|Unpublish|\u0625\u0646\u0634\u0627\u0621 \u0627\u062e\u062a\u0628\u0627\u0631|\u0646\u0634\u0631 \u0627\u0644\u0627\u062e\u062a\u0628\u0627\u0631/i.test(txt)) {
          lockBtn(b, msg);
        }
      });
    }
    if (!can.announcements) {
      const msg = L("\u0646\u0634\u0631 \u0627\u0644\u0625\u0639\u0644\u0627\u0646\u0627\u062a \u0645\u063a\u0644\u0642 \u2014 \u064a\u062a\u0637\u0644\u0628 \u062a\u0641\u0648\u064a\u0636\u0627\u064b \u0645\u0646 \u0623\u0633\u062a\u0627\u0630 \u0627\u0644\u0645\u0642\u0631\u0631.", "Posting announcements requires an active delegation from the course professor.");
      root.querySelectorAll("button").forEach((b) => {
        const txt = (b.textContent || "").trim();
        if (/Post Announcement|Publish Announcement|\u0646\u0634\u0631 \u0625\u0639\u0644\u0627\u0646/i.test(txt)) {
          lockBtn(b, msg);
        }
      });
    }
  }

  injectDelegationStyles();
  setInterval(syncTALmsPermissions, 1200);
})();
