// MUC CSAI Coordinator & Super-Admin Command Center (v17.0)
(function () {
  if (!document.getElementById("admin-app-view")) return;

  const API = "";
  let ovCache = null;
  let callerRole = "admin";

  const getJwt = () => localStorage.getItem("muc_csai_jwt") || sessionStorage.getItem("muc_csai_jwt") || "";
  const authHdrs = () => ({ "Content-Type": "application/json", ...(getJwt() ? { Authorization: `Bearer ${getJwt()}` } : {}) });
  const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const isEn = () => (document.documentElement.lang || localStorage.getItem("muc_lang") || "ar").toLowerCase().startsWith("en");
  const L = (ar, en) => (isEn() ? en : ar);

  function fmtDate(ms) {
    if (!ms) return "—";
    try { return new Date(Number(ms)).toLocaleString(isEn() ? "en-US" : "ar-EG", { dateStyle: "short", timeStyle: "short" }); }
    catch { return "—"; }
  }

  function genSecurePassword() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
    let p = "Muc@";
    for (let i = 0; i < 6; i++) p += chars[Math.floor(Math.random() * chars.length)];
    return p;
  }

  function toast(msg, type = "ok") {
    let wrap = document.getElementById("ap-toast-wrap");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.id = "ap-toast-wrap";
      wrap.style.cssText = "position:fixed;bottom:22px;inset-inline-end:22px;z-index:100020;display:flex;flex-direction:column;gap:8px;max-width:390px;";
      document.body.appendChild(wrap);
    }
    const bg = type === "err" ? "#991b1b" : type === "info" ? "#0369a1" : "#15803d";
    const el = document.createElement("div");
    el.style.cssText = `background:${bg};color:#fff;padding:12px 16px;border-radius:12px;font-size:13px;font-weight:800;box-shadow:0 12px 32px rgba(0,0,0,0.34);`;
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => { el.style.opacity = "0"; el.style.transition = "opacity 0.25s"; setTimeout(() => el.remove(), 260); }, 3600);
  }

  async function apiCall(path, opts = {}) {
    const res = await fetch(API + path, { ...opts, headers: { ...authHdrs(), ...(opts.headers || {}) } });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || data.message || `Server error (${res.status})`);
    return data;
  }

  async function loadOverview(force = false) {
    if (ovCache && !force) return ovCache;
    const data = await apiCall("/api/admin/overview");
    ovCache = data;
    callerRole = data.callerRole || "admin";
    updateRoleBadge();
    return data;
  }

  function injectStyles() {
    if (document.getElementById("csai-admin-pro-style")) return;
    const st = document.createElement("style");
    st.id = "csai-admin-pro-style";
    st.textContent = `
      /* ===== Flagship Obsidian Dark + Crimson Light Overhaul for Admin Portal (Matches Doctor Portal v16.7) ===== */
      body.dark-mode, body.theme-dark {
        --bg-body: #0E1014 !important;
        --bg-card: #15181E !important;
        --bg-table-zebra: #1B1F27 !important;
        --input-bg: #11141A !important;
        --border: #262B36 !important;
        --text-main: #EEF1F6 !important;
        --text-sub: #9AA3B2 !important;
        --muc-primary: #B21E30 !important;
        background: #0E1014 !important;
        color: #EEF1F6 !important;
        color-scheme: dark;
      }
      .admin-topbar {
        background: linear-gradient(135deg, #680B14 0%, #8B1320 55%, #4F0810 100%) !important;
        border-bottom: 2px solid rgba(212, 168, 83, 0.42) !important;
        padding: 10px 20px !important;
        box-shadow: 0 6px 22px rgba(0, 0, 0, 0.22) !important;
      }
      body.dark-mode .admin-topbar, body.theme-dark .admin-topbar {
        background: linear-gradient(135deg, #43080F 0%, #5D0D17 55%, #34060B 100%) !important;
      }
      body.dark-mode .tabs-header, body.theme-dark .tabs-header {
        background: #15181E !important;
        border-bottom-color: #262B36 !important;
      }
      body.dark-mode .tab-btn, body.theme-dark .tab-btn {
        background: #1B1F27 !important;
        border-color: #2A303D !important;
        color: #B4BDCC !important;
      }
      body.dark-mode .tab-btn.active, body.theme-dark .tab-btn.active {
        background: linear-gradient(135deg, #9B1728 0%, #78101E 100%) !important;
        border-color: rgba(223, 181, 98, 0.35) !important;
        color: #fff !important;
      }
      body.dark-mode .panel, body.theme-dark .panel,
      body.dark-mode .auth-card, body.theme-dark .auth-card {
        background: #15181E !important;
        border-color: #262B36 !important;
        color: #EEF1F6 !important;
        box-shadow: 0 8px 26px rgba(0, 0, 0, 0.30) !important;
      }
      body.dark-mode .form-control, body.theme-dark .form-control,
      body.dark-mode input, body.dark-mode select, body.dark-mode textarea {
        background: #11141A !important;
        color: #F3F6FA !important;
        border-color: #303848 !important;
      }
      body.dark-mode table th, body.theme-dark table th {
        background: #13161C !important;
        color: #E5E9F2 !important;
        border-color: #262B36 !important;
      }
      body.dark-mode table td, body.theme-dark table td {
        border-color: #222733 !important;
        color: #EEF1F6 !important;
      }
      body.dark-mode .dept-selector-wrap { display: none !important; }
      .dept-selector-wrap { display: none !important; }

      /* Role Badge */
      .ap-role-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 11px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 800;
        background: rgba(243, 210, 133, 0.2);
        border: 1px solid rgba(243, 210, 133, 0.5);
        color: #fde68a;
        white-space: nowrap;
      }

      /* Global Command Bar & Power Strip */
      #ap-command-bar {
        max-width: 100%;
        padding: 14px 20px 10px;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .ap-search-row {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }
      .ap-search-box {
        position: relative;
        flex: 1;
        min-width: 260px;
      }
      .ap-search-box input {
        width: 100%;
        box-sizing: border-box;
        height: 44px;
        padding: 0 42px 0 16px;
        border-radius: 13px;
        border: 1.5px solid var(--border, #cbd5e1);
        background: var(--bg-card, #ffffff);
        color: var(--text-main, #0f172a);
        font-family: inherit;
        font-size: 13.5px;
        font-weight: 700;
        transition: border-color 0.16s, box-shadow 0.16s;
      }
      .ap-search-box input:focus {
        outline: none;
        border-color: #8b1320;
        box-shadow: 0 0 0 3px rgba(139, 19, 32, 0.14);
      }
      .ap-search-ic {
        position: absolute;
        top: 50%;
        inset-inline-start: 14px;
        transform: translateY(-50%);
        color: #8b1320;
        font-size: 15px;
        pointer-events: none;
      }
      body.dark-mode .ap-search-ic { color: #E57A87; }
      #ap-search-results {
        position: absolute;
        top: 48px;
        inset-inline: 0;
        z-index: 2500;
        background: var(--bg-card, #ffffff);
        border: 1px solid var(--border, #cbd5e1);
        border-radius: 14px;
        box-shadow: 0 22px 54px rgba(0, 0, 0, 0.34);
        max-height: 360px;
        overflow-y: auto;
        display: none;
        padding: 8px;
      }
      .ap-sr-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 9px 12px;
        border-radius: 10px;
        cursor: pointer;
        border: none;
        width: 100%;
        text-align: start;
        background: transparent;
        color: var(--text-main, #0f172a);
        font-family: inherit;
      }
      .ap-sr-item:hover { background: rgba(139, 19, 32, 0.1); }
      .ap-sr-tag {
        font-size: 10.5px;
        font-weight: 800;
        padding: 2px 8px;
        border-radius: 999px;
        white-space: nowrap;
      }
      .ap-sr-tag.stu { background: rgba(2, 132, 199, 0.14); color: #0284c7; }
      .ap-sr-tag.doc { background: rgba(139, 19, 32, 0.14); color: #9b1728; }
      .ap-sr-tag.crs { background: rgba(22, 163, 74, 0.14); color: #15803d; }
      body.dark-mode .ap-sr-tag.stu { color: #7DD3FC; }
      body.dark-mode .ap-sr-tag.doc { color: #FDA4AF; }
      body.dark-mode .ap-sr-tag.crs { color: #86EFAC; }

      .ap-tools-strip {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .ap-tool-btn {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 9px 14px;
        border-radius: 11px;
        border: 1px solid var(--border, #cbd5e1);
        background: var(--bg-card, #ffffff);
        color: var(--text-main, #0f172a);
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 800;
        cursor: pointer;
        transition: all 0.15s ease;
      }
      .ap-tool-btn:hover { border-color: #8b1320; transform: translateY(-1px); }
      .ap-tool-btn.primary {
        background: linear-gradient(135deg, #8b1320 0%, #680b14 100%);
        border-color: transparent;
        color: #ffffff;
        box-shadow: 0 5px 14px rgba(139, 19, 32, 0.25);
      }
      body.dark-mode .ap-tool-btn {
        background: #1B1F27;
        border-color: #2A303D;
        color: #EEF1F6;
      }
      body.dark-mode .ap-tool-btn:hover { background: #232834; border-color: #DFB562; }

      /* Clean Modal Backdrop */
      .ap-modal-bg {
        position: fixed;
        inset: 0;
        z-index: 99990;
        background: rgba(10, 12, 16, 0.76);
        backdrop-filter: blur(6px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
      }
      .ap-modal {
        background: var(--bg-card, #ffffff);
        color: var(--text-main, #0f172a);
        border: 1px solid var(--border, #e2e8f0);
        border-radius: 20px;
        width: 100%;
        max-width: 780px;
        max-height: 88vh;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        box-shadow: 0 28px 72px rgba(0, 0, 0, 0.5);
      }
      body.dark-mode .ap-modal { background: #15181E; border-color: #2A303D; color: #EEF1F6; }
      .ap-modal-head {
        padding: 16px 20px;
        border-bottom: 1px solid var(--border, #e2e8f0);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      .ap-modal-head h3 { margin: 0; font-size: 16px; font-weight: 900; }
      .ap-modal-body { padding: 16px 20px; overflow-y: auto; flex: 1 1 auto; }
      .ap-modal-foot {
        padding: 12px 20px;
        border-top: 1px solid var(--border, #e2e8f0);
        display: flex;
        justify-content: flex-end;
        gap: 8px;
      }
      .ap-btn {
        padding: 8px 14px;
        border-radius: 9px;
        border: 1px solid var(--border, #cbd5e1);
        background: var(--bg-table-zebra, #f8fafc);
        color: var(--text-main, #0f172a);
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 800;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .ap-btn.primary { background: #8b1320; border-color: #8b1320; color: #fff; }
      .ap-btn.ok { background: #15803d; border-color: #15803d; color: #fff; }
      .ap-btn.danger { background: rgba(220, 38, 38, 0.14); border-color: rgba(220, 38, 38, 0.35); color: #dc2626; }
      body.dark-mode .ap-btn { background: #222732; border-color: #323949; color: #EEF1F6; }
      body.dark-mode .ap-btn.danger { background: rgba(239, 68, 68, 0.16); color: #FCA5A5; }
      .ap-tbl { width: 100%; border-collapse: collapse; font-size: 12.5px; }
      .ap-tbl th, .ap-tbl td { padding: 9px 10px; border-bottom: 1px solid var(--border, #e2e8f0); text-align: start; }
      .ap-tbl th { font-weight: 800; font-size: 12px; opacity: 0.85; }
      .ap-check-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 8px; max-height: 240px; overflow-y: auto; padding: 8px; border: 1px solid var(--border, #e2e8f0); border-radius: 10px; }
      .ap-check-item { display: flex; align-items: center; gap: 8px; padding: 7px 10px; border-radius: 8px; background: var(--bg-table-zebra, #f8fafc); cursor: pointer; font-size: 12.5px; font-weight: 700; }
      body.dark-mode .ap-check-item { background: #1D212B; }
    `;
    document.head.appendChild(st);
  }

  function openModal({ title, bodyHtml, maxWidth = 780, footHtml = "" }) {
    document.querySelector(".ap-modal-bg")?.remove();
    const bg = document.createElement("div");
    bg.className = "ap-modal-bg";
    bg.dir = isEn() ? "ltr" : "rtl";
    bg.innerHTML = `
      <div class="ap-modal" style="max-width:${maxWidth}px;">
        <div class="ap-modal-head">
          <h3>${title}</h3>
          <button type="button" class="ap-btn" id="ap-m-close" style="padding:5px 10px;">✕</button>
        </div>
        <div class="ap-modal-body">${bodyHtml}</div>
        ${footHtml ? `<div class="ap-modal-foot">${footHtml}</div>` : ""}
      </div>`;
    document.body.appendChild(bg);
    const close = () => bg.remove();
    bg.querySelector("#ap-m-close").onclick = close;
    bg.onclick = (e) => { if (e.target === bg) close(); };
    return { bg, body: bg.querySelector(".ap-modal-body"), close };
  }

  function openTypedConfirm({ title, message, expectedWord, confirmLabel, onConfirm }) {
    const { body, close } = openModal({
      title: `🛡️ ${title}`,
      maxWidth: 460,
      bodyHtml: `
        <p style="margin:0 0 12px;font-size:13.5px;line-height:1.7;">${message}</p>
        <div style="background:rgba(220,38,38,0.1);border:1px solid rgba(220,38,38,0.3);border-radius:10px;padding:10px 12px;margin-bottom:12px;font-size:12.5px;font-weight:800;">
          ${L(`للتأكيد النهائي اكتب الكلمة التالية بالضبط:`, `Type exact confirmation word:`)} <code style="font-size:13.5px;padding:2px 7px;border-radius:6px;background:rgba(0,0,0,0.12);direction:ltr;display:inline-block;">${esc(expectedWord)}</code>
        </div>
        <input id="ap-tc-inp" type="text" dir="ltr" placeholder="${esc(expectedWord)}" style="width:100%;box-sizing:border-box;padding:10px 12px;border-radius:9px;border:1.5px solid var(--border,#cbd5e1);font-weight:800;margin-bottom:14px;" />
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" id="ap-tc-cancel" class="ap-btn">${L("إلغاء", "Cancel")}</button>
          <button type="button" id="ap-tc-go" class="ap-btn danger" disabled>${esc(confirmLabel || L("تأكيد التنفيذ", "Confirm"))}</button>
        </div>`
    });
    const inp = body.querySelector("#ap-tc-inp");
    const go = body.querySelector("#ap-tc-go");
    body.querySelector("#ap-tc-cancel").onclick = close;
    inp.oninput = () => {
      go.disabled = inp.value.trim().toUpperCase() !== String(expectedWord).trim().toUpperCase();
    };
    go.onclick = async () => {
      go.disabled = true;
      go.textContent = L("جاري التنفيذ...", "Working...");
      try {
        await onConfirm();
        close();
      } catch (e) {
        toast(e.message, "err");
        go.disabled = false;
        go.textContent = confirmLabel || L("تأكيد التنفيذ", "Confirm");
      }
    };
    inp.focus();
  }

  // ===== 1) Create Staff Modal (Doctor / TA / Coordinator + Auto Password + WhatsApp Card) =====
  async function openCreateStaffModal() {
    const ov = await loadOverview(true);
    const pwd = genSecurePassword();
    const isSuper = callerRole === "admin";
    const { body, close } = openModal({
      title: L("➕ إنشاء حساب جديد (دكتور / معيد / منسق)", "➕ Create Staff Account"),
      maxWidth: 620,
      bodyHtml: `
        <div style="display:grid;gap:12px;">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div>
              <label style="display:block;font-size:12px;font-weight:800;margin-bottom:4px;">${L("الاسم الكامل *", "Full Name *")}</label>
              <input id="ap-cs-name" type="text" placeholder="${L("مثال: د. محمد علي", "e.g. Dr. Mohamed Ali")}" style="width:100%;box-sizing:border-box;padding:9px 11px;border-radius:9px;border:1.5px solid var(--border,#cbd5e1);" />
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:800;margin-bottom:4px;">${L("الصفة الوظيفية *", "Role *")}</label>
              <select id="ap-cs-role" style="width:100%;padding:9px 11px;border-radius:9px;border:1.5px solid var(--border,#cbd5e1);font-weight:700;">
                <option value="doctor">${L("دكتور مادة (Doctor)", "Faculty Doctor")}</option>
                <option value="ta">${L("معيد / مدرس مساعد (TA)", "Teaching Assistant")}</option>
                ${isSuper ? `<option value="coordinator">${L("⚡ منسق المنظومة (Coordinator — صلاحيات إدارة يومية)", "⚡ System Coordinator (Daily Admin)")}</option>` : ""}
              </select>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div>
              <label style="display:block;font-size:12px;font-weight:800;margin-bottom:4px;">${L("البريد الجامعي *", "University Email *")}</label>
              <input id="ap-cs-email" type="email" dir="ltr" placeholder="name@muc.edu.eg" style="width:100%;box-sizing:border-box;padding:9px 11px;border-radius:9px;border:1.5px solid var(--border,#cbd5e1);" />
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:800;margin-bottom:4px;">${L("كلمة المرور *", "Password *")}</label>
              <div style="display:flex;gap:6px;">
                <input id="ap-cs-pass" type="text" dir="ltr" value="${esc(pwd)}" style="flex:1;padding:9px 11px;border-radius:9px;border:1.5px solid var(--border,#cbd5e1);font-family:monospace;font-weight:800;" />
                <button type="button" id="ap-cs-gen" class="ap-btn" title="${L("توليد كلمة مرور", "Generate")}">🎲</button>
              </div>
            </div>
          </div>
          <div>
            <label style="display:block;font-size:12px;font-weight:800;margin-bottom:5px;">${L("إسناد المقررات مباشرة (اختياري):", "Assign Courses (Optional):")}</label>
            <div class="ap-check-grid">
              ${(ov.courses || []).map((c) => `
                <label class="ap-check-item">
                  <input type="checkbox" class="ap-cs-crs" value="${esc(c.id)}" />
                  <span>${esc(c.courseCode)} — ${esc(c.courseName)}</span>
                </label>`).join("") || `<span style="font-size:12px;opacity:0.7;">${L("لا توجد مقررات مسجلة بعد.", "No courses yet.")}</span>`}
            </div>
          </div>
          <div id="ap-cs-done" style="display:none;background:rgba(22,163,74,0.12);border:1px solid rgba(22,163,74,0.35);border-radius:12px;padding:12px;"></div>
          <div style="display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" id="ap-cs-cancel" class="ap-btn">${L("إغلاق", "Close")}</button>
            <button type="button" id="ap-cs-save" class="ap-btn primary">${L("إنشاء الحساب الآن", "Create Account")}</button>
          </div>
        </div>`
    });
    body.querySelector("#ap-cs-cancel").onclick = close;
    body.querySelector("#ap-cs-gen").onclick = () => { body.querySelector("#ap-cs-pass").value = genSecurePassword(); };
    body.querySelector("#ap-cs-save").onclick = async () => {
      const btn = body.querySelector("#ap-cs-save");
      const name = body.querySelector("#ap-cs-name").value.trim();
      const email = body.querySelector("#ap-cs-email").value.trim();
      const password = body.querySelector("#ap-cs-pass").value.trim();
      const role = body.querySelector("#ap-cs-role").value;
      const courseIds = Array.from(body.querySelectorAll(".ap-cs-crs:checked")).map((c) => c.value);
      btn.disabled = true; btn.textContent = L("جاري الإنشاء...", "Creating...");
      try {
        await apiCall("/api/admin/staff/create", { method: "POST", body: JSON.stringify({ name, email, password, role, courseIds }) });
        ovCache = null;
        const portalUrl = role === "coordinator" ? `${location.origin}/muc-ops-9x4k.html` : `${location.origin}/`;
        const waText = `مرحباً ${name}\nتم إنشاء حسابك على بوابة كلية الحاسبات والذكاء الاصطناعي (MUC):\nالرابط: ${portalUrl}\nالبريد: ${email}\nكلمة المرور: ${password}`;
        const done = body.querySelector("#ap-cs-done");
        done.style.display = "block";
        done.innerHTML = `
          <div style="font-weight:900;margin-bottom:6px;">✅ ${L("تم إنشاء الحساب بنجاح! انسخ بيانات التسليم:", "Account created! Copy handover details:")}</div>
          <pre style="margin:0 0 8px;white-space:pre-wrap;font-size:12px;font-family:inherit;background:rgba(0,0,0,0.08);padding:8px 10px;border-radius:8px;">${esc(waText)}</pre>
          <button type="button" id="ap-cs-copy" class="ap-btn ok">📋 ${L("نسخ للواتساب", "Copy for WhatsApp")}</button>`;
        done.querySelector("#ap-cs-copy").onclick = () => {
          navigator.clipboard?.writeText(waText);
          toast(L("✅ تم نسخ بيانات الدخول بنجاح!", "✅ Credentials copied!"));
        };
        toast(L(`✅ تم إنشاء حساب (${name}) بنجاح!`, `✅ Created account for ${name}!`));
        btn.style.display = "none";
      } catch (e) {
        toast(e.message, "err");
        btn.disabled = false; btn.textContent = L("إنشاء الحساب الآن", "Create Account");
      }
    };
  }

  // ===== 2) Staff Command Center Modal (Assign Courses Checkboxes + Reset Password + Suspend/Activate) =====
  async function openStaffCenterModal(filterQuery = "") {
    const ov = await loadOverview(true);
    const { body } = openModal({
      title: L("🎛️ مركز إدارة الدكاترة والمعيدين والمنسقين", "🎛️ Staff Command Center"),
      maxWidth: 920,
      bodyHtml: `
        <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap;">
          <input id="ap-sc-q" type="search" value="${esc(filterQuery)}" placeholder="${L("ابحث بالاسم أو البريد...", "Search by name or email...")}" style="flex:1;min-width:220px;padding:9px 12px;border-radius:10px;border:1.5px solid var(--border,#cbd5e1);" />
          <button type="button" id="ap-sc-add" class="ap-btn primary">➕ ${L("إضافة عضو جديد", "New Staff")}</button>
        </div>
        <div id="ap-sc-list"></div>`
    });
    body.querySelector("#ap-sc-add").onclick = () => openCreateStaffModal();

    const renderList = () => {
      const q = (body.querySelector("#ap-sc-q").value || "").trim().toLowerCase();
      const rows = (ov.staff || []).filter((s) => !q || s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q));
      const roleLabel = (r) => r === "admin" ? L("مشرف عام", "Super Admin") : r === "coordinator" ? L("منسق", "Coordinator") : r === "ta" ? L("معيد", "TA") : L("دكتور", "Doctor");
      body.querySelector("#ap-sc-list").innerHTML = `
        <table class="ap-tbl">
          <thead>
            <tr>
              <th>${L("الاسم والبريد", "Name & Email")}</th>
              <th>${L("الصفة", "Role")}</th>
              <th>${L("المقررات", "Courses")}</th>
              <th>${L("الحالة", "Status")}</th>
              <th>${L("إجراءات سريعة", "Actions")}</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((s) => {
              const locked = s.role === "admin" || (callerRole === "coordinator" && s.role === "coordinator");
              return `
                <tr>
                  <td>
                    <div style="font-weight:800;">${esc(s.name)}</div>
                    <div style="font-size:11px;opacity:0.75;" dir="ltr">${esc(s.email)}</div>
                  </td>
                  <td><span class="ap-sr-tag doc">${esc(roleLabel(s.role))}</span></td>
                  <td><b>${s.courses.length}</b> ${L("مقرر", "crs")}</td>
                  <td>${s.disabled ? `<span style="color:#dc2626;font-weight:800;">⛔ ${L("موقوف", "Suspended")}</span>` : `<span style="color:#16a34a;font-weight:800;">● ${L("نشط", "Active")}</span>`}</td>
                  <td>
                    <div style="display:flex;gap:5px;flex-wrap:wrap;">
                      ${s.role === "doctor" || s.role === "ta" ? `<button type="button" class="ap-btn ap-act-assign" data-uid="${esc(s.uid)}">📚 ${L("المقررات", "Courses")}</button>` : ""}
                      ${!locked ? `<button type="button" class="ap-btn ap-act-pwd" data-uid="${esc(s.uid)}" data-email="${esc(s.email)}">🔑 ${L("كلمة السر", "Reset Pwd")}</button>` : ""}
                      ${!locked ? `<button type="button" class="ap-btn ${s.disabled ? "ok" : "danger"} ap-act-tog" data-uid="${esc(s.uid)}" data-dis="${s.disabled ? "0" : "1"}">${s.disabled ? L("✅ تفعيل", "✅ Activate") : L("⏸️ إيقاف", "⏸️ Suspend")}</button>` : ""}
                    </div>
                  </td>
                </tr>`;
            }).join("")}
          </tbody>
        </table>`;

      body.querySelectorAll(".ap-act-assign").forEach((b) => {
        b.onclick = () => {
          const stObj = ov.staff.find((x) => x.uid === b.dataset.uid);
          if (stObj) openAssignCoursesModal(stObj, ov.courses);
        };
      });
      body.querySelectorAll(".ap-act-pwd").forEach((b) => {
        b.onclick = () => openResetStaffPwdModal(b.dataset.uid, b.dataset.email);
      });
      body.querySelectorAll(".ap-act-tog").forEach((b) => {
        b.onclick = async () => {
          const dis = b.dataset.dis === "1";
          b.disabled = true;
          try {
            await apiCall("/api/admin/staff/toggle-status", { method: "POST", body: JSON.stringify({ uid: b.dataset.uid, disabled: dis }) });
            ovCache = null;
            toast(dis ? L("⏸️ تم إيقاف الحساب مؤقتاً (بياناته محفوظة).", "⏸️ Account suspended.") : L("✅ تم إعادة تفعيل الحساب بنجاح!", "✅ Account reactivated!"));
            openStaffCenterModal(body.querySelector("#ap-sc-q").value);
          } catch (e) { toast(e.message, "err"); b.disabled = false; }
        };
      });
    };

    body.querySelector("#ap-sc-q").oninput = renderList;
    renderList();
  }

  function openAssignCoursesModal(staffObj, courses) {
    const curSet = new Set(staffObj.courses || []);
    const { body, close } = openModal({
      title: `📚 ${L("إسناد مقررات:", "Assign Courses:")} ${esc(staffObj.name)}`,
      maxWidth: 560,
      bodyHtml: `
        <p style="margin:0 0 10px;font-size:12.5px;opacity:0.8;">${L("اختر المقررات المسندة لهذا الحساب (تُحدّث صلاحيات العزل تلقائياً):", "Check courses assigned to this staff member:")}</p>
        <div class="ap-check-grid">
          ${courses.map((c) => `
            <label class="ap-check-item">
              <input type="checkbox" class="ap-ac-cb" value="${esc(c.id)}" ${curSet.has(c.id) ? "checked" : ""} />
              <span><b>${esc(c.courseCode)}</b> — ${esc(c.courseName)}</span>
            </label>`).join("")}
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
          <button type="button" id="ap-ac-cancel" class="ap-btn">${L("إلغاء", "Cancel")}</button>
          <button type="button" id="ap-ac-save" class="ap-btn primary">${L("حفظ الإسناد", "Save Assignment")}</button>
        </div>`
    });
    body.querySelector("#ap-ac-cancel").onclick = close;
    body.querySelector("#ap-ac-save").onclick = async () => {
      const btn = body.querySelector("#ap-ac-save");
      const courseIds = Array.from(body.querySelectorAll(".ap-ac-cb:checked")).map((x) => x.value);
      btn.disabled = true; btn.textContent = L("جاري الحفظ...", "Saving...");
      try {
        await apiCall("/api/admin/staff/assign-courses", { method: "POST", body: JSON.stringify({ uid: staffObj.uid, courseIds }) });
        ovCache = null;
        toast(L(`✅ تم تحديث مقررات (${staffObj.name}) بنجاح!`, "✅ Courses updated!"));
        close();
      } catch (e) { toast(e.message, "err"); btn.disabled = false; btn.textContent = L("حفظ الإسناد", "Save Assignment"); }
    };
  }

  function openResetStaffPwdModal(uid, email) {
    const suggested = genSecurePassword();
    const { body, close } = openModal({
      title: `🔑 ${L("إعادة تعيين كلمة المرور", "Reset Password")}`,
      maxWidth: 440,
      bodyHtml: `
        <div style="font-size:13px;margin-bottom:10px;">${L("الحساب:", "Account:")} <b dir="ltr">${esc(email)}</b></div>
        <div style="display:flex;gap:6px;margin-bottom:14px;">
          <input id="ap-rp-val" type="text" dir="ltr" value="${esc(suggested)}" style="flex:1;padding:10px;border-radius:9px;border:1.5px solid var(--border,#cbd5e1);font-family:monospace;font-weight:800;" />
          <button type="button" id="ap-rp-gen" class="ap-btn">🎲</button>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" id="ap-rp-cancel" class="ap-btn">${L("إلغاء", "Cancel")}</button>
          <button type="button" id="ap-rp-save" class="ap-btn primary">${L("اعتماد ونسخ", "Save & Copy")}</button>
        </div>`
    });
    body.querySelector("#ap-rp-cancel").onclick = close;
    body.querySelector("#ap-rp-gen").onclick = () => { body.querySelector("#ap-rp-val").value = genSecurePassword(); };
    body.querySelector("#ap-rp-save").onclick = async () => {
      const newPassword = body.querySelector("#ap-rp-val").value.trim();
      const btn = body.querySelector("#ap-rp-save");
      btn.disabled = true;
      try {
        await apiCall("/api/admin/staff/reset-password", { method: "POST", body: JSON.stringify({ uid, newPassword }) });
        navigator.clipboard?.writeText(`البريد: ${email}\nكلمة المرور الجديدة: ${newPassword}`);
        toast(L("✅ تم تغيير كلمة المرور ونسخها تلقائياً!", "✅ Password reset & copied!"));
        close();
      } catch (e) { toast(e.message, "err"); btn.disabled = false; }
    };
  }

  // ===== 3) Bulk Students & Devices Manager Modal =====
  async function openBulkStudentsDevicesModal() {
    const ov = await loadOverview(true);
    const lockSet = new Set((ov.locks || []).map((l) => String(l.student_id)));
    const { body } = openModal({
      title: L("🧹 الإدارة الجماعية للطلاب وفك قفل الأجهزة", "🧹 Bulk Students & Devices Manager"),
      maxWidth: 880,
      bodyHtml: `
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;align-items:center;">
          <select id="ap-bs-yr" style="padding:8px 11px;border-radius:9px;border:1.5px solid var(--border,#cbd5e1);font-weight:700;">
            <option value="ALL">${L("كل الفرق", "All Years")}</option>
            <option value="1">${L("الفرقة الأولى", "Year 1")}</option>
            <option value="2">${L("الفرقة الثانية", "Year 2")}</option>
            <option value="3">${L("الفرقة الثالثة", "Year 3")}</option>
            <option value="4">${L("الفرقة الرابعة", "Year 4")}</option>
          </select>
          <input id="ap-bs-q" type="search" placeholder="${L("بحث بالرقم الجامعي أو الاسم...", "Search ID or Name...")}" style="flex:1;min-width:190px;padding:8px 11px;border-radius:9px;border:1.5px solid var(--border,#cbd5e1);" />
          <button type="button" id="ap-bs-unlock" class="ap-btn ok">🔓 ${L("فك أجهزة المحددين", "Unlock Selected")}</button>
          <button type="button" id="ap-bs-del" class="ap-btn danger">🗑️ ${L("حذف المحددين", "Delete Selected")}</button>
        </div>
        <div style="font-size:12px;opacity:0.8;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;">
          <label style="cursor:pointer;font-weight:800;"><input type="checkbox" id="ap-bs-all" /> ${L("تحديد الكل الظاهر", "Select All Visible")}</label>
          <span id="ap-bs-cnt">0 ${L("طالب محدد", "selected")}</span>
        </div>
        <div id="ap-bs-tbl-wrap" style="max-height:380px;overflow-y:auto;border:1px solid var(--border,#e2e8f0);border-radius:10px;"></div>`
    });

    const getSelected = () => Array.from(body.querySelectorAll(".ap-bs-cb:checked")).map((c) => c.value);
    const updateCnt = () => { body.querySelector("#ap-bs-cnt").textContent = `${getSelected().length} ${L("طالب محدد", "selected")}`; };

    const renderRows = () => {
      const yr = body.querySelector("#ap-bs-yr").value;
      const q = (body.querySelector("#ap-bs-q").value || "").trim().toLowerCase();
      const filtered = (ov.students || []).filter((s) =>
        (yr === "ALL" || s.academicYear === yr) &&
        (!q || s.studentId.toLowerCase().includes(q) || s.name.toLowerCase().includes(q))
      );
      body.querySelector("#ap-bs-tbl-wrap").innerHTML = `
        <table class="ap-tbl">
          <thead>
            <tr>
              <th style="width:32px;"></th>
              <th>${L("الرقم الجامعي", "Student ID")}</th>
              <th>${L("الاسم", "Name")}</th>
              <th>${L("الفرقة", "Year")}</th>
              <th>${L("الجهاز", "Device")}</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.slice(0, 250).map((s) => `
              <tr>
                <td><input type="checkbox" class="ap-bs-cb" value="${esc(s.studentId)}" /></td>
                <td style="font-family:monospace;font-weight:800;">${esc(s.studentId)}</td>
                <td>${esc(s.name)}</td>
                <td>${esc(s.academicYear)}</td>
                <td>${lockSet.has(s.studentId) ? `<span style="color:#16a34a;font-weight:800;">📱 ${L("مربوط", "Bound")}</span>` : `<span style="opacity:0.55;">—</span>`}</td>
              </tr>`).join("") || `<tr><td colspan="5" style="text-align:center;padding:24px;">${L("لا يوجد طلاب مطابقون.", "No matching students.")}</td></tr>`}
          </tbody>
        </table>`;
      body.querySelectorAll(".ap-bs-cb").forEach((cb) => (cb.onchange = updateCnt));
      body.querySelector("#ap-bs-all").checked = false;
      updateCnt();
    };

    body.querySelector("#ap-bs-all").onchange = (e) => {
      body.querySelectorAll(".ap-bs-cb").forEach((cb) => (cb.checked = e.target.checked));
      updateCnt();
    };
    body.querySelector("#ap-bs-yr").onchange = renderRows;
    body.querySelector("#ap-bs-q").oninput = renderRows;

    body.querySelector("#ap-bs-unlock").onclick = async () => {
      const ids = getSelected();
      const yr = body.querySelector("#ap-bs-yr").value;
      if (!ids.length && yr === "ALL") return toast(L("حدّد طلاباً أو اختر فرقة أولاً.", "Select students or a specific year first."), "info");
      const targetMsg = ids.length
        ? L(`هل تريد فك ربط أجهزة (${ids.length}) طالب محدد؟`, `Unlock devices for ${ids.length} selected student(s)?`)
        : L(`هل تريد فك ربط جميع أجهزة طلاب الفرقة (${yr})؟`, `Unlock ALL bound devices for Year ${yr}?`);
      openTypedConfirm({
        title: L("فك قفل أجهزة جماعي", "Bulk Device Unlock"),
        message: targetMsg,
        expectedWord: "UNLOCK",
        confirmLabel: L("فك القفل الآن", "Unlock Now"),
        onConfirm: async () => {
          const r = await apiCall("/api/admin/devices/bulk-unlock", {
            method: "POST",
            body: JSON.stringify(ids.length ? { studentIds: ids } : { academicYear: yr })
          });
          ovCache = null;
          toast(L(`🔓 تم فك قفل (${r.unlockedCount}) جهاز بنجاح!`, `🔓 Unlocked ${r.unlockedCount} device(s)!`));
          openBulkStudentsDevicesModal();
        }
      });
    };

    body.querySelector("#ap-bs-del").onclick = () => {
      const ids = getSelected();
      if (!ids.length) return toast(L("حدّد الطلاب المراد حذفهم أولاً.", "Select students to delete first."), "info");
      openTypedConfirm({
        title: L("حذف جماعي للطلاب", "Bulk Delete Students"),
        message: L(`تحذير: سيتم حذف (${ids.length}) طالب وفك ربط أجهزتهم نهائياً من النظام.`, `Warning: ${ids.length} student(s) and their device locks will be permanently deleted.`),
        expectedWord: "DELETE",
        confirmLabel: L(`حذف (${ids.length}) طالب`, `Delete (${ids.length})`),
        onConfirm: async () => {
          const r = await apiCall("/api/admin/students/bulk-delete", { method: "POST", body: JSON.stringify({ studentIds: ids }) });
          ovCache = null;
          toast(L(`✅ تم حذف (${r.deletedCount}) طالب بنجاح!`, `✅ Deleted ${r.deletedCount} student(s)!`));
          openBulkStudentsDevicesModal();
        }
      });
    };

    renderRows();
  }

  // ===== 4) Advanced Course Tools Modal (Clone Course + Reset Single Course Attendance) =====
  async function openCourseToolsModal(preselectId = "") {
    const ov = await loadOverview(true);
    const courses = ov.courses || [];
    const { body } = openModal({
      title: L("📚 أدوات المقررات المتقدمة (استنساخ · تصفير حضور)", "📚 Advanced Course Tools"),
      maxWidth: 640,
      bodyHtml: `
        <div style="display:grid;gap:16px;">
          <div style="border:1px solid var(--border,#e2e8f0);border-radius:14px;padding:15px;">
            <h4 style="margin:0 0 8px;font-size:14.5px;font-weight:900;">🧬 ${L("استنساخ هيكل مقرر لترم جديد", "Clone Course Structure for New Term")}</h4>
            <p style="margin:0 0 10px;font-size:12px;opacity:0.8;">${L("ينسخ المقرر وأقسامه وتوزيع درجاته بدون نسخ الطلاب أو سجلات الحضور القديمة.", "Clones course setup, sections & grading rules with 0 students/attendance.")}</p>
            <div style="display:grid;gap:8px;">
              <select id="ap-cl-src" style="padding:9px;border-radius:9px;border:1.5px solid var(--border,#cbd5e1);font-weight:700;">
                ${courses.map((c) => `<option value="${esc(c.id)}" ${c.id === preselectId ? "selected" : ""}>${esc(c.courseCode)} — ${esc(c.courseName)}</option>`).join("")}
              </select>
              <div style="display:grid;grid-template-columns:1fr 140px;gap:8px;">
                <input id="ap-cl-name" type="text" placeholder="${L("اسم المقرر الجديد...", "New Course Name...")}" style="padding:9px;border-radius:9px;border:1.5px solid var(--border,#cbd5e1);" />
                <input id="ap-cl-code" type="text" dir="ltr" placeholder="CSAI202" style="padding:9px;border-radius:9px;border:1.5px solid var(--border,#cbd5e1);font-weight:800;" />
              </div>
              <button type="button" id="ap-cl-go" class="ap-btn primary" style="justify-self:start;">🧬 ${L("استنساخ المقرر الآن", "Clone Course")}</button>
            </div>
          </div>

          <div style="border:1px solid rgba(220,38,38,0.35);border-radius:14px;padding:15px;">
            <h4 style="margin:0 0 8px;font-size:14.5px;font-weight:900;color:#dc2626;">🧹 ${L("تصفير سجل الحضور لمقرر معين", "Reset Attendance for a Single Course")}</h4>
            <p style="margin:0 0 10px;font-size:12px;opacity:0.8;">${L("يمسح جلسات وسجلات الحضور لهذا المقرر فقط (بدون مسح الطلاب أو الملفات أو الدرجات) ويتطلب تأكيد كود المقرر.", "Clears attendance sessions & records for ONE course only (keeps students/files/grades).")}</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <select id="ap-ra-src" style="flex:1;min-width:220px;padding:9px;border-radius:9px;border:1.5px solid var(--border,#cbd5e1);font-weight:700;">
                ${courses.map((c) => `<option value="${esc(c.id)}" data-code="${esc(c.courseCode || c.id)}" ${c.id === preselectId ? "selected" : ""}>${esc(c.courseCode)} — ${esc(c.courseName)}</option>`).join("")}
              </select>
              <button type="button" id="ap-ra-go" class="ap-btn danger">🧹 ${L("تصفير حضور المقرر", "Reset Attendance")}</button>
            </div>
          </div>
        </div>`
    });

    body.querySelector("#ap-cl-go").onclick = async () => {
      const btn = body.querySelector("#ap-cl-go");
      const sourceCourseId = body.querySelector("#ap-cl-src").value;
      const newName = body.querySelector("#ap-cl-name").value.trim();
      const newCode = body.querySelector("#ap-cl-code").value.trim();
      if (!newName || !newCode) return toast(L("أدخل الاسم والكود الجديد أولاً.", "Enter new name and code."), "info");
      btn.disabled = true;
      try {
        await apiCall("/api/admin/courses/clone", { method: "POST", body: JSON.stringify({ sourceCourseId, newName, newCode }) });
        ovCache = null;
        toast(L(`✅ تم استنساخ المقرر (${newCode}) بنجاح!`, `✅ Cloned course ${newCode}!`));
        btn.disabled = false;
      } catch (e) { toast(e.message, "err"); btn.disabled = false; }
    };

    body.querySelector("#ap-ra-go").onclick = () => {
      const sel = body.querySelector("#ap-ra-src");
      const opt = sel.options[sel.selectedIndex];
      if (!opt) return;
      const courseId = opt.value;
      const code = (opt.dataset.code || courseId).toUpperCase();
      openTypedConfirm({
        title: L("تأكيد تصفير حضور المقرر", "Confirm Course Attendance Reset"),
        message: L(`سيتم مسح جميع جلسات وسجلات حضور المقرر (${opt.textContent}) نهائياً.`, `All attendance sessions & records for (${opt.textContent}) will be permanently cleared.`),
        expectedWord: code,
        confirmLabel: L("تصفير الحضور نهائياً", "Reset Attendance"),
        onConfirm: async () => {
          const r = await apiCall("/api/admin/courses/reset-attendance", { method: "POST", body: JSON.stringify({ courseId, confirmCode: code }) });
          toast(L(`✅ تم تصفير الحضور (${r.sessionsDeleted} جلسة · ${r.recordsDeleted} سجل).`, `✅ Reset complete (${r.sessionsDeleted} sessions, ${r.recordsDeleted} records).`));
        }
      });
    };
  }

  // ===== 5) Live Audit Log Modal =====
  async function openAuditLogModal() {
    const ov = await loadOverview(true);
    const logs = ov.auditLogs || [];
    openModal({
      title: L("📋 سجل التدقيق والعمليات (Audit Log)", "📋 Live Audit Log"),
      maxWidth: 920,
      bodyHtml: logs.length === 0
        ? `<div style="text-align:center;padding:30px;opacity:0.7;">${L("لا توجد عمليات مسجّلة بعد.", "No audit logs recorded yet.")}</div>`
        : `<table class="ap-tbl">
            <thead>
              <tr>
                <th>${L("التوقيت", "Time")}</th>
                <th>${L("المنفّذ", "Actor")}</th>
                <th>${L("العملية", "Action")}</th>
                <th>${L("التفاصيل", "Details")}</th>
              </tr>
            </thead>
            <tbody>
              ${logs.map((g) => `
                <tr>
                  <td style="white-space:nowrap;font-size:11.5px;opacity:0.8;">${esc(fmtDate(g.created_at))}</td>
                  <td style="font-size:12px;font-weight:700;" dir="ltr">${esc(g.actor_email || g.actor_uid || "—")}</td>
                  <td><span class="ap-sr-tag doc">${esc(g.action || "OP")}</span></td>
                  <td style="font-size:12px;">${esc(g.details || "")}</td>
                </tr>`).join("")}
            </tbody>
          </table>`
    });
  }

  // ===== Mount Command Bar & Global Search inside #admin-app-view =====
  function updateRoleBadge() {
    const usrLbl = document.getElementById("admin-user-label");
    if (!usrLbl) return;
    let pill = document.getElementById("ap-role-pill");
    if (!pill) {
      pill = document.createElement("span");
      pill.id = "ap-role-pill";
      pill.className = "ap-role-pill";
      usrLbl.parentNode.insertBefore(pill, usrLbl);
    }
    pill.textContent = callerRole === "coordinator"
      ? L("⚡ منسق النظام", "⚡ Coordinator")
      : L("🛡️ مشرف عام", "🛡️ Super Admin");

    // Hide Super-Admin-only reset quota button from Coordinators
    const rq = document.getElementById("btn-reset-quota-tracker");
    if (rq) rq.style.display = callerRole === "coordinator" ? "none" : "";
  }

  function mountCommandBar() {
    const appView = document.getElementById("admin-app-view");
    const main = document.querySelector(".admin-main");
    if (!appView || !main || appView.classList.contains("d-none")) return;
    if (document.getElementById("ap-command-bar")) return;

    const bar = document.createElement("section");
    bar.id = "ap-command-bar";
    bar.dir = isEn() ? "ltr" : "rtl";
    bar.innerHTML = `
      <div class="ap-search-row">
        <div class="ap-search-box">
          <i class="fa-solid fa-magnifying-glass ap-search-ic"></i>
          <input id="ap-global-search" type="search" autocomplete="off" placeholder="${L("بحث شامل فوري: اكتب رقم جامعي، اسم طالب، دكتور، معيد، أو كود مقرر...", "Global Command Search: Student ID, name, doctor, TA, or course code...")}" />
          <div id="ap-search-results"></div>
        </div>
      </div>
      <div class="ap-tools-strip">
        <button type="button" id="ap-btn-new-staff" class="ap-tool-btn primary">➕ ${L("إضافة دكتور / معيد / منسق", "Add Doctor / TA / Coord")}</button>
        <button type="button" id="ap-btn-staff-center" class="ap-tool-btn">🎛️ ${L("إدارة الدكاترة والمعيدين (مقررات · باسورد · إيقاف)", "Staff Command Center")}</button>
        <button type="button" id="ap-btn-bulk-stu" class="ap-tool-btn">🧹 ${L("إدارة جماعية للطلاب والأجهزة", "Bulk Students & Devices")}</button>
        <button type="button" id="ap-btn-course-tools" class="ap-tool-btn">📚 ${L("استنساخ وتصفير المقررات", "Clone & Reset Courses")}</button>
        <button type="button" id="ap-btn-audit" class="ap-tool-btn">📋 ${L("سجل التدقيق (Audit Log)", "Audit Log")}</button>
      </div>`;
    main.parentNode.insertBefore(bar, main);

    bar.querySelector("#ap-btn-new-staff").onclick = openCreateStaffModal;
    bar.querySelector("#ap-btn-staff-center").onclick = () => openStaffCenterModal("");
    bar.querySelector("#ap-btn-bulk-stu").onclick = openBulkStudentsDevicesModal;
    bar.querySelector("#ap-btn-course-tools").onclick = () => openCourseToolsModal("");
    bar.querySelector("#ap-btn-audit").onclick = openAuditLogModal;

    const searchInp = bar.querySelector("#ap-global-search");
    const resBox = bar.querySelector("#ap-search-results");

    searchInp.onfocus = () => { if (!ovCache) loadOverview(false).catch(() => {}); };
    searchInp.oninput = async () => {
      const q = searchInp.value.trim().toLowerCase();
      if (q.length < 2) { resBox.style.display = "none"; return; }
      try {
        const ov = await loadOverview(false);
        const items = [];
        for (const s of ov.students || []) {
          if (s.studentId.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)) {
            items.push({ kind: "stu", title: s.name, sub: `${s.studentId} · ${L("الفرقة", "Yr")} ${s.academicYear} · ${s.enrolledCourses.length} ${L("مقرر", "crs")}`, obj: s });
          }
          if (items.length >= 6) break;
        }
        for (const d of ov.staff || []) {
          if (d.name.toLowerCase().includes(q) || d.email.toLowerCase().includes(q)) {
            items.push({ kind: "doc", title: d.name, sub: `${d.email} · ${d.role}`, obj: d });
          }
        }
        for (const c of ov.courses || []) {
          if (c.courseCode.toLowerCase().includes(q) || c.courseName.toLowerCase().includes(q)) {
            items.push({ kind: "crs", title: c.courseName, sub: `${c.courseCode} · ${c.room || ""}`, obj: c });
          }
        }
        resBox.style.display = "block";
        resBox.innerHTML = items.length === 0
          ? `<div style="padding:14px;text-align:center;font-size:12.5px;opacity:0.7;">${L("لا توجد نتائج مطابقة.", "No matching results.")}</div>`
          : items.slice(0, 14).map((it, i) => `
            <button type="button" class="ap-sr-item" data-idx="${i}">
              <div>
                <div style="font-weight:800;font-size:13px;">${esc(it.title)}</div>
                <div style="font-size:11.5px;opacity:0.75;">${esc(it.sub)}</div>
              </div>
              <span class="ap-sr-tag ${it.kind}">${it.kind === "stu" ? L("طالب", "Student") : it.kind === "doc" ? L("هيئة تدريس", "Staff") : L("مقرر", "Course")}</span>
            </button>`).join("");

        resBox.querySelectorAll(".ap-sr-item").forEach((btn) => {
          btn.onclick = () => {
            resBox.style.display = "none";
            const picked = items[Number(btn.dataset.idx)];
            if (!picked) return;
            if (picked.kind === "doc") openStaffCenterModal(picked.obj.email);
            else if (picked.kind === "crs") openCourseToolsModal(picked.obj.id);
            else if (picked.kind === "stu") {
              openModal({
                title: `🎓 ${esc(picked.obj.name)} (${esc(picked.obj.studentId)})`,
                maxWidth: 460,
                bodyHtml: `
                  <div style="font-size:13px;line-height:1.9;margin-bottom:14px;">
                    <div><b>${L("الرقم الجامعي:", "Student ID:")}</b> <code>${esc(picked.obj.studentId)}</code></div>
                    <div><b>${L("الفرقة:", "Academic Year:")}</b> ${esc(picked.obj.academicYear)}</div>
                    <div><b>${L("المقررات المقيدة:", "Enrolled Courses:")}</b> ${picked.obj.enrolledCourses.length}</div>
                  </div>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <button type="button" id="ap-qs-unlock" class="ap-btn ok">🔓 ${L("فك ربط الموبايل", "Unlock Phone")}</button>
                    <button type="button" id="ap-qs-del" class="ap-btn danger">🗑️ ${L("حذف الطالب نهائياً", "Delete Student")}</button>
                  </div>`
              });
              document.getElementById("ap-qs-unlock").onclick = async () => {
                await apiCall("/api/admin/devices/bulk-unlock", { method: "POST", body: JSON.stringify({ studentIds: [picked.obj.studentId] }) });
                ovCache = null;
                toast(L("🔓 تم فك ربط جهاز الطالب بنجاح!", "🔓 Student device unlocked!"));
              };
              document.getElementById("ap-qs-del").onclick = () => {
                openTypedConfirm({
                  title: L("حذف الطالب نهائياً", "Delete Student"),
                  message: L(`سيتم حذف الطالب "${picked.obj.name}" وفك ربط جهازه نهائياً.`, `Student "${picked.obj.name}" will be permanently removed.`),
                  expectedWord: picked.obj.studentId,
                  confirmLabel: L("تأكيد الحذف", "Delete"),
                  onConfirm: async () => {
                    await apiCall("/api/admin/students/bulk-delete", { method: "POST", body: JSON.stringify({ studentIds: [picked.obj.studentId] }) });
                    ovCache = null;
                    toast(L("✅ تم حذف الطالب بنجاح!", "✅ Student deleted!"));
                  }
                });
              };
            }
          };
        });
      } catch {}
    };

    document.addEventListener("click", (e) => {
      if (!bar.contains(e.target)) resBox.style.display = "none";
    });
    loadOverview(false).catch(() => {});
  }

  injectStyles();
  setInterval(mountCommandBar, 600);
})();
