// MUC CSAI Enterprise Admin Shell & Sidebar Redesign (v17.6)
// Non-destructive executive layout layer: preserves 100% of native admin.html, csai-admin-pro.js & csai-admin-monitor.js handlers.
(function () {
  if (!document.getElementById("admin-app-view")) return;

  const isEn = () => (document.documentElement.lang || localStorage.getItem("muc_lang") || "ar").toLowerCase().startsWith("en");
  const L = (ar, en) => (isEn() ? en : ar);
  const getJwt = () => localStorage.getItem("muc_csai_jwt") || sessionStorage.getItem("muc_csai_jwt") || "";

  const VIEW_META = {
    "tab-students": {
      title: ["\u0625\u062f\u0627\u0631\u0629 \u0648\u0642\u064a\u062f \u0627\u0644\u0637\u0644\u0627\u0628", "Students & Enrollment"],
      desc: ["\u0627\u0633\u062a\u0639\u0631\u0627\u0636 \u0633\u062c\u0644\u0627\u062a \u0627\u0644\u0637\u0644\u0627\u0628\u060c \u0627\u0644\u0627\u0633\u062a\u064a\u0631\u0627\u062f \u0627\u0644\u062c\u0645\u0627\u0639\u064a \u0645\u0646 Excel\u060c \u0648\u0642\u064a\u062f \u0627\u0644\u0645\u0642\u0631\u0631\u0627\u062a \u0648\u062a\u0648\u0632\u064a\u0639 \u0627\u0644\u0633\u0643\u0627\u0634\u0646", "Manage student records, smart Excel import, enrollment & sections"]
    },
    "tab-courses": {
      title: ["\u0627\u0644\u0645\u0642\u0631\u0631\u0627\u062a \u0648\u0627\u0644\u0633\u0643\u0627\u0634\u0646", "Courses & Sections"],
      desc: ["\u0625\u0646\u0634\u0627\u0621 \u0648\u062a\u0639\u062f\u064a\u0644 \u0627\u0644\u0645\u0642\u0631\u0631\u0627\u062a \u0627\u0644\u062f\u0631\u0627\u0633\u064a\u0629\u060c \u062a\u0648\u0632\u064a\u0639 \u0627\u0644\u062f\u0643\u0627\u062a\u0631\u0629\u060c \u0648\u0636\u0628\u0637 \u0627\u0644\u062c\u062f\u0627\u0648\u0644 \u0627\u0644\u062f\u0631\u0627\u0633\u064a\u0629", "Create and configure academic courses, assignments & schedules"]
    },
    "tab-doctors": {
      title: ["\u0627\u0644\u062f\u0643\u0627\u062a\u0631\u0629 \u0648\u0627\u0644\u0645\u0639\u064a\u062f\u064a\u0646", "Faculty & Staff"],
      desc: ["\u0625\u062f\u0627\u0631\u0629 \u062d\u0633\u0627\u0628\u0627\u062a \u0623\u0639\u0636\u0627\u0621 \u0647\u064a\u0626\u0629 \u0627\u0644\u062a\u062f\u0631\u064a\u0633 \u0648\u0627\u0644\u0645\u0639\u064a\u062f\u064a\u0646 \u0648\u0627\u0644\u0645\u0646\u0633\u0642\u064a\u0646 \u0648\u0635\u0644\u0627\u062d\u064a\u0627\u062a\u0647\u0645", "Manage doctors, teaching assistants, coordinators & permissions"]
    },
    "tab-devices": {
      title: ["\u0627\u0644\u0647\u0648\u0627\u062a\u0641 \u0648\u0641\u0643 \u0627\u0644\u0642\u0641\u0644", "Bound Devices & Unlocks"],
      desc: ["\u0645\u062a\u0627\u0628\u0639\u0629 \u0627\u0644\u0647\u0648\u0627\u062a\u0641 \u0627\u0644\u0645\u0631\u0628\u0648\u0637\u0629 \u0628\u0627\u0644\u0623\u0631\u0642\u0627\u0645 \u0627\u0644\u062c\u0627\u0645\u0639\u064a\u0629 \u0648\u0641\u0643 \u0627\u0644\u0642\u0641\u0644 \u0644\u0644\u062d\u0627\u0644\u0627\u062a \u0627\u0644\u0645\u0639\u062a\u0645\u062f\u0629", "Review bound student phones and approve device resets"]
    },
    "tab-monitor": {
      title: ["\u0645\u0631\u0627\u0642\u0628\u0629 \u0647\u064a\u0626\u0629 \u0627\u0644\u062a\u062f\u0631\u064a\u0633", "Staff Activity Monitor"],
      desc: ["\u0645\u0631\u0627\u0642\u0628\u0629 \u0646\u0634\u0627\u0637 \u0627\u0644\u062f\u0643\u0627\u062a\u0631\u0629 \u0648\u0627\u0644\u0645\u0639\u064a\u062f\u064a\u0646\u060c \u0627\u0644\u062c\u0644\u0633\u0627\u062a \u0627\u0644\u0645\u0641\u062a\u0648\u062d\u0629\u060c \u0648\u0633\u062c\u0644 \u0627\u0644\u0639\u0645\u0644\u064a\u0627\u062a \u0627\u0644\u0641\u0648\u0631\u064a", "Live tracking of staff logins, sessions & operational logs"]
    },
    "tab-analytics": {
      title: ["\u0625\u062d\u0635\u0627\u0626\u064a\u0627\u062a \u0627\u0644\u0645\u0646\u0638\u0648\u0645\u0629", "System Analytics"],
      desc: ["\u0645\u0624\u0634\u0631\u0627\u062a \u0627\u0644\u062d\u0636\u0648\u0631 \u0648\u0627\u0644\u063a\u064a\u0627\u0628 \u0648\u0646\u0634\u0627\u0637 \u0627\u0644\u0643\u0644\u064a\u0629 \u0639\u0628\u0631 \u0627\u0644\u0641\u0631\u0642 \u0627\u0644\u062f\u0631\u0627\u0633\u064a\u0629", "Faculty-wide attendance trends and engagement overview"]
    },
    "tab-quota": {
      title: ["\u0633\u0639\u0629 \u0648\u0645\u0648\u0627\u0631\u062f \u0627\u0644\u0633\u064a\u0631\u0641\u0631", "Server Capacity & Quotas"],
      desc: ["\u0645\u062a\u0627\u0628\u0639\u0629 \u0627\u0633\u062a\u0647\u0644\u0627\u0643 \u0642\u0627\u0639\u062f\u0629 \u0627\u0644\u0628\u064a\u0627\u0646\u0627\u062a \u0648\u0637\u0644\u0628\u0627\u062a \u0627\u0644\u0633\u064a\u0631\u0641\u0631 \u0648\u0627\u0644\u0628\u0627\u0642\u0629 \u0627\u0644\u064a\u0648\u0645\u064a\u0629", "Real-time database and serverless usage telemetry"]
    }
  };

  function injectShellStyles() {
    if (document.getElementById("muc-admin-shell-css")) return;
    const st = document.createElement("style");
    st.id = "muc-admin-shell-css";
    st.textContent = `
      :root {
        --sh-sidebar-w: 272px;
        --sh-bg: #F4F6FA;
        --sh-surface: #FFFFFF;
        --sh-surface-2: #F8FAFC;
        --sh-sidebar: #14171F;
        --sh-sidebar-border: rgba(255,255,255,0.08);
        --sh-sidebar-text: #CBD5E1;
        --sh-border: #E2E8F0;
        --sh-text: #0F172A;
        --sh-muted: #64748B;
        --sh-primary: #8B1A2B;
        --sh-gold: #D4A843;
        --sh-shadow: 0 4px 20px rgba(15, 23, 42, 0.05);
      }
      body.dark-mode {
        --sh-bg: #0D0F14;
        --sh-surface: #151820;
        --sh-surface-2: #1B1F2A;
        --sh-sidebar: #101218;
        --sh-sidebar-border: rgba(255,255,255,0.07);
        --sh-border: #252B37;
        --sh-text: #EEF2F7;
        --sh-muted: #94A3B8;
        --sh-shadow: 0 8px 28px rgba(0, 0, 0, 0.36);
        --bg-base: #0D0F14 !important;
        --bg-card: #151820 !important;
        --bg-table-header: #1B1F2A !important;
        --bg-table-zebra: #12151C !important;
        --bg-table-hover: #1E2432 !important;
        --border: #252B37 !important;
        --border-cell: #1E2432 !important;
        --input-bg: #10131A !important;
      }

      body.muc-shell-active {
        background: var(--sh-bg) !important;
        color: var(--sh-text) !important;
      }
      body.muc-shell-active .admin-topbar,
      body.muc-shell-active .tabs-header {
        display: none !important;
      }
      body.muc-shell-active #muc-admin-app-shell.csai-hidden-by-monitor {
        display: flex !important;
      }

      #muc-admin-app-shell {
        display: flex;
        min-height: 100vh;
        width: 100%;
      }

      #muc-as-sidebar {
        width: var(--sh-sidebar-w);
        flex-shrink: 0;
        background: var(--sh-sidebar);
        color: var(--sh-sidebar-text);
        border-inline-end: 1px solid var(--sh-sidebar-border);
        display: flex;
        flex-direction: column;
        position: fixed;
        top: 0;
        bottom: 0;
        inset-inline-start: 0;
        z-index: 1200;
        transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .mas-brand {
        padding: 18px 18px 14px;
        display: flex;
        align-items: center;
        gap: 12px;
        border-bottom: 1px solid var(--sh-sidebar-border);
      }
      .mas-brand img {
        width: 44px;
        height: 44px;
        border-radius: 12px;
        object-fit: cover;
        background: #fff;
        padding: 2px;
        border: 1.5px solid rgba(212, 168, 67, 0.55);
        flex-shrink: 0;
      }
      .mas-brand-t { font-size: 13.5px; font-weight: 900; color: #FFFFFF; line-height: 1.25; }
      .mas-brand-s { font-size: 11px; color: #D4A843; font-weight: 700; margin-top: 2px; }

      .mas-user-card {
        margin: 12px 14px 6px;
        padding: 10px 12px;
        border-radius: 13px;
        background: rgba(255, 255, 255, 0.04);
        border: 1px solid rgba(255, 255, 255, 0.08);
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .mas-avatar {
        width: 34px;
        height: 34px;
        border-radius: 10px;
        background: linear-gradient(135deg, #981829, #5f0c18);
        color: #FDE68A;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 14px;
        font-weight: 900;
        flex-shrink: 0;
      }
      .mas-user-info { min-width: 0; flex: 1; }
      .mas-role-pill {
        display: inline-block;
        font-size: 10.5px;
        font-weight: 800;
        padding: 1px 8px;
        border-radius: 999px;
        background: rgba(212, 168, 67, 0.16);
        color: #FDE68A;
        border: 1px solid rgba(212, 168, 67, 0.34);
      }
      .mas-user-email {
        font-size: 11px;
        color: #94A3B8;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        margin-top: 2px;
        direction: ltr;
        text-align: right;
      }

      .mas-nav-scroll { flex: 1; overflow-y: auto; padding: 8px 12px 20px; }
      .mas-nav-scroll::-webkit-scrollbar { width: 5px; }
      .mas-nav-scroll::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.12); border-radius: 99px; }

      .mas-grp-lbl {
        font-size: 10.5px;
        font-weight: 800;
        color: #64748B;
        text-transform: uppercase;
        letter-spacing: 0.4px;
        padding: 12px 10px 5px;
      }
      .mas-nav-btn {
        width: 100%;
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 9.5px 12px;
        margin-bottom: 3px;
        border-radius: 11px;
        border: 1px solid transparent;
        background: transparent;
        color: #CBD5E1;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        text-align: start;
        transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
      }
      .mas-nav-btn i { width: 18px; text-align: center; font-size: 14px; opacity: 0.85; }
      .mas-nav-btn:hover { background: rgba(255, 255, 255, 0.06); color: #FFFFFF; }
      .mas-nav-btn.active {
        background: linear-gradient(135deg, #981829, #7A0C16);
        color: #FFFFFF;
        border-color: rgba(248, 113, 113, 0.35);
        box-shadow: 0 6px 18px rgba(122, 12, 22, 0.38);
      }
      .mas-nav-btn.active i { opacity: 1; color: #FDE68A; }
      .mas-nav-btn.cmd-primary {
        background: rgba(212, 168, 67, 0.12);
        color: #FDE68A;
        border-color: rgba(212, 168, 67, 0.28);
      }
      .mas-nav-btn.cmd-primary:hover { background: rgba(212, 168, 67, 0.22); color: #FFFFFF; }

      #muc-as-workspace {
        flex: 1;
        min-width: 0;
        margin-inline-start: var(--sh-sidebar-w);
        display: flex;
        flex-direction: column;
        min-height: 100vh;
      }

      #muc-as-topbar {
        position: sticky;
        top: 0;
        z-index: 900;
        background: rgba(255, 255, 255, 0.88);
        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
        border-bottom: 1px solid var(--sh-border);
        padding: 12px 24px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        flex-wrap: wrap;
      }
      body.dark-mode #muc-as-topbar { background: rgba(16, 18, 24, 0.90); }
      .mas-top-left { display: flex; align-items: center; gap: 12px; min-width: 0; }
      #mas-menu-toggle {
        display: none;
        width: 38px;
        height: 38px;
        border-radius: 10px;
        border: 1px solid var(--sh-border);
        background: var(--sh-surface-2);
        color: var(--sh-text);
        font-size: 16px;
        cursor: pointer;
        align-items: center;
        justify-content: center;
      }
      #mas-view-title { font-size: 17px; font-weight: 900; color: var(--sh-text); line-height: 1.2; }
      #mas-view-desc { font-size: 12px; color: var(--sh-muted); margin-top: 2px; }
      .mas-top-right { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .mas-top-right .btn-ctrl {
        background: var(--sh-surface-2) !important;
        color: var(--sh-text) !important;
        border: 1px solid var(--sh-border) !important;
        border-radius: 10px !important;
        padding: 7px 12px !important;
        font-size: 12px !important;
        font-weight: 800 !important;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        transition: all 0.14s ease;
      }
      .mas-top-right .btn-ctrl:hover { border-color: var(--sh-primary) !important; transform: translateY(-1px); }
      .mas-top-right #btn-logout {
        background: rgba(220, 38, 38, 0.12) !important;
        color: #EF4444 !important;
        border-color: rgba(220, 38, 38, 0.28) !important;
      }
      .mas-top-right #btn-logout:hover { background: #DC2626 !important; color: #FFFFFF !important; }

      #muc-as-content {
        padding: 18px 24px 36px;
        max-width: 1460px;
        width: 100%;
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        gap: 16px;
      }

      #mas-kpi-strip {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 14px;
      }
      .mas-kpi-card {
        background: var(--sh-surface);
        border: 1px solid var(--sh-border);
        border-radius: 16px;
        padding: 15px 16px;
        display: flex;
        align-items: center;
        gap: 13px;
        box-shadow: var(--sh-shadow);
        cursor: pointer;
        transition: transform 0.16s ease, border-color 0.16s ease;
      }
      .mas-kpi-card:hover { transform: translateY(-2px); border-color: rgba(139, 26, 43, 0.45); }
      .mas-kpi-ic {
        width: 44px;
        height: 44px;
        border-radius: 13px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 18px;
        flex-shrink: 0;
      }
      .mas-kpi-ic.crimson { background: rgba(139, 26, 43, 0.13); color: #B91C1C; }
      .mas-kpi-ic.blue { background: rgba(37, 99, 235, 0.13); color: #2563EB; }
      .mas-kpi-ic.gold { background: rgba(217, 119, 6, 0.14); color: #D97706; }
      .mas-kpi-ic.emerald { background: rgba(22, 163, 74, 0.14); color: #16A34A; }
      body.dark-mode .mas-kpi-ic.crimson { color: #FCA5A5; }
      body.dark-mode .mas-kpi-ic.blue { color: #93C5FD; }
      body.dark-mode .mas-kpi-ic.gold { color: #FDE68A; }
      body.dark-mode .mas-kpi-ic.emerald { color: #86EFAC; }
      .mas-kpi-val { font-size: 22px; font-weight: 900; color: var(--sh-text); line-height: 1.1; font-variant-numeric: tabular-nums; }
      .mas-kpi-lbl { font-size: 12px; font-weight: 700; color: var(--sh-muted); margin-top: 3px; }

      body.muc-shell-active #ap-command-bar {
        margin: 0 !important;
        padding: 0 !important;
        background: transparent !important;
        border: none !important;
        box-shadow: none !important;
        max-width: 100% !important;
      }
      body.muc-shell-active #ap-command-bar .ap-tools-strip { display: none !important; }
      body.muc-shell-active #ap-global-search {
        background: var(--sh-surface) !important;
        border: 1.5px solid var(--sh-border) !important;
        border-radius: 14px !important;
        padding: 12px 42px 12px 16px !important;
        font-size: 13.5px !important;
        box-shadow: var(--sh-shadow) !important;
      }
      body.muc-shell-active #ap-global-search:focus {
        border-color: var(--sh-primary) !important;
        box-shadow: 0 0 0 3px rgba(139, 26, 43, 0.14) !important;
      }

      #mas-stu-subtabs {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
        background: var(--sh-surface);
        border: 1px solid var(--sh-border);
        border-radius: 14px;
        padding: 8px 10px;
        margin-bottom: 14px;
        box-shadow: var(--sh-shadow);
      }
      .mas-subtab-btn {
        border: 1px solid transparent;
        background: transparent;
        color: var(--sh-muted);
        padding: 8px 14px;
        border-radius: 10px;
        font-size: 12.5px;
        font-weight: 800;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 7px;
        transition: all 0.15s ease;
      }
      .mas-subtab-btn:hover { background: var(--sh-surface-2); color: var(--sh-text); }
      .mas-subtab-btn.active {
        background: var(--sh-primary);
        color: #FFFFFF;
        box-shadow: 0 4px 12px rgba(139, 26, 43, 0.25);
      }

      body.muc-shell-active .admin-main { padding: 0 !important; margin: 0 !important; max-width: 100% !important; }
      body.muc-shell-active #csai-staff-monitor-panel { margin: 0 !important; padding: 0 !important; max-width: 100% !important; }
      body.muc-shell-active .panel,
      body.muc-shell-active .table-filter-bar,
      body.muc-shell-active .table-wrapper {
        background: var(--sh-surface) !important;
        border: 1px solid var(--sh-border) !important;
        border-radius: 16px !important;
        box-shadow: var(--sh-shadow) !important;
      }
      body.muc-shell-active .panel { padding: 18px 20px !important; }
      body.muc-shell-active .panel-title {
        font-size: 15px !important;
        font-weight: 900 !important;
        padding-bottom: 10px !important;
        margin-bottom: 14px !important;
        border-bottom: 1px solid var(--sh-border) !important;
      }
      body.muc-shell-active input[type="text"],
      body.muc-shell-active input[type="email"],
      body.muc-shell-active input[type="password"],
      body.muc-shell-active input[type="number"],
      body.muc-shell-active input[type="search"],
      body.muc-shell-active select,
      body.muc-shell-active textarea {
        border-radius: 10px !important;
        border: 1.5px solid var(--sh-border) !important;
      }
      body.muc-shell-active input:focus,
      body.muc-shell-active select:focus,
      body.muc-shell-active textarea:focus {
        border-color: var(--sh-primary) !important;
        outline: none !important;
        box-shadow: 0 0 0 3px rgba(139, 26, 43, 0.14) !important;
      }
      body.muc-shell-active table th { font-size: 12.5px !important; font-weight: 800 !important; padding: 11px 12px !important; }
      body.muc-shell-active table td { padding: 10px 12px !important; vertical-align: middle !important; }
      body.muc-shell-active .btn-submit {
        border-radius: 11px !important;
        font-weight: 800 !important;
        padding: 10px 18px !important;
        box-shadow: 0 4px 12px rgba(122, 12, 22, 0.22);
      }

      #mas-backdrop {
        display: none;
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.62);
        backdrop-filter: blur(3px);
        z-index: 1150;
      }
      #mas-backdrop.open { display: block; }

      @media (max-width: 1080px) {
        #mas-kpi-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      @media (max-width: 920px) {
        #muc-as-sidebar { transform: translateX(105%); }
        html[dir="ltr"] #muc-as-sidebar { transform: translateX(-105%); }
        #muc-as-sidebar.open { transform: translateX(0) !important; }
        #muc-as-workspace { margin-inline-start: 0 !important; }
        #mas-menu-toggle { display: inline-flex !important; }
        #muc-as-topbar { padding: 10px 14px; }
        #muc-as-content { padding: 14px 12px 28px; }
      }
      @media (max-width: 540px) {
        #mas-kpi-strip { grid-template-columns: 1fr 1fr; gap: 10px; }
        .mas-kpi-card { padding: 12px; gap: 9px; }
        .mas-kpi-val { font-size: 18px; }
      }
    `;
    document.head.appendChild(st);
  }

  function decodeJwtPayload(token) {
    try {
      const p = token.split(".")[1];
      if (!p) return null;
      return JSON.parse(atob(p.replace(/-/g, "+").replace(/_/g, "/")));
    } catch { return null; }
  }

  async function refreshKpis() {
    window.MUC_SHELL_REFRESH_KPIS = refreshKpis;
    const jwt = getJwt();
    if (!jwt) return;
    try {
      const res = await fetch("/api/admin/overview", { headers: { Authorization: "Bearer " + jwt } });
      if (!res.ok) return;
      const d = await res.json();
      const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = Number(val || 0).toLocaleString(); };
      setTxt("mas-kpi-stu", (d.students || []).length);
      setTxt("mas-kpi-crs", (d.courses || []).length);
      setTxt("mas-kpi-stf", (d.staff || []).length);
      setTxt("mas-kpi-dev", (d.locks || []).length);
    } catch {}
  }

  function setupStudentSubTabs() {
    const tabStu = document.getElementById("tab-students");
    if (!tabStu || document.getElementById("mas-stu-subtabs")) return;
    const grid = tabStu.querySelector(".layout-grid");
    if (!grid) return;

    const sideForms = grid.querySelector(".admin-side-forms");
    const panels = sideForms ? Array.from(sideForms.children).filter((el) => el.classList.contains("panel")) : [];
    const tableBlocks = Array.from(grid.children).filter((el) => el !== sideForms);

    const bar = document.createElement("div");
    bar.id = "mas-stu-subtabs";
    bar.innerHTML = `
      <button type="button" class="mas-subtab-btn active" data-st="table"><i class="fa-solid fa-table-list"></i> ${L("\u062c\u062f\u0648\u0644 \u0627\u0644\u0637\u0644\u0627\u0628 \u0627\u0644\u0645\u0633\u062c\u0644\u064a\u0646", "Registered Students")}</button>
      <button type="button" class="mas-subtab-btn" data-st="excel"><i class="fa-solid fa-file-excel"></i> ${L("\u0627\u0644\u0627\u0633\u062a\u064a\u0631\u0627\u062f \u0627\u0644\u0630\u0643\u064a (Excel)", "Smart Excel Import")}</button>
      <button type="button" class="mas-subtab-btn" data-st="single"><i class="fa-solid fa-user-plus"></i> ${L("\u0642\u064a\u062f \u0637\u0627\u0644\u0628 \u0641\u0631\u062f\u064a", "Enroll Student")}</button>
      <button type="button" class="mas-subtab-btn" data-st="groups"><i class="fa-solid fa-layer-group"></i> ${L("\u0627\u0644\u0633\u0643\u0627\u0634\u0646 \u0648\u0627\u0644\u0645\u062c\u0645\u0648\u0639\u0627\u062a", "Sections & Groups")}</button>
      <button type="button" class="mas-subtab-btn" data-st="all"><i class="fa-solid fa-grip"></i> ${L("\u0639\u0631\u0636 \u0627\u0644\u0643\u0644", "Show All")}</button>
    `;
    tabStu.insertBefore(bar, grid);

    function applySubTab(mode) {
      bar.querySelectorAll(".mas-subtab-btn").forEach((b) => b.classList.toggle("active", b.dataset.st === mode));
      if (mode === "all") {
        if (sideForms) sideForms.style.display = "flex";
        panels.forEach((p) => { p.style.display = ""; });
        tableBlocks.forEach((t) => { t.style.display = ""; });
        return;
      }
      if (mode === "table") {
        if (sideForms) sideForms.style.display = "none";
        tableBlocks.forEach((t) => { t.style.display = ""; });
        return;
      }
      tableBlocks.forEach((t) => { t.style.display = "none"; });
      if (sideForms) sideForms.style.display = "flex";
      panels.forEach((p, idx) => {
        if (mode === "excel") p.style.display = idx === 0 ? "" : "none";
        else if (mode === "single") p.style.display = idx === 1 ? "" : "none";
        else if (mode === "groups") p.style.display = idx >= 2 ? "" : "none";
      });
    }

    bar.querySelectorAll(".mas-subtab-btn").forEach((b) => {
      b.onclick = () => applySubTab(b.dataset.st);
    });
    applySubTab("table");
  }

  function setHeaderMeta(tabId) {
    const meta = VIEW_META[tabId] || VIEW_META["tab-students"];
    const tEl = document.getElementById("mas-view-title");
    const dEl = document.getElementById("mas-view-desc");
    if (tEl) tEl.textContent = L(meta.title[0], meta.title[1]);
    if (dEl) dEl.textContent = L(meta.desc[0], meta.desc[1]);
  }

  function mountEnterpriseShell() {
    const appView = document.getElementById("admin-app-view");
    if (!appView || appView.classList.contains("d-none")) return;
    if (document.getElementById("muc-admin-app-shell")) {
      syncUserCard();
      return;
    }

    injectShellStyles();
    document.body.classList.add("muc-shell-active");

    const mainEl = appView.querySelector(".admin-main");
    if (!mainEl) return;

    const shell = document.createElement("div");
    shell.id = "muc-admin-app-shell";

    const backdrop = document.createElement("div");
    backdrop.id = "mas-backdrop";

    const sidebar = document.createElement("aside");
    sidebar.id = "muc-as-sidebar";
    sidebar.innerHTML = `
      <div class="mas-brand">
        <img src="./assets/images/logo.jpg" alt="MUC" />
        <div>
          <div class="mas-brand-t">${L("\u0643\u0644\u064a\u0629 \u0627\u0644\u062d\u0627\u0633\u0628\u0627\u062a \u0648\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064a", "Faculty of Computers & AI")}</div>
          <div class="mas-brand-s">${L("\u0645\u0631\u0643\u0632 \u0627\u0644\u0642\u064a\u0627\u062f\u0629 \u0627\u0644\u0623\u0643\u0627\u062f\u064a\u0645\u064a\u0629 \u2014 \u062c\u0627\u0645\u0639\u0629 \u0645\u0627\u064a\u0648", "Academic Command Center")}</div>
        </div>
      </div>

      <div class="mas-user-card">
        <div class="mas-avatar" id="mas-avatar-ic"><i class="fa-solid fa-crown"></i></div>
        <div class="mas-user-info">
          <span class="mas-role-pill" id="mas-role-pill">${L("\u0645\u0634\u0631\u0641 \u0639\u0627\u0645", "Super Admin")}</span>
          <div class="mas-user-email" id="mas-user-email">...</div>
        </div>
      </div>

      <nav class="mas-nav-scroll">
        <div class="mas-grp-lbl">${L("\u0627\u0644\u0639\u0645\u0644\u064a\u0627\u062a \u0627\u0644\u0623\u0633\u0627\u0633\u064a\u0629", "Core Operations")}</div>
        <button type="button" class="mas-nav-btn active" data-nav-tab="tab-students"><i class="fa-solid fa-users"></i><span>${L("\u0625\u062f\u0627\u0631\u0629 \u0648\u0642\u064a\u062f \u0627\u0644\u0637\u0644\u0627\u0628", "Students & Enrollment")}</span></button>
        <button type="button" class="mas-nav-btn" data-nav-tab="tab-courses"><i class="fa-solid fa-book-bookmark"></i><span>${L("\u0627\u0644\u0645\u0642\u0631\u0631\u0627\u062a \u0648\u0627\u0644\u0633\u0643\u0627\u0634\u0646", "Courses & Sections")}</span></button>
        <button type="button" class="mas-nav-btn" data-nav-tab="tab-doctors"><i class="fa-solid fa-user-tie"></i><span>${L("\u0627\u0644\u062f\u0643\u0627\u062a\u0631\u0629 \u0648\u0627\u0644\u0645\u0639\u064a\u062f\u064a\u0646", "Faculty & Staff")}</span></button>

        <div class="mas-grp-lbl">${L("\u0627\u0644\u0623\u0645\u0627\u0646 \u0648\u0627\u0644\u0645\u0631\u0627\u0642\u0628\u0629", "Security & Control")}</div>
        <button type="button" class="mas-nav-btn" data-nav-tab="tab-devices"><i class="fa-solid fa-mobile-screen-button"></i><span>${L("\u0627\u0644\u0647\u0648\u0627\u062a\u0641 \u0648\u0641\u0643 \u0627\u0644\u0642\u0641\u0644", "Bound Devices")}</span></button>
        <button type="button" class="mas-nav-btn" data-nav-tab="tab-monitor"><i class="fa-solid fa-eye"></i><span>${L("\u0645\u0631\u0627\u0642\u0628\u0629 \u0647\u064a\u0626\u0629 \u0627\u0644\u062a\u062f\u0631\u064a\u0633", "Staff Monitor")}</span></button>
        <button type="button" class="mas-nav-btn" data-cmd="ap-btn-audit"><i class="fa-solid fa-clipboard-list"></i><span>${L("\u0633\u062c\u0644 \u0627\u0644\u062a\u062f\u0642\u064a\u0642 \u0627\u0644\u0623\u0645\u0646\u064a", "Security Audit Log")}</span></button>

        <div class="mas-grp-lbl">${L("\u0627\u0644\u062a\u062d\u0644\u064a\u0644\u0627\u062a \u0648\u0627\u0644\u0646\u0638\u0627\u0645", "Analytics & System")}</div>
        <button type="button" class="mas-nav-btn" data-nav-tab="tab-analytics"><i class="fa-solid fa-chart-line"></i><span>${L("\u0625\u062d\u0635\u0627\u0626\u064a\u0627\u062a \u0627\u0644\u0645\u0646\u0638\u0648\u0645\u0629", "System Analytics")}</span></button>
        <button type="button" class="mas-nav-btn" data-nav-tab="tab-quota"><i class="fa-solid fa-gauge-high"></i><span>${L("\u0633\u0639\u0629 \u0648\u0645\u0648\u0627\u0631\u062f \u0627\u0644\u0633\u064a\u0631\u0641\u0631", "Server Quotas")}</span></button>

        <div class="mas-grp-lbl">${L("\u0623\u062f\u0648\u0627\u062a \u0627\u0644\u0642\u064a\u0627\u062f\u0629 \u0627\u0644\u0633\u0631\u064a\u0639\u0629", "Command Tools")}</div>
        <button type="button" class="mas-nav-btn cmd-primary" data-cmd="ap-btn-new-staff"><i class="fa-solid fa-user-plus"></i><span>${L("\u0625\u0636\u0627\u0641\u0629 \u062f\u0643\u062a\u0648\u0631 / \u0645\u0639\u064a\u062f / \u0645\u0646\u0633\u0642", "Add Staff / Coord")}</span></button>
        <button type="button" class="mas-nav-btn" data-cmd="ap-btn-staff-center"><i class="fa-solid fa-sliders"></i><span>${L("\u0627\u0644\u0635\u0644\u0627\u062d\u064a\u0627\u062a \u0648\u0627\u0644\u0628\u0627\u0633\u0648\u0631\u062f\u0627\u062a", "Staff Permissions")}</span></button>
        <button type="button" class="mas-nav-btn" data-cmd="ap-btn-bulk-stu"><i class="fa-solid fa-broom"></i><span>${L("\u0625\u062f\u0627\u0631\u0629 \u062c\u0645\u0627\u0639\u064a\u0629 \u0644\u0644\u0637\u0644\u0627\u0628", "Bulk Students/Devices")}</span></button>
        <button type="button" class="mas-nav-btn" data-cmd="ap-btn-course-tools"><i class="fa-solid fa-clone"></i><span>${L("\u0627\u0633\u062a\u0646\u0633\u0627\u062e \u0648\u062a\u0635\u0641\u064a\u0631 \u0627\u0644\u0645\u0642\u0631\u0631\u0627\u062a", "Clone & Reset Courses")}</span></button>
        <button type="button" class="mas-nav-btn" data-cmd="btn-export-backup"><i class="fa-solid fa-cloud-arrow-down"></i><span>${L("\u0646\u0633\u062e\u0629 \u0627\u062d\u062a\u064a\u0627\u0637\u064a\u0629 (JSON)", "Cloud Backup (JSON)")}</span></button>
      </nav>
    `;

    const workspace = document.createElement("div");
    workspace.id = "muc-as-workspace";

    const topbar = document.createElement("header");
    topbar.id = "muc-as-topbar";
    topbar.innerHTML = `
      <div class="mas-top-left">
        <button type="button" id="mas-menu-toggle" aria-label="Menu"><i class="fa-solid fa-bars"></i></button>
        <div>
          <div id="mas-view-title">${L("\u0625\u062f\u0627\u0631\u0629 \u0648\u0642\u064a\u062f \u0627\u0644\u0637\u0644\u0627\u0628", "Students & Enrollment")}</div>
          <div id="mas-view-desc">${L("\u0627\u0633\u062a\u0639\u0631\u0627\u0636 \u0633\u062c\u0644\u0627\u062a \u0627\u0644\u0637\u0644\u0627\u0628\u060c \u0627\u0644\u0627\u0633\u062a\u064a\u0631\u0627\u062f \u0627\u0644\u062c\u0645\u0627\u0639\u064a \u0645\u0646 Excel\u060c \u0648\u0642\u064a\u062f \u0627\u0644\u0645\u0642\u0631\u0631\u0627\u062a \u0648\u062a\u0648\u0632\u064a\u0639 \u0627\u0644\u0633\u0643\u0627\u0634\u0646", "Manage student records, smart Excel import, enrollment & sections")}</div>
        </div>
      </div>
      <div class="mas-top-right" id="mas-top-actions"></div>
    `;

    const content = document.createElement("div");
    content.id = "muc-as-content";

    const kpiStrip = document.createElement("section");
    kpiStrip.id = "mas-kpi-strip";
    kpiStrip.innerHTML = `
      <div class="mas-kpi-card" data-jump="tab-students">
        <div class="mas-kpi-ic crimson"><i class="fa-solid fa-user-graduate"></i></div>
        <div><div class="mas-kpi-val" id="mas-kpi-stu">-</div><div class="mas-kpi-lbl">${L("\u0625\u062c\u0645\u0627\u0644\u064a \u0627\u0644\u0637\u0644\u0627\u0628 \u0627\u0644\u0645\u0642\u064a\u0651\u062f\u064a\u0646", "Total Students")}</div></div>
      </div>
      <div class="mas-kpi-card" data-jump="tab-courses">
        <div class="mas-kpi-ic blue"><i class="fa-solid fa-book-open"></i></div>
        <div><div class="mas-kpi-val" id="mas-kpi-crs">-</div><div class="mas-kpi-lbl">${L("\u0627\u0644\u0645\u0642\u0631\u0631\u0627\u062a \u0627\u0644\u062f\u0631\u0627\u0633\u064a\u0629", "Active Courses")}</div></div>
      </div>
      <div class="mas-kpi-card" data-jump="tab-doctors">
        <div class="mas-kpi-ic gold"><i class="fa-solid fa-chalkboard-user"></i></div>
        <div><div class="mas-kpi-val" id="mas-kpi-stf">-</div><div class="mas-kpi-lbl">${L("\u0647\u064a\u0626\u0629 \u0627\u0644\u062a\u062f\u0631\u064a\u0633 \u0648\u0627\u0644\u0645\u0646\u0633\u0642\u064a\u0646", "Faculty & Staff")}</div></div>
      </div>
      <div class="mas-kpi-card" data-jump="tab-devices">
        <div class="mas-kpi-ic emerald"><i class="fa-solid fa-mobile-screen"></i></div>
        <div><div class="mas-kpi-val" id="mas-kpi-dev">-</div><div class="mas-kpi-lbl">${L("\u0627\u0644\u0647\u0648\u0627\u062a\u0641 \u0627\u0644\u0645\u0631\u0628\u0648\u0637\u0629", "Bound Devices")}</div></div>
      </div>
    `;

    content.appendChild(kpiStrip);

    const existingCmdBar = document.getElementById("ap-command-bar");
    if (existingCmdBar) content.appendChild(existingCmdBar);

    mainEl.parentNode.insertBefore(shell, mainEl);
    content.appendChild(mainEl);

    workspace.appendChild(topbar);
    workspace.appendChild(content);
    shell.appendChild(backdrop);
    shell.appendChild(sidebar);
    shell.appendChild(workspace);

    const topRight = document.getElementById("mas-top-actions");
    for (const id of ["btn-theme-toggle", "btn-lang-toggle", "btn-logout"]) {
      const b = document.getElementById(id);
      if (b) topRight.appendChild(b);
    }

    const closeDrawer = () => {
      sidebar.classList.remove("open");
      backdrop.classList.remove("open");
    };
    document.getElementById("mas-menu-toggle").onclick = () => {
      sidebar.classList.toggle("open");
      backdrop.classList.toggle("open");
    };
    backdrop.onclick = closeDrawer;

    function switchSidebarTab(tabId) {
      sidebar.querySelectorAll(".mas-nav-btn[data-nav-tab]").forEach((b) => {
        b.classList.toggle("active", b.dataset.navTab === tabId);
      });
      setHeaderMeta(tabId);
      closeDrawer();

      if (tabId === "tab-monitor") {
        const mBtn = document.getElementById("csai-staff-monitor-tab-btn");
        if (mBtn) mBtn.click();
        return;
      }

      const nativeBtn = document.querySelector(`.tabs-header .tab-btn[data-tab="${tabId}"]`);
      if (nativeBtn) nativeBtn.click();
    }

    sidebar.querySelectorAll(".mas-nav-btn[data-nav-tab]").forEach((btn) => {
      btn.onclick = () => switchSidebarTab(btn.dataset.navTab);
    });

    sidebar.querySelectorAll(".mas-nav-btn[data-cmd]").forEach((btn) => {
      btn.onclick = () => {
        closeDrawer();
        const target = document.getElementById(btn.dataset.cmd);
        if (target) target.click();
      };
    });

    kpiStrip.querySelectorAll(".mas-kpi-card[data-jump]").forEach((card) => {
      card.onclick = () => switchSidebarTab(card.dataset.jump);
    });

    setupStudentSubTabs();
    syncUserCard();
    refreshKpis();

    const placeCmdBar = () => {
      const cmdBar = document.getElementById("ap-command-bar");
      if (cmdBar && cmdBar.parentNode !== content) {
        content.insertBefore(cmdBar, mainEl);
      }
      syncUserCard();
    };
    const lateObs = new MutationObserver(() => {
      const cmdBar = document.getElementById("ap-command-bar");
      if (cmdBar && cmdBar.parentNode !== content) {
        content.insertBefore(cmdBar, mainEl);
        lateObs.disconnect();
      }
    });
    lateObs.observe(appView, { childList: true });
    setTimeout(placeCmdBar, 350);
    setTimeout(placeCmdBar, 1200);
    setTimeout(() => lateObs.disconnect(), 5000);
  }

  function syncUserCard() {
    const jwt = getJwt();
    const payload = decodeJwtPayload(jwt);
    const emailEl = document.getElementById("mas-user-email");
    const roleEl = document.getElementById("mas-role-pill");
    const avEl = document.getElementById("mas-avatar-ic");
    const rawLbl = (document.getElementById("admin-user-label")?.textContent || "").trim();
    const nextEmail = (payload && payload.email) || rawLbl || "admin@muc.edu.eg";
    if (emailEl && emailEl.textContent !== nextEmail) emailEl.textContent = nextEmail;
    const isCoord = Boolean(payload && String(payload.role || "").toLowerCase() === "coordinator");
    const nextRole = isCoord ? L("\u0645\u0646\u0633\u0642 \u0627\u0644\u0645\u0646\u0638\u0648\u0645\u0629", "Coordinator") : L("\u0645\u0634\u0631\u0641 \u0639\u0627\u0645", "Super Admin");
    if (roleEl && roleEl.textContent !== nextRole) roleEl.textContent = nextRole;
    const iconKey = isCoord ? "bolt" : "crown";
    if (avEl && avEl.dataset.iconKey !== iconKey) {
      avEl.dataset.iconKey = iconKey;
      avEl.innerHTML = isCoord ? '<i class="fa-solid fa-bolt"></i>' : '<i class="fa-solid fa-crown"></i>';
    }
  }

  const bootWatch = new MutationObserver(() => mountEnterpriseShell());
  const start = () => {
    const appView = document.getElementById("admin-app-view");
    if (!appView) return;
    bootWatch.observe(appView, { attributes: true, attributeFilter: ["class"] });
    mountEnterpriseShell();
    setTimeout(mountEnterpriseShell, 600);
    setTimeout(refreshKpis, 1400);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
