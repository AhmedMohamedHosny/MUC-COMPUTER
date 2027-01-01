// MUC CSAI College Operations Studio (v17.7)
// Smart College Excel/CSV Importer + Universal Transfer Hub + Quick Add Center + Excel Exporter + Ctrl+K
(function () {
  if (!document.getElementById("admin-app-view")) return;

  const isEn = () => (document.documentElement.lang || localStorage.getItem("muc_lang") || "ar").toLowerCase().startsWith("en");
  const L = (ar, en) => (isEn() ? en : ar);
  const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const getJwt = () => localStorage.getItem("muc_csai_jwt") || sessionStorage.getItem("muc_csai_jwt") || "";
  const authHdrs = () => ({ "Content-Type": "application/json", ...(getJwt() ? { Authorization: "Bearer " + getJwt() } : {}) });

  let ovData = null;

  function toast(msg, ok = true) {
    let el = document.getElementById("mops-toast");
    if (el) el.remove();
    el = document.createElement("div");
    el.id = "mops-toast";
    el.dir = isEn() ? "ltr" : "rtl";
    el.style.cssText = `position:fixed;bottom:22px;inset-inline-start:22px;z-index:2147483645;background:${ok ? "#15803d" : "#b91c1c"};color:#fff;padding:11px 18px;border-radius:12px;font-size:13px;font-weight:800;box-shadow:0 14px 36px rgba(0,0,0,0.42);max-width:420px;`;
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => { el.style.opacity = "0"; el.style.transition = "opacity .25s"; setTimeout(() => el.remove(), 260); }, 3600);
  }

  async function fetchOverview(force = false) {
    if (ovData && !force) return ovData;
    const res = await fetch("/api/admin/overview", { headers: authHdrs() });
    if (!res.ok) throw new Error("HTTP " + res.status);
    ovData = await res.json();
    return ovData;
  }

  async function writeDocsBatch(ops, onProg) {
    for (let i = 0; i < ops.length; i += 40) {
      const chunk = ops.slice(i, i + 40);
      const res = await fetch("/api/docs/write", {
        method: "POST",
        headers: authHdrs(),
        body: JSON.stringify({ ops: chunk })
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Write error " + res.status);
      if (onProg) onProg(Math.min(100, Math.round(((i + chunk.length) / ops.length) * 100)));
    }
  }

  function triggerNativeRefresh() {
    ovData = null;
    const refBtn = document.getElementById("btn-refresh-students-cache");
    if (refBtn) refBtn.click();
    if (typeof window.MUC_SHELL_REFRESH_KPIS === "function") window.MUC_SHELL_REFRESH_KPIS();
    if (typeof window.MUC_GEOM_REFRESH === "function") window.MUC_GEOM_REFRESH();
  }

  function injectOpsStyles() {
    if (document.getElementById("mops-styles")) return;
    const st = document.createElement("style");
    st.id = "mops-styles";
    st.textContent = `
      #mops-quick-dock {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 12px;
      }
      .mops-qa-btn {
        background: var(--sh-surface, #fff);
        border: 1px solid var(--sh-border, #e2e8f0);
        border-radius: 14px;
        padding: 12px 14px;
        display: flex;
        align-items: center;
        gap: 12px;
        cursor: pointer;
        text-align: start;
        color: var(--sh-text, #0f172a);
        box-shadow: var(--sh-shadow, 0 4px 16px rgba(0,0,0,0.05));
        transition: transform 0.15s ease, border-color 0.15s ease, background 0.15s ease;
      }
      .mops-qa-btn:hover {
        transform: translateY(-2px);
        border-color: rgba(212, 168, 67, 0.72);
      }
      .mops-qa-btn.featured {
        background: linear-gradient(135deg, rgba(139, 26, 43, 0.15), rgba(212, 168, 67, 0.10));
        border-color: rgba(212, 168, 67, 0.48);
      }
      .mops-qa-ic {
        width: 38px;
        height: 38px;
        border-radius: 11px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 16px;
        flex-shrink: 0;
      }
      .mops-qa-ic.green { background: rgba(22, 163, 74, 0.16); color: #22c55e; }
      .mops-qa-ic.amber { background: rgba(217, 119, 6, 0.16); color: #f59e0b; }
      .mops-qa-ic.crimson { background: rgba(139, 26, 43, 0.18); color: #f87171; }
      .mops-qa-ic.blue { background: rgba(37, 99, 235, 0.16); color: #60a5fa; }
      .mops-qa-t { font-size: 13px; font-weight: 900; line-height: 1.25; }
      .mops-qa-s { font-size: 11px; color: var(--sh-muted, #94a3b8); margin-top: 2px; }

      /* Fix white refresh button & native controls in Obsidian Dark Mode */
      body.dark-mode #btn-refresh-students-cache,
      body.dark-mode .table-filter-bar .tag {
        background: #1B1F2A !important;
        color: #FDE68A !important;
        border: 1px solid #334155 !important;
        border-radius: 9px !important;
        padding: 6px 12px !important;
      }
      body.dark-mode #btn-refresh-students-cache:hover {
        background: #252B37 !important;
        border-color: #D4A843 !important;
      }
      body.dark-mode #filtered-students-count {
        background: rgba(212, 168, 67, 0.18) !important;
        color: #FDE68A !important;
        border: 1px solid rgba(212, 168, 67, 0.35) !important;
      }

      /* Studio Modals */
      .mops-overlay {
        position: fixed;
        inset: 0;
        z-index: 2147483600;
        background: rgba(8, 10, 15, 0.80);
        backdrop-filter: blur(6px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
      }
      .mops-modal {
        background: var(--sh-surface, #151820);
        color: var(--sh-text, #eef2f7);
        border: 1px solid var(--sh-border, #252b37);
        border-radius: 20px;
        width: 100%;
        max-width: 860px;
        max-height: 90vh;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        box-shadow: 0 28px 80px rgba(0,0,0,0.62);
      }
      .mops-mhead {
        padding: 16px 22px;
        border-bottom: 1px solid var(--sh-border, #252b37);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      .mops-mtitle { font-size: 16px; font-weight: 900; display: flex; align-items: center; gap: 9px; }
      .mops-mbody { padding: 18px 22px; overflow-y: auto; display: grid; gap: 14px; }
      .mops-mfoot {
        padding: 12px 22px;
        border-top: 1px solid var(--sh-border, #252b37);
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 10px;
        flex-wrap: wrap;
      }
      .mops-btn {
        border: 1px solid var(--sh-border, #334155);
        background: var(--sh-surface-2, #1b1f2a);
        color: var(--sh-text, #eef2f7);
        padding: 9px 16px;
        border-radius: 10px;
        font-size: 12.5px;
        font-weight: 800;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 7px;
      }
      .mops-btn.primary { background: #8B1A2B; border-color: #9f1239; color: #fff; }
      .mops-btn.ok { background: #15803d; border-color: #16a34a; color: #fff; }
      .mops-btn:disabled { opacity: 0.5; cursor: not-allowed; }
      .mops-drop {
        border: 2px dashed rgba(212, 168, 67, 0.55);
        border-radius: 16px;
        padding: 28px 18px;
        text-align: center;
        background: rgba(212, 168, 67, 0.05);
        cursor: pointer;
        transition: border-color 0.16s, background 0.16s;
      }
      .mops-drop.dragover { border-color: #22c55e; background: rgba(34, 197, 94, 0.10); }
      .mops-grid2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 11px; }
      .mops-field label { display: block; font-size: 11.5px; font-weight: 800; color: var(--sh-muted, #94a3b8); margin-bottom: 5px; }
      .mops-field input, .mops-field select {
        width: 100%;
        padding: 9px 11px;
        border-radius: 10px;
        border: 1.5px solid var(--sh-border, #334155);
        background: var(--input-bg, #10131a);
        color: var(--sh-text, #eef2f7);
        font-size: 13px;
        font-weight: 700;
      }
      .mops-pills { display: flex; gap: 7px; flex-wrap: wrap; }
      .mops-pill {
        border: 1px solid var(--sh-border, #334155);
        background: var(--sh-surface-2, #1b1f2a);
        color: var(--sh-muted, #94a3b8);
        padding: 7px 13px;
        border-radius: 10px;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
      }
      .mops-pill.active { background: #8B1A2B; color: #fff; border-color: #9f1239; }
      .mops-checklist {
        max-height: 210px;
        overflow-y: auto;
        border: 1px solid var(--sh-border, #252b37);
        border-radius: 12px;
        padding: 8px;
        display: grid;
        gap: 5px;
        background: var(--input-bg, #10131a);
      }
      .mops-chk-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 6px 9px;
        border-radius: 8px;
        font-size: 12.5px;
        cursor: pointer;
      }
      .mops-chk-row:hover { background: rgba(255,255,255,0.05); }
      .mops-tbl { width: 100%; border-collapse: collapse; font-size: 12px; }
      .mops-tbl th, .mops-tbl td { padding: 7px 10px; border-bottom: 1px solid var(--sh-border, #252b37); text-align: start; }
      .mops-tbl th { background: var(--sh-surface-2, #1b1f2a); font-weight: 800; }

      @media (max-width: 1080px) { #mops-quick-dock { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
      @media (max-width: 560px) { #mops-quick-dock { grid-template-columns: 1fr; } }
    `;
    document.head.appendChild(st);
  }

  function openStudioModal(title, iconCls, bodyHtml, footHtml, maxWidth = 860) {
    document.querySelector(".mops-overlay")?.remove();
    const ov = document.createElement("div");
    ov.className = "mops-overlay";
    ov.dir = isEn() ? "ltr" : "rtl";
    ov.innerHTML = `
      <div class="mops-modal" style="max-width:${maxWidth}px;">
        <div class="mops-mhead">
          <div class="mops-mtitle"><i class="${iconCls}" style="color:#D4A843;"></i><span>${esc(title)}</span></div>
          <button type="button" class="mops-btn mops-x" style="padding:6px 11px;">X</button>
        </div>
        <div class="mops-mbody">${bodyHtml}</div>
        <div class="mops-mfoot">${footHtml}</div>
      </div>`;
    document.body.appendChild(ov);
    ov.querySelector(".mops-x").onclick = () => ov.remove();
    ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
    return ov;
  }

  function downloadTemplateXlsx() {
    if (!window.XLSX) return toast("Excel library not ready yet", false);
    const rows = [
      ["Student ID", "Student Name", "Academic Year", "Group / Section", "Email"],
      ["26120001", "Ahmed Mohamed Ali", "1", "Group A", "26120001@muc.edu.eg"],
      ["26120002", "Sara Khaled Hassan", "1", "Group B", "26120002@muc.edu.eg"]
    ];
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = [{ wch: 16 }, { wch: 28 }, { wch: 14 }, { wch: 16 }, { wch: 26 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Students");
    XLSX.writeFile(wb, "MUC_CSAI_Students_Template.xlsx");
    toast(L("\u062a\u0645 \u062a\u062d\u0645\u064a\u0644 \u0642\u0627\u0644\u0628 Excel \u0627\u0644\u062c\u0627\u0647\u0632!", "Template downloaded!"));
  }

  // 1) SMART COLLEGE EXCEL/CSV IMPORTER
  async function openSmartCollegeImporter() {
    const ov = openStudioModal(
      L("\u0645\u0633\u062a\u0648\u0631\u062f \u0634\u064a\u062a\u0627\u062a \u0627\u0644\u0643\u0644\u064a\u0629 \u0627\u0644\u0630\u0643\u064a (Excel / CSV)", "Smart College Sheet Importer (Excel / CSV)"),
      "fa-solid fa-file-excel",
      `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <span style="font-size:12.5px;color:var(--sh-muted);">${L("\u064a\u062a\u0639\u0631\u0641 \u062a\u0644\u0642\u0627\u0626\u064a\u0627\u064b \u0639\u0644\u0649 \u0635\u0641 \u0627\u0644\u0639\u0646\u0627\u0648\u064a\u0646 \u062d\u062a\u0649 \u0644\u0648 \u0643\u0627\u0646 \u0628\u0623\u0639\u0644\u0649 \u0627\u0644\u0634\u064a\u062a \u062a\u0631\u0648\u064a\u0633\u0629 \u062c\u0627\u0645\u0639\u0629 \u0645\u0627\u064a\u0648", "Auto-detects headers even if the college sheet has title rows on top")}</span>
          <button type="button" id="mops-dl-tpl" class="mops-btn"><i class="fa-solid fa-download"></i> ${L("\u062a\u062d\u0645\u064a\u0644 \u0642\u0627\u0644\u0628 Excel \u062c\u0627\u0647\u0632", "Download Template")}</button>
        </div>
        <div id="mops-dropzone" class="mops-drop">
          <i class="fa-solid fa-cloud-arrow-up" style="font-size:32px;color:#D4A843;margin-bottom:8px;"></i>
          <div style="font-size:14px;font-weight:900;">${L("\u0627\u0633\u062d\u0628 \u0634\u064a\u062a \u0627\u0644\u0643\u0644\u064a\u0629 \u0647\u0646\u0627 \u0623\u0648 \u0627\u0636\u063a\u0637 \u0644\u0627\u062e\u062a\u064a\u0627\u0631 \u0645\u0644\u0641 (.xlsx / .xls / .csv)", "Drop College Excel/CSV file here or click to browse")}</div>
          <div id="mops-file-name" style="font-size:12px;color:#22c55e;margin-top:6px;font-weight:800;"></div>
          <input id="mops-file-inp" type="file" accept=".xlsx,.xls,.csv" style="display:none;" />
        </div>
        <div id="mops-map-area" style="display:none;gap:13px;"></div>
        <div id="mops-prog-wrap" style="display:none;">
          <div id="mops-prog-lbl" style="font-size:12px;font-weight:800;margin-bottom:5px;">0%</div>
          <div style="height:8px;background:rgba(255,255,255,0.08);border-radius:99px;overflow:hidden;">
            <div id="mops-prog-bar" style="height:100%;width:0%;background:linear-gradient(90deg,#8B1A2B,#D4A843,#22c55e);transition:width .18s;"></div>
          </div>
        </div>
      `,
      `
        <button type="button" class="mops-btn mops-cancel">${L("\u0625\u063a\u0644\u0627\u0642", "Close")}</button>
        <button type="button" id="mops-imp-run" class="mops-btn ok" disabled><i class="fa-solid fa-upload"></i> ${L("\u0627\u0639\u062a\u0645\u0627\u062f \u0648\u0631\u0641\u0639 \u0627\u0644\u0637\u0644\u0627\u0628 \u0627\u0644\u0622\u0646", "Import Students Now")}</button>
      `,
      900
    );

    ov.querySelector(".mops-cancel").onclick = () => ov.remove();
    ov.querySelector("#mops-dl-tpl").onclick = downloadTemplateXlsx;

    const drop = ov.querySelector("#mops-dropzone");
    const inp = ov.querySelector("#mops-file-inp");
    const mapArea = ov.querySelector("#mops-map-area");
    const runBtn = ov.querySelector("#mops-imp-run");

    const data = await fetchOverview(true).catch(() => ({ students: [], courses: [] }));
    const courses = data.courses || [];
    const existingMap = new Map((data.students || []).map((s) => [String(s.studentId || s.id), s]));

    let wb = null;
    let currentGrid = [];
    let parsedRows = [];

    function detectHeaderRow(grid) {
      const idRx = /(id|code|\u0631\u0642\u0645|\u0643\u0648\u062f|\u062c\u0644\u0648\u0633|\u062c\u0627\u0645\u0639\u064a|student)/i;
      const nameRx = /(name|\u0627\u0633\u0645|\u0637\u0627\u0644\u0628|\u0627\u0644\u0637\u0627\u0644\u0628)/i;
      for (let r = 0; r < Math.min(grid.length, 15); r++) {
        const row = (grid[r] || []).map((c) => String(c || "").trim());
        if (row.filter(Boolean).length < 2) continue;
        if (row.some((c) => idRx.test(c)) && row.some((c) => nameRx.test(c))) return r;
      }
      for (let r = 0; r < Math.min(grid.length, 10); r++) {
        if ((grid[r] || []).filter((c) => String(c || "").trim()).length >= 2) return r;
      }
      return 0;
    }

    function guessCol(headers, patterns) {
      for (const rx of patterns) {
        const idx = headers.findIndex((h) => rx.test(h));
        if (idx >= 0) return idx;
      }
      return -1;
    }

    function normalizeYear(raw, defYear) {
      const s = String(raw || "").trim();
      if (!s) return defYear;
      if (/1|\u0627\u0648\u0644|\u0623\u0648\u0644|first|fresh/i.test(s)) return "1";
      if (/2|\u062b\u0627\u0646|second|soph/i.test(s)) return "2";
      if (/3|\u062b\u0627\u0644\u062b|third|jun/i.test(s)) return "3";
      if (/4|\u0631\u0627\u0628\u0639|fourth|sen/i.test(s)) return "4";
      return defYear;
    }

    function renderMapper(sheetName, forcedHdrRow = null) {
      const ws = wb.Sheets[sheetName];
      currentGrid = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" });
      const hdrIdx = forcedHdrRow !== null ? forcedHdrRow : detectHeaderRow(currentGrid);
      const rawHeaders = (currentGrid[hdrIdx] || []).map((h, i) => String(h || "").trim() || ("Col " + (i + 1)));

      const gId = guessCol(rawHeaders, [
        /(student\s*id|\u0627\u0644\u0631\u0642\u0645\s*\u0627\u0644\u062c\u0627\u0645\u0639\u064a|\u0631\u0642\u0645\s*\u0627\u0644\u0637\u0627\u0644\u0628|\u0643\u0648\u062f\s*\u0627\u0644\u0637\u0627\u0644\u0628|\u0631\u0642\u0645\s*\u0627\u0644\u062c\u0644\u0648\u0633)/i,
        /(^id$|code|\u0631\u0642\u0645|\u0643\u0648\u062f)/i
      ]);
      const gName = guessCol(rawHeaders, [
        /(student\s*name|\u0627\u0633\u0645\s*\u0627\u0644\u0637\u0627\u0644\u0628|\u0627\u0644\u0627\u0633\u0645\s*\u0631\u0628\u0627\u0639\u064a|\u0627\u0644\u0627\u0633\u0645)/i,
        /(name|\u0627\u0633\u0645)/i
      ]);
      const gYear = guessCol(rawHeaders, [/(year|level|\u0627\u0644\u0641\u0631\u0642\u0629|\u0627\u0644\u0645\u0633\u062a\u0648\u0649|\u0627\u0644\u0635\u0641)/i]);
      const gGrp = guessCol(rawHeaders, [/(group|sec|section|\u0627\u0644\u0645\u062c\u0645\u0648\u0639\u0629|\u0627\u0644\u0633\u0643\u0634\u0646|\u0627\u0644\u0634\u0639\u0628\u0629|\u062c\u0631\u0648\u0628)/i]);
      const gMail = guessCol(rawHeaders, [/(email|mail|\u0627\u0644\u0628\u0631\u064a\u062f|\u0627\u064a\u0645\u064a\u0644|\u0625\u064a\u0645\u064a\u0644)/i]);

      const colOpts = (selIdx, allowNone) => {
        let out = allowNone ? `<option value="-1">${L("-- \u0628\u062f\u0648\u0646 --", "-- None --")}</option>` : "";
        rawHeaders.forEach((h, i) => {
          out += `<option value="${i}" ${i === selIdx ? "selected" : ""}>[${i + 1}] ${esc(h)}</option>`;
        });
        return out;
      };

      mapArea.style.display = "grid";
      mapArea.innerHTML = `
        <div class="mops-grid2">
          <div class="mops-field">
            <label>${L("\u0627\u0644\u0648\u0631\u0642\u0629 (Sheet):", "Sheet:")}</label>
            <select id="mi-sheet">${wb.SheetNames.map((n) => `<option value="${esc(n)}" ${n === sheetName ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>
          </div>
          <div class="mops-field">
            <label>${L("\u0635\u0641 \u0627\u0644\u0639\u0646\u0627\u0648\u064a\u0646:", "Header Row:")}</label>
            <select id="mi-hdr">${Array.from({ length: Math.min(12, Math.max(1, currentGrid.length)) }, (_, r) => `<option value="${r}" ${r === hdrIdx ? "selected" : ""}>Row ${r + 1}</option>`).join("")}</select>
          </div>
          <div class="mops-field">
            <label>${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u0627\u0641\u062a\u0631\u0627\u0636\u064a\u0629:", "Default Year:")}</label>
            <select id="mi-def-yr">
              <option value="1">${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u0623\u0648\u0644\u0649", "Year 1")}</option>
              <option value="2">${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u062b\u0627\u0646\u064a\u0629", "Year 2")}</option>
              <option value="3">${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u062b\u0627\u0644\u062b\u0629", "Year 3")}</option>
              <option value="4">${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u0631\u0627\u0628\u0639\u0629", "Year 4")}</option>
            </select>
          </div>
        </div>
        <div class="mops-grid2">
          <div class="mops-field"><label>${L("\u0639\u0645\u0648\u062f \u0627\u0644\u0631\u0642\u0645 \u0627\u0644\u062c\u0627\u0645\u0639\u064a *", "Student ID Column *")}</label><select id="mi-c-id">${colOpts(gId >= 0 ? gId : 0, false)}</select></div>
          <div class="mops-field"><label>${L("\u0639\u0645\u0648\u062f \u0627\u0633\u0645 \u0627\u0644\u0637\u0627\u0644\u0628 *", "Student Name Column *")}</label><select id="mi-c-name">${colOpts(gName >= 0 ? gName : Math.min(1, rawHeaders.length - 1), false)}</select></div>
          <div class="mops-field"><label>${L("\u0639\u0645\u0648\u062f \u0627\u0644\u0641\u0631\u0642\u0629 (\u0627\u062e\u062a\u064a\u0627\u0631\u064a)", "Year Column")}</label><select id="mi-c-yr">${colOpts(gYear, true)}</select></div>
          <div class="mops-field"><label>${L("\u0639\u0645\u0648\u062f \u0627\u0644\u0645\u062c\u0645\u0648\u0639\u0629/\u0627\u0644\u0633\u0643\u0634\u0646 (\u0627\u062e\u062a\u064a\u0627\u0631\u064a)", "Group / Section Column")}</label><select id="mi-c-grp">${colOpts(gGrp, true)}</select></div>
          <div class="mops-field"><label>${L("\u0639\u0645\u0648\u062f \u0627\u0644\u0625\u064a\u0645\u064a\u0644 (\u0627\u062e\u062a\u064a\u0627\u0631\u064a)", "Email Column")}</label><select id="mi-c-mail">${colOpts(gMail, true)}</select></div>
        </div>
        <div class="mops-field">
          <label>${L("\u0642\u064a\u062f \u0627\u0644\u0637\u0644\u0627\u0628 \u0627\u0644\u0645\u0633\u062a\u0648\u0631\u062f\u064a\u0646 \u0641\u064a \u0627\u0644\u0645\u0642\u0631\u0631\u0627\u062a:", "Enroll Imported Students Into Courses:")}</label>
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;margin-bottom:8px;color:#FDE68A;">
            <input type="checkbox" id="mi-auto-yr-crs" checked style="width:auto;" />
            <span>${L("\u0642\u064a\u062f \u062a\u0644\u0642\u0627\u0626\u064a \u0641\u064a \u0643\u0644 \u0645\u0642\u0631\u0631\u0627\u062a \u0647\u0630\u0647 \u0627\u0644\u0641\u0631\u0642\u0629", "Auto-enroll into all courses of their year")}</span>
          </label>
          <div class="mops-checklist" id="mi-crs-list" style="max-height:130px;">
            ${courses.map((c) => `
              <label class="mops-chk-row">
                <span><input type="checkbox" class="mi-crs-cb" value="${esc(c.id)}" style="width:auto;margin-inline-end:8px;" /> <b>${esc(c.courseCode || "")}</b> - ${esc(c.courseName || "")}</span>
                <span style="font-size:11px;color:var(--sh-muted);">Y${esc(c.academicYear || "1")}</span>
              </label>`).join("")}
          </div>
        </div>
        <div id="mi-preview-box"></div>
      `;

      const recomputePreview = () => {
        const cId = Number(mapArea.querySelector("#mi-c-id").value);
        const cNm = Number(mapArea.querySelector("#mi-c-name").value);
        const cYr = Number(mapArea.querySelector("#mi-c-yr").value);
        const cGr = Number(mapArea.querySelector("#mi-c-grp").value);
        const cMl = Number(mapArea.querySelector("#mi-c-mail").value);
        const defYr = mapArea.querySelector("#mi-def-yr").value;
        const seen = new Set();
        parsedRows = [];
        for (let r = hdrIdx + 1; r < currentGrid.length; r++) {
          const row = currentGrid[r] || [];
          const sid = String(row[cId] ?? "").replace(/\s+/g, "").trim();
          const name = String(row[cNm] ?? "").trim();
          if (!sid || sid.length < 3 || !/[0-9]/.test(sid) || seen.has(sid)) continue;
          seen.add(sid);
          parsedRows.push({
            studentId: sid,
            name: name || sid,
            academicYear: cYr >= 0 ? normalizeYear(row[cYr], defYr) : defYr,
            group: cGr >= 0 ? String(row[cGr] ?? "").trim() : "",
            email: cMl >= 0 ? String(row[cMl] ?? "").trim() : ""
          });
        }
        runBtn.disabled = parsedRows.length === 0;
        const pv = mapArea.querySelector("#mi-preview-box");
        pv.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:12.5px;font-weight:800;">
            <span>${L("\u0645\u0639\u0627\u064a\u0646\u0629 \u0623\u0648\u0644 6 \u0635\u0641\u0648\u0641 \u0635\u0627\u0644\u062d\u0629", "Preview (first 6 valid rows)")}</span>
            <span style="color:#22c55e;">${parsedRows.length} ${L("\u0637\u0627\u0644\u0628 \u062c\u0627\u0647\u0632 \u0644\u0644\u0631\u0641\u0639", "students ready")}</span>
          </div>
          <div style="overflow-x:auto;border:1px solid var(--sh-border);border-radius:10px;">
            <table class="mops-tbl">
              <thead><tr><th>ID</th><th>Name</th><th>Year</th><th>Group</th></tr></thead>
              <tbody>
                ${parsedRows.slice(0, 6).map((x) => `<tr><td>${esc(x.studentId)}</td><td>${esc(x.name)}</td><td>${esc(x.academicYear)}</td><td>${esc(x.group || "-")}</td></tr>`).join("")}
              </tbody>
            </table>
          </div>`;
      };

      mapArea.querySelector("#mi-sheet").onchange = (e) => renderMapper(e.target.value, null);
      mapArea.querySelector("#mi-hdr").onchange = (e) => renderMapper(sheetName, Number(e.target.value));
      ["#mi-c-id", "#mi-c-name", "#mi-c-yr", "#mi-c-grp", "#mi-c-mail", "#mi-def-yr"].forEach((sel) => {
        mapArea.querySelector(sel).onchange = recomputePreview;
      });
      recomputePreview();
    }

    async function handleFile(file) {
      if (!file) return;
      if (!window.XLSX) return toast("Excel library loading...", false);
      ov.querySelector("#mops-file-name").textContent = file.name + " (" + Math.round(file.size / 1024) + " KB)";
      const buf = await file.arrayBuffer();
      wb = XLSX.read(buf, { type: "array" });
      renderMapper(wb.SheetNames[0], null);
    }

    drop.onclick = () => inp.click();
    inp.onchange = (e) => handleFile(e.target.files[0]);
    drop.ondragover = (e) => { e.preventDefault(); drop.classList.add("dragover"); };
    drop.ondragleave = () => drop.classList.remove("dragover");
    drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove("dragover"); handleFile(e.dataTransfer.files[0]); };

    runBtn.onclick = async () => {
      if (!parsedRows.length) return;
      runBtn.disabled = true;
      const autoYr = Boolean(mapArea.querySelector("#mi-auto-yr-crs")?.checked);
      const pickedCrs = Array.from(mapArea.querySelectorAll(".mi-crs-cb:checked")).map((c) => c.value);
      const progWrap = ov.querySelector("#mops-prog-wrap");
      const progLbl = ov.querySelector("#mops-prog-lbl");
      const progBar = ov.querySelector("#mops-prog-bar");
      progWrap.style.display = "block";

      try {
        const ops = parsedRows.map((item) => {
          const ex = existingMap.get(item.studentId) || {};
          const yrCrs = autoYr ? courses.filter((c) => String(c.academicYear || "1") === String(item.academicYear)).map((c) => c.id) : [];
          const mergedCrs = [...new Set([...(Array.isArray(ex.enrolledCourses) ? ex.enrolledCourses : []), ...yrCrs, ...pickedCrs])];
          const nextSections = { ...(ex.sections || {}) };
          if (item.group) {
            for (const cid of [...yrCrs, ...pickedCrs]) {
              nextSections[cid] = { ...(nextSections[cid] || {}), group: item.group, groupName: item.group };
            }
          }
          return {
            type: "set",
            col: "students",
            id: item.studentId,
            data: {
              ...ex,
              studentId: item.studentId,
              name: item.name || ex.name || item.studentId,
              academicYear: item.academicYear,
              group: item.group || ex.group || "",
              email: item.email || ex.email || "",
              enrolledCourses: mergedCrs,
              sections: nextSections
            }
          };
        });

        await writeDocsBatch(ops, (pct) => {
          progLbl.textContent = L("\u062c\u0627\u0631\u064a \u0627\u0644\u062d\u0641\u0638 \u0648\u0627\u0644\u062a\u062d\u062f\u064a\u062b...", "Saving...") + " " + pct + "%";
          progBar.style.width = pct + "%";
        });
        toast(L("\u062a\u0645 \u0627\u0633\u062a\u064a\u0631\u0627\u062f \u0648\u062a\u062d\u062f\u064a\u062b \u0627\u0644\u0637\u0644\u0627\u0628 \u0628\u0646\u062c\u0627\u062d!", "Imported successfully!") + " (" + ops.length + ")");
        ov.remove();
        triggerNativeRefresh();
      } catch (e) {
        toast("Error: " + e.message, false);
        runBtn.disabled = false;
      }
    };
  }

  // 2) UNIVERSAL TRANSFER HUB (Years / Courses / Groups)
  async function openUniversalTransferHub() {
    const data = await fetchOverview(true).catch(() => ({ students: [], courses: [] }));
    const students = data.students || [];
    const courses = data.courses || [];

    const ov = openStudioModal(
      L("\u0645\u0631\u0643\u0632 \u0627\u0644\u0646\u0642\u0644 \u0648\u0627\u0644\u062a\u0631\u062d\u064a\u0644 \u0627\u0644\u0634\u0627\u0645\u0644 (\u0627\u0646\u0642\u0644 \u0623\u064a \u062d\u0627\u062c\u0629)", "Universal Transfer Hub"),
      "fa-solid fa-right-left",
      `
        <div class="mops-pills" id="mtr-tabs">
          <button type="button" class="mops-pill active" data-t="year"><i class="fa-solid fa-graduation-cap"></i> ${L("\u062a\u0631\u062d\u064a\u0644 \u0628\u064a\u0646 \u0627\u0644\u0641\u0631\u0642", "Transfer Year")}</button>
          <button type="button" class="mops-pill" data-t="course"><i class="fa-solid fa-book"></i> ${L("\u0646\u0642\u0644 \u0648\u0625\u0633\u0646\u0627\u062f \u0645\u0642\u0631\u0631\u0627\u062a", "Move / Assign Courses")}</button>
          <button type="button" class="mops-pill" data-t="group"><i class="fa-solid fa-layer-group"></i> ${L("\u0646\u0642\u0644 \u0645\u062c\u0645\u0648\u0639\u0627\u062a/\u0633\u0643\u0627\u0634\u0646", "Move Group / Section")}</button>
        </div>
        <div id="mtr-controls" class="mops-grid2"></div>
        <div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:7px;flex-wrap:wrap;">
            <input id="mtr-q" type="search" placeholder="${L("\u0628\u062d\u062b \u0633\u0631\u064a\u0639 \u0628\u0627\u0644\u0627\u0633\u0645 \u0623\u0648 \u0627\u0644\u0631\u0642\u0645 \u0627\u0644\u062c\u0627\u0645\u0639\u064a...", "Filter students...")}" style="flex:1;min-width:190px;padding:8px 11px;border-radius:10px;border:1.5px solid var(--sh-border);background:var(--input-bg,#10131a);color:var(--sh-text);" />
            <select id="mtr-yr-filt" style="padding:8px 10px;border-radius:10px;border:1.5px solid var(--sh-border);background:var(--input-bg,#10131a);color:var(--sh-text);font-weight:700;">
              <option value="ALL">${L("\u0643\u0644 \u0627\u0644\u0641\u0631\u0642", "All Years")}</option>
              <option value="1">${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u0623\u0648\u0644\u0649", "Year 1")}</option>
              <option value="2">${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u062b\u0627\u0646\u064a\u0629", "Year 2")}</option>
              <option value="3">${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u062b\u0627\u0644\u062b\u0629", "Year 3")}</option>
              <option value="4">${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u0631\u0627\u0628\u0639\u0629", "Year 4")}</option>
            </select>
            <button type="button" id="mtr-all" class="mops-btn" style="padding:7px 11px;">${L("\u062a\u062d\u062f\u064a\u062f \u0627\u0644\u0643\u0644", "Select All")}</button>
            <button type="button" id="mtr-none" class="mops-btn" style="padding:7px 11px;">${L("\u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u062a\u062d\u062f\u064a\u062f", "Clear")}</button>
            <span id="mtr-cnt" style="font-size:12px;font-weight:900;color:#FDE68A;">0 ${L("\u0645\u062d\u062f\u062f", "selected")}</span>
          </div>
          <div id="mtr-list" class="mops-checklist"></div>
        </div>
      `,
      `
        <button type="button" class="mops-btn mops-cancel">${L("\u0625\u0644\u063a\u0627\u0621", "Cancel")}</button>
        <button type="button" id="mtr-exec" class="mops-btn primary"><i class="fa-solid fa-bolt"></i> ${L("\u062a\u0646\u0641\u064a\u0630 \u0627\u0644\u0646\u0642\u0644 \u0627\u0644\u0622\u0646", "Execute Transfer")}</button>
      `,
      860
    );

    ov.querySelector(".mops-cancel").onclick = () => ov.remove();
    const ctrlBox = ov.querySelector("#mtr-controls");
    const listBox = ov.querySelector("#mtr-list");
    const qInp = ov.querySelector("#mtr-q");
    const yrFilt = ov.querySelector("#mtr-yr-filt");
    const cntEl = ov.querySelector("#mtr-cnt");
    const selected = new Set();
    let mode = "year";

    const courseOpts = courses.map((c) => `<option value="${esc(c.id)}">[Y${esc(c.academicYear || "1")}] ${esc(c.courseCode || "")} - ${esc(c.courseName || "")}</option>`).join("");

    function renderControls() {
      if (mode === "year") {
        ctrlBox.innerHTML = `
          <div class="mops-field">
            <label>${L("\u0625\u0644\u0649 \u0627\u0644\u0641\u0631\u0642\u0629:", "Move Selected Students to Year:")}</label>
            <select id="mtr-target-yr">
              <option value="1">${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u0623\u0648\u0644\u0649", "Year 1")}</option>
              <option value="2" selected>${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u062b\u0627\u0646\u064a\u0629", "Year 2")}</option>
              <option value="3">${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u062b\u0627\u0644\u062b\u0629", "Year 3")}</option>
              <option value="4">${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u0631\u0627\u0628\u0639\u0629", "Year 4")}</option>
            </select>
          </div>`;
      } else if (mode === "course") {
        ctrlBox.innerHTML = `
          <div class="mops-field">
            <label>${L("\u0646\u0648\u0639 \u0627\u0644\u0639\u0645\u0644\u064a\u0629 \u0639\u0644\u0649 \u0627\u0644\u0645\u0642\u0631\u0631\u0627\u062a:", "Course Action:")}</label>
            <select id="mtr-crs-op">
              <option value="add">${L("\u0625\u0636\u0627\u0641\u0629 \u0645\u0642\u0631\u0631 \u0644\u0644\u0637\u0644\u0627\u0628 \u0627\u0644\u0645\u062d\u062f\u062f\u064a\u0646", "Add Course")}</option>
              <option value="move">${L("\u0646\u0642\u0644 \u0645\u0646 \u0645\u0642\u0631\u0631 \u0625\u0644\u0649 \u0645\u0642\u0631\u0631 \u0622\u062e\u0631", "Move From -> To Course")}</option>
              <option value="remove">${L("\u0625\u0632\u0627\u0644\u0629 \u0645\u0642\u0631\u0631 \u0645\u0646 \u0627\u0644\u0637\u0644\u0627\u0628 \u0627\u0644\u0645\u062d\u062f\u062f\u064a\u0646", "Remove Course")}</option>
            </select>
          </div>
          <div class="mops-field" id="mtr-src-wrap" style="display:none;">
            <label>${L("\u0627\u0644\u0645\u0642\u0631\u0631 \u0627\u0644\u0645\u0635\u062f\u0631 (\u0627\u0644\u062d\u0627\u0644\u064a):", "From Course:")}</label>
            <select id="mtr-src-crs">${courseOpts}</select>
          </div>
          <div class="mops-field">
            <label>${L("\u0627\u0644\u0645\u0642\u0631\u0631 \u0627\u0644\u0647\u062f\u0641:", "Target Course:")}</label>
            <select id="mtr-dst-crs">${courseOpts}</select>
          </div>`;
        const opSel = ctrlBox.querySelector("#mtr-crs-op");
        opSel.onchange = () => {
          ctrlBox.querySelector("#mtr-src-wrap").style.display = opSel.value === "move" ? "block" : "none";
        };
      } else {
        ctrlBox.innerHTML = `
          <div class="mops-field">
            <label>${L("\u0627\u0644\u0645\u0642\u0631\u0631 (\u0627\u062e\u062a\u064a\u0627\u0631\u064a):", "Course (optional):")}</label>
            <select id="mtr-grp-crs"><option value="">${L("\u0627\u0644\u0645\u062c\u0645\u0648\u0639\u0629 \u0627\u0644\u0639\u0627\u0645\u0629 \u0644\u0644\u0637\u0627\u0644\u0628", "General Group")}</option>${courseOpts}</select>
          </div>
          <div class="mops-field">
            <label>${L("\u0627\u0633\u0645 \u0627\u0644\u0645\u062c\u0645\u0648\u0639\u0629 / \u0627\u0644\u0633\u0643\u0634\u0646 \u0627\u0644\u062c\u062f\u064a\u062f:", "New Group / Section Name:")}</label>
            <input id="mtr-new-grp" type="text" placeholder="Group A / Sec 1" />
          </div>`;
      }
    }

    function getVisibleStudents() {
      const q = qInp.value.trim().toLowerCase();
      const yf = yrFilt.value;
      return students.filter((s) => {
        if (yf !== "ALL" && String(s.academicYear || "1") !== yf) return false;
        if (!q) return true;
        return String(s.studentId || "").toLowerCase().includes(q) || String(s.name || "").toLowerCase().includes(q);
      });
    }

    function updateCnt() {
      cntEl.textContent = selected.size + " " + L("\u0645\u062d\u062f\u062f", "selected");
    }

    function renderList() {
      const vis = getVisibleStudents();
      if (!vis.length) {
        listBox.innerHTML = `<div style="padding:18px;text-align:center;color:var(--sh-muted);font-size:12.5px;">${L("\u0644\u0627 \u064a\u0648\u062c\u062f \u0637\u0644\u0627\u0628 \u0645\u0637\u0627\u0628\u0642\u0648\u0646", "No matching students")}</div>`;
        return;
      }
      listBox.innerHTML = vis.slice(0, 300).map((s) => {
        const sid = String(s.studentId || s.id);
        return `
          <label class="mops-chk-row">
            <span><input type="checkbox" class="mtr-cb" value="${esc(sid)}" ${selected.has(sid) ? "checked" : ""} style="width:auto;margin-inline-end:8px;" /> <b>${esc(sid)}</b> - ${esc(s.name || "")}</span>
            <span style="font-size:11px;color:var(--sh-muted);">Y${esc(s.academicYear || "1")} | ${esc(s.group || "-")}</span>
          </label>`;
      }).join("");
      listBox.querySelectorAll(".mtr-cb").forEach((cb) => {
        cb.onchange = () => {
          if (cb.checked) selected.add(cb.value);
          else selected.delete(cb.value);
          updateCnt();
        };
      });
    }

    ov.querySelectorAll("#mtr-tabs .mops-pill").forEach((p) => {
      p.onclick = () => {
        ov.querySelectorAll("#mtr-tabs .mops-pill").forEach((x) => x.classList.remove("active"));
        p.classList.add("active");
        mode = p.dataset.t;
        renderControls();
      };
    });
    qInp.oninput = renderList;
    yrFilt.onchange = renderList;
    ov.querySelector("#mtr-all").onclick = () => {
      getVisibleStudents().forEach((s) => selected.add(String(s.studentId || s.id)));
      renderList();
      updateCnt();
    };
    ov.querySelector("#mtr-none").onclick = () => {
      selected.clear();
      renderList();
      updateCnt();
    };

    renderControls();
    renderList();

    ov.querySelector("#mtr-exec").onclick = async () => {
      if (selected.size === 0) return toast(L("\u0627\u062e\u062a\u0631 \u0637\u0627\u0644\u0628\u0627\u064b \u0648\u0627\u062d\u062f\u0627\u064b \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644 \u0623\u0648\u0644\u0627\u064b.", "Select at least 1 student"), false);
      const stuMap = new Map(students.map((s) => [String(s.studentId || s.id), s]));
      const ops = [];

      for (const sid of selected) {
        const cur = stuMap.get(sid);
        if (!cur) continue;
        const next = { ...cur, enrolledCourses: [...(cur.enrolledCourses || [])], sections: { ...(cur.sections || {}) } };
        if (mode === "year") {
          next.academicYear = ctrlBox.querySelector("#mtr-target-yr").value;
        } else if (mode === "course") {
          const op = ctrlBox.querySelector("#mtr-crs-op").value;
          const dst = ctrlBox.querySelector("#mtr-dst-crs").value;
          const src = ctrlBox.querySelector("#mtr-src-crs")?.value || "";
          if (!dst) return toast(L("\u064a\u0631\u062c\u0649 \u0627\u0633\u062a\u0643\u0645\u0627\u0644 \u0627\u0644\u062d\u0642\u0648\u0644 \u0627\u0644\u0645\u0637\u0644\u0648\u0628\u0629.", "Pick a course"), false);
          if (op === "add") {
            if (!next.enrolledCourses.includes(dst)) next.enrolledCourses.push(dst);
          } else if (op === "remove") {
            next.enrolledCourses = next.enrolledCourses.filter((x) => x !== dst);
          } else if (op === "move") {
            next.enrolledCourses = next.enrolledCourses.filter((x) => x !== src);
            if (!next.enrolledCourses.includes(dst)) next.enrolledCourses.push(dst);
          }
        } else {
          const grp = String(ctrlBox.querySelector("#mtr-new-grp").value || "").trim();
          const cid = ctrlBox.querySelector("#mtr-grp-crs").value;
          if (!grp) return toast(L("\u064a\u0631\u062c\u0649 \u0627\u0633\u062a\u0643\u0645\u0627\u0644 \u0627\u0644\u062d\u0642\u0648\u0644 \u0627\u0644\u0645\u0637\u0644\u0648\u0628\u0629.", "Enter group name"), false);
          if (cid) {
            next.sections[cid] = { ...(next.sections[cid] || {}), group: grp, groupName: grp };
          } else {
            next.group = grp;
          }
        }
        ops.push({ type: "set", col: "students", id: sid, data: next });
      }

      const btn = ov.querySelector("#mtr-exec");
      btn.disabled = true;
      btn.textContent = L("\u062c\u0627\u0631\u064a \u0627\u0644\u062d\u0641\u0638 \u0648\u0627\u0644\u062a\u062d\u062f\u064a\u062b...", "Saving...");
      try {
        await writeDocsBatch(ops);
        toast(L("\u062a\u0645 \u062a\u0646\u0641\u064a\u0630 \u0627\u0644\u0646\u0642\u0644 \u0648\u062a\u062d\u062f\u064a\u062b \u0627\u0644\u0633\u062c\u0644\u0627\u062a \u0628\u0646\u062c\u0627\u062d!", "Transfer complete!") + " (" + ops.length + ")");
        ov.remove();
        triggerNativeRefresh();
      } catch (e) {
        toast("Error: " + e.message, false);
        btn.disabled = false;
      }
    };
  }

  // 3) UNIVERSAL QUICK ADD (Student / Course / Staff)
  async function openQuickAddModal() {
    const data = await fetchOverview(true).catch(() => ({ courses: [], staff: [] }));
    const courses = data.courses || [];
    const doctors = (data.staff || []).filter((s) => ["doctor", "admin", "coordinator"].includes(String(s.role || "").toLowerCase()));

    const ov = openStudioModal(
      L("\u0625\u0636\u0627\u0641\u0629 \u0633\u0631\u064a\u0639\u0629 (\u0637\u0627\u0644\u0628 / \u0645\u0642\u0631\u0631 / \u0639\u0636\u0648 \u0647\u064a\u0626\u0629 \u062a\u062f\u0631\u064a\u0633)", "Quick Add Center"),
      "fa-solid fa-circle-plus",
      `
        <div class="mops-pills" id="mqa-tabs">
          <button type="button" class="mops-pill active" data-t="stu"><i class="fa-solid fa-user-graduate"></i> ${L("\u0625\u0636\u0627\u0641\u0629 \u0637\u0627\u0644\u0628", "Add Student")}</button>
          <button type="button" class="mops-pill" data-t="crs"><i class="fa-solid fa-book-medical"></i> ${L("\u0625\u0636\u0627\u0641\u0629 \u0645\u0642\u0631\u0631", "Add Course")}</button>
          <button type="button" class="mops-pill" data-t="stf"><i class="fa-solid fa-user-tie"></i> ${L("\u0625\u0636\u0627\u0641\u0629 \u062f\u0643\u062a\u0648\u0631 / \u0645\u0639\u064a\u062f / \u0645\u0646\u0633\u0642", "Add Staff")}</button>
        </div>
        <div id="mqa-body"></div>
      `,
      `<button type="button" class="mops-btn mops-cancel">${L("\u0625\u063a\u0644\u0627\u0642", "Close")}</button>`,
      720
    );
    ov.querySelector(".mops-cancel").onclick = () => ov.remove();
    const box = ov.querySelector("#mqa-body");

    function showTab(t) {
      ov.querySelectorAll("#mqa-tabs .mops-pill").forEach((x) => x.classList.toggle("active", x.dataset.t === t));
      if (t === "stu") {
        box.innerHTML = `
          <div class="mops-grid2">
            <div class="mops-field"><label>${L("\u0627\u0644\u0631\u0642\u0645 \u0627\u0644\u062c\u0627\u0645\u0639\u064a *", "Student ID *")}</label><input id="qa-sid" type="text" dir="ltr" placeholder="26120001" /></div>
            <div class="mops-field"><label>${L("\u0627\u0633\u0645 \u0627\u0644\u0637\u0627\u0644\u0628 \u0631\u0628\u0627\u0639\u064a *", "Full Name *")}</label><input id="qa-sname" type="text" /></div>
            <div class="mops-field"><label>${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u062f\u0631\u0627\u0633\u064a\u0629", "Year")}</label>
              <select id="qa-syr"><option value="1">${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u0623\u0648\u0644\u0649", "Year 1")}</option><option value="2">${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u062b\u0627\u0646\u064a\u0629", "Year 2")}</option><option value="3">${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u062b\u0627\u0644\u062b\u0629", "Year 3")}</option><option value="4">${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u0631\u0627\u0628\u0639\u0629", "Year 4")}</option></select>
            </div>
            <div class="mops-field"><label>${L("\u0627\u0644\u0645\u062c\u0645\u0648\u0639\u0629 / \u0627\u0644\u0633\u0643\u0634\u0646 (\u0627\u062e\u062a\u064a\u0627\u0631\u064a)", "Group / Section")}</label><input id="qa-sgrp" type="text" placeholder="Group A" /></div>
          </div>
          <div class="mops-field" style="margin-top:10px;">
            <label>${L("\u0642\u064a\u062f \u0627\u0644\u0637\u0627\u0644\u0628 \u0641\u064a \u0627\u0644\u0645\u0642\u0631\u0631\u0627\u062a:", "Enroll in Courses:")}</label>
            <div class="mops-checklist" style="max-height:140px;">
              ${courses.map((c) => `<label class="mops-chk-row"><span><input type="checkbox" class="qa-scrs" value="${esc(c.id)}" style="width:auto;margin-inline-end:8px;" /> <b>${esc(c.courseCode)}</b> - ${esc(c.courseName)}</span><span style="font-size:11px;color:var(--sh-muted);">Y${esc(c.academicYear || "1")}</span></label>`).join("")}
            </div>
          </div>
          <div style="margin-top:12px;"><button type="button" id="qa-stu-save" class="mops-btn ok"><i class="fa-solid fa-check"></i> ${L("\u062d\u0641\u0638 \u0648\u0642\u064a\u062f \u0627\u0644\u0637\u0627\u0644\u0628 \u0641\u0648\u0631\u0627\u064b", "Save Student")}</button></div>
        `;
        box.querySelector("#qa-stu-save").onclick = async () => {
          const sid = box.querySelector("#qa-sid").value.trim();
          const name = box.querySelector("#qa-sname").value.trim();
          const yr = box.querySelector("#qa-syr").value;
          const grp = box.querySelector("#qa-sgrp").value.trim();
          const crs = Array.from(box.querySelectorAll(".qa-scrs:checked")).map((x) => x.value);
          if (!sid || !name) return toast(L("\u064a\u0631\u062c\u0649 \u0627\u0633\u062a\u0643\u0645\u0627\u0644 \u0627\u0644\u062d\u0642\u0648\u0644 \u0627\u0644\u0645\u0637\u0644\u0648\u0628\u0629.", "Fill required fields"), false);
          const sections = {};
          if (grp) crs.forEach((cid) => { sections[cid] = { group: grp, groupName: grp }; });
          try {
            await writeDocsBatch([{ type: "set", col: "students", id: sid, data: { studentId: sid, name, academicYear: yr, group: grp, enrolledCourses: crs, sections, createdAt: Date.now() } }]);
            toast(L("\u062a\u0645 \u0627\u0644\u062d\u0641\u0638 \u0628\u0646\u062c\u0627\u062d!", "Saved!"));
            ov.remove();
            triggerNativeRefresh();
          } catch (e) { toast("Error: " + e.message, false); }
        };
      } else if (t === "crs") {
        box.innerHTML = `
          <div class="mops-grid2">
            <div class="mops-field"><label>${L("\u0643\u0648\u062f \u0627\u0644\u0645\u0642\u0631\u0631 * (CSAI201)", "Course Code *")}</label><input id="qa-ccode" type="text" dir="ltr" placeholder="CSAI201" /></div>
            <div class="mops-field"><label>${L("\u0627\u0633\u0645 \u0627\u0644\u0645\u0642\u0631\u0631 *", "Course Name *")}</label><input id="qa-cname" type="text" /></div>
            <div class="mops-field"><label>${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u062f\u0631\u0627\u0633\u064a\u0629", "Year")}</label>
              <select id="qa-cyr"><option value="1">${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u0623\u0648\u0644\u0649", "Year 1")}</option><option value="2">${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u062b\u0627\u0646\u064a\u0629", "Year 2")}</option><option value="3">${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u062b\u0627\u0644\u062b\u0629", "Year 3")}</option><option value="4">${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u0631\u0627\u0628\u0639\u0629", "Year 4")}</option></select>
            </div>
            <div class="mops-field"><label>${L("\u0627\u0644\u062f\u0643\u062a\u0648\u0631 \u0627\u0644\u0645\u0633\u0624\u0648\u0644 *", "Doctor *")}</label>
              <select id="qa-cdoc">${doctors.map((d) => `<option value="${esc(d.uid || d.id)}">${esc(d.name || d.email)}</option>`).join("")}</select>
            </div>
            <div class="mops-field"><label>${L("\u0627\u0644\u0642\u0627\u0639\u0629 / \u0627\u0644\u0645\u062f\u0631\u062c", "Hall / Room")}</label><input id="qa-croom" type="text" placeholder="Hall 1" /></div>
            <div class="mops-field"><label>${L("\u0627\u0644\u064a\u0648\u0645", "Day")}</label>
              <select id="qa-cday"><option value="6">Saturday</option><option value="0">Sunday</option><option value="1">Monday</option><option value="2">Tuesday</option><option value="3">Wednesday</option><option value="4">Thursday</option></select>
            </div>
          </div>
          <div style="margin-top:12px;"><button type="button" id="qa-crs-save" class="mops-btn ok"><i class="fa-solid fa-check"></i> ${L("\u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u0645\u0642\u0631\u0631 \u0641\u0648\u0631\u0627\u064b", "Create Course")}</button></div>
        `;
        box.querySelector("#qa-crs-save").onclick = async () => {
          const code = box.querySelector("#qa-ccode").value.trim().toUpperCase();
          const name = box.querySelector("#qa-cname").value.trim();
          const yr = box.querySelector("#qa-cyr").value;
          const docId = box.querySelector("#qa-cdoc").value;
          const room = box.querySelector("#qa-croom").value.trim();
          const dayOfWeek = Number(box.querySelector("#qa-cday").value);
          if (!code || !name || !docId) return toast(L("\u064a\u0631\u062c\u0649 \u0627\u0633\u062a\u0643\u0645\u0627\u0644 \u0627\u0644\u062d\u0642\u0648\u0644 \u0627\u0644\u0645\u0637\u0644\u0648\u0628\u0629.", "Fill required fields"), false);
          const docObj = doctors.find((d) => String(d.uid || d.id) === docId);
          const cid = code.toLowerCase().replace(/[^a-z0-9]/g, "_");
          try {
            await writeDocsBatch([{
              type: "set", col: "courses", id: cid,
              data: { id: cid, courseCode: code, courseName: name, academicYear: yr, doctorId: docId, doctorName: docObj ? (docObj.name || docObj.email) : "", room, dayOfWeek, startTime: "09:00", endTime: "11:00", createdAt: Date.now() }
            }]);
            toast(L("\u062a\u0645 \u0627\u0644\u062d\u0641\u0638 \u0628\u0646\u062c\u0627\u062d!", "Course created!"));
            ov.remove();
            triggerNativeRefresh();
          } catch (e) { toast("Error: " + e.message, false); }
        };
      } else {
        box.innerHTML = `
          <div style="padding:18px;text-align:center;border:1px solid var(--sh-border);border-radius:14px;">
            <p style="font-size:13px;color:var(--sh-muted);margin-bottom:14px;">${L("\u0641\u062a\u062d \u0646\u0627\u0641\u0630\u0629 \u0625\u0646\u0634\u0627\u0621 \u062d\u0633\u0627\u0628 \u062f\u0643\u062a\u0648\u0631 \u0623\u0648 \u0645\u0639\u064a\u062f \u0623\u0648 \u0645\u0646\u0633\u0642 \u0645\u0639 \u062a\u0648\u0644\u064a\u062f \u0643\u0644\u0645\u0629 \u0645\u0631\u0648\u0631 \u0648\u0646\u0633\u062e \u0643\u0627\u0631\u062a \u0627\u0644\u0648\u0627\u062a\u0633\u0627\u0628.", "Open staff creation wizard with auto-password & WhatsApp card.")}</p>
            <button type="button" id="qa-open-stf" class="mops-btn primary"><i class="fa-solid fa-user-plus"></i> ${L("\u0641\u062a\u062d \u0646\u0627\u0641\u0630\u0629 \u0625\u0646\u0634\u0627\u0621 \u062d\u0633\u0627\u0628 \u0639\u0636\u0648 \u062c\u062f\u064a\u062f", "Open Add Staff Modal")}</button>
          </div>`;
        box.querySelector("#qa-open-stf").onclick = () => {
          ov.remove();
          document.getElementById("ap-btn-new-staff")?.click();
        };
      }
    }

    ov.querySelectorAll("#mqa-tabs .mops-pill").forEach((p) => { p.onclick = () => showTab(p.dataset.t); });
    showTab("stu");
  }

  // 4) COLLEGE EXCEL EXPORTER (.xlsx)
  async function openExcelExporter() {
    const data = await fetchOverview(true).catch(() => ({ students: [], courses: [] }));
    const students = data.students || [];
    const courses = data.courses || [];
    const cMap = new Map(courses.map((c) => [c.id, c.courseCode || c.courseName || c.id]));

    const ov = openStudioModal(
      L("\u062a\u0635\u062f\u064a\u0631 \u0628\u064a\u0627\u0646\u0627\u062a \u0627\u0644\u0643\u0644\u064a\u0629 (Excel .xlsx)", "Export College Excel (.xlsx)"),
      "fa-solid fa-file-export",
      `
        <div class="mops-grid2">
          <div class="mops-field">
            <label>${L("\u0646\u0637\u0627\u0642 \u0627\u0644\u062a\u0635\u062f\u064a\u0631:", "Export Scope:")}</label>
            <select id="mexp-scope">
              <option value="all">${L("\u0643\u0644 \u0637\u0644\u0627\u0628 \u0627\u0644\u0643\u0644\u064a\u0629", "All College Students")} (${students.length})</option>
              <option value="year">${L("\u062d\u0633\u0628 \u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u062f\u0631\u0627\u0633\u064a\u0629", "By Academic Year")}</option>
              <option value="course">${L("\u0637\u0644\u0627\u0628 \u0645\u0642\u0631\u0631 \u0645\u062d\u062f\u062f", "By Specific Course")}</option>
            </select>
          </div>
          <div class="mops-field" id="mexp-yr-w" style="display:none;">
            <label>${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u062f\u0631\u0627\u0633\u064a\u0629", "Year")}</label>
            <select id="mexp-yr"><option value="1">${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u0623\u0648\u0644\u0649", "Year 1")}</option><option value="2">${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u062b\u0627\u0646\u064a\u0629", "Year 2")}</option><option value="3">${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u062b\u0627\u0644\u062b\u0629", "Year 3")}</option><option value="4">${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u0631\u0627\u0628\u0639\u0629", "Year 4")}</option></select>
          </div>
          <div class="mops-field" id="mexp-crs-w" style="display:none;">
            <label>${L("\u0627\u0644\u0645\u0642\u0631\u0631:", "Course:")}</label>
            <select id="mexp-crs">${courses.map((c) => `<option value="${esc(c.id)}">${esc(c.courseCode)} - ${esc(c.courseName)}</option>`).join("")}</select>
          </div>
        </div>
      `,
      `
        <button type="button" class="mops-btn mops-cancel">${L("\u0625\u063a\u0644\u0627\u0642", "Close")}</button>
        <button type="button" id="mexp-go" class="mops-btn ok"><i class="fa-solid fa-download"></i> ${L("\u062a\u062d\u0645\u064a\u0644 \u0645\u0644\u0641 Excel \u0627\u0644\u0622\u0646", "Download Excel")}</button>
      `,
      560
    );
    ov.querySelector(".mops-cancel").onclick = () => ov.remove();
    const sc = ov.querySelector("#mexp-scope");
    sc.onchange = () => {
      ov.querySelector("#mexp-yr-w").style.display = sc.value === "year" ? "block" : "none";
      ov.querySelector("#mexp-crs-w").style.display = sc.value === "course" ? "block" : "none";
    };
    ov.querySelector("#mexp-go").onclick = () => {
      if (!window.XLSX) return toast("Excel library loading...", false);
      let list = students;
      let suffix = "All";
      if (sc.value === "year") {
        const y = ov.querySelector("#mexp-yr").value;
        list = students.filter((s) => String(s.academicYear || "1") === y);
        suffix = "Year_" + y;
      } else if (sc.value === "course") {
        const cid = ov.querySelector("#mexp-crs").value;
        list = students.filter((s) => (s.enrolledCourses || []).includes(cid));
        suffix = String(cMap.get(cid) || cid);
      }
      const rows = list.map((s, i) => ({
        "#": i + 1,
        "Student ID": s.studentId || s.id,
        "Name": s.name || "",
        "Year": s.academicYear || "1",
        "Group": s.group || "",
        "Enrolled Courses": (s.enrolledCourses || []).map((id) => cMap.get(id) || id).join(", "),
        "Email": s.email || ""
      }));
      const ws = XLSX.utils.json_to_sheet(rows);
      ws["!cols"] = [{ wch: 5 }, { wch: 15 }, { wch: 28 }, { wch: 8 }, { wch: 12 }, { wch: 32 }, { wch: 24 }];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Students");
      XLSX.writeFile(wb, `MUC_CSAI_${suffix}_${new Date().toISOString().slice(0, 10)}.xlsx`);
      toast(L("\u062a\u0645 \u062a\u0635\u062f\u064a\u0631 \u0645\u0644\u0641 Excel \u0628\u0646\u062c\u0627\u062d!", "Exported!") + " (" + list.length + ")");
      ov.remove();
    };
  }

  function mountOpsDock() {
    const content = document.getElementById("muc-as-content");
    const kpiStrip = document.getElementById("mas-kpi-strip");
    if (!content || !kpiStrip) return;
    injectOpsStyles();

    const yrSel = document.getElementById("table-filter-year");
    if (yrSel && !yrSel.dataset.mopsAllFixed) {
      yrSel.dataset.mopsAllFixed = "1";
      if (yrSel.value === "2") {
        yrSel.value = "ALL";
        yrSel.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }

    if (document.getElementById("mops-quick-dock")) return;
    const dock = document.createElement("section");
    dock.id = "mops-quick-dock";
    dock.innerHTML = `
      <button type="button" class="mops-qa-btn featured" id="mops-btn-import">
        <div class="mops-qa-ic green"><i class="fa-solid fa-file-excel"></i></div>
        <div><div class="mops-qa-t">${L("\u0631\u0641\u0639 \u0634\u064a\u062a \u0627\u0644\u0643\u0644\u064a\u0629 (Excel / CSV)", "Smart College Excel Import")}</div><div class="mops-qa-s">${L("\u0633\u062d\u0628 \u0648\u0625\u0641\u0644\u0627\u062a + \u0631\u0628\u0637 \u0623\u0639\u0645\u062f\u0629 \u062a\u0644\u0642\u0627\u0626\u064a", "Drag & drop any sheet + auto columns")}</div></div>
      </button>
      <button type="button" class="mops-qa-btn" id="mops-btn-transfer">
        <div class="mops-qa-ic amber"><i class="fa-solid fa-right-left"></i></div>
        <div><div class="mops-qa-t">${L("\u0646\u0642\u0644 \u0648\u062a\u0631\u062d\u064a\u0644 \u0634\u0627\u0645\u0644", "Universal Transfer Hub")}</div><div class="mops-qa-s">${L("\u0641\u0631\u0642 \u00b7 \u0645\u0642\u0631\u0631\u0627\u062a \u00b7 \u0633\u0643\u0627\u0634\u0646 \u0628\u0636\u063a\u0637\u0629", "Move years, courses & groups")}</div></div>
      </button>
      <button type="button" class="mops-qa-btn" id="mops-btn-add">
        <div class="mops-qa-ic crimson"><i class="fa-solid fa-circle-plus"></i></div>
        <div><div class="mops-qa-t">${L("\u0625\u0636\u0627\u0641\u0629 \u0633\u0631\u064a\u0639\u0629 (\u0637\u0627\u0644\u0628 / \u0645\u0642\u0631\u0631 / \u0639\u0636\u0648)", "Quick Add (Student/Course/Staff)")}</div><div class="mops-qa-s">${L("\u0625\u0646\u0634\u0627\u0621 \u0641\u0648\u0631\u064a \u0645\u0646 \u0623\u064a \u0645\u0643\u0627\u0646", "Create instantly from anywhere")}</div></div>
      </button>
      <button type="button" class="mops-qa-btn" id="mops-btn-export">
        <div class="mops-qa-ic blue"><i class="fa-solid fa-file-export"></i></div>
        <div><div class="mops-qa-t">${L("\u062a\u0635\u062f\u064a\u0631 \u0634\u064a\u062a Excel \u0644\u0644\u0643\u0644\u064a\u0629", "Export College Excel")}</div><div class="mops-qa-s">${L("\u0643\u0634\u0641 \u0645\u0646\u0633\u0651\u0642 \u062c\u0627\u0647\u0632 \u0644\u0644\u0637\u0628\u0627\u0639\u0629", "Formatted .xlsx ready to print")}</div></div>
      </button>
    `;
    kpiStrip.insertAdjacentElement("afterend", dock);

    dock.querySelector("#mops-btn-import").onclick = openSmartCollegeImporter;
    dock.querySelector("#mops-btn-transfer").onclick = openUniversalTransferHub;
    dock.querySelector("#mops-btn-add").onclick = openQuickAddModal;
    dock.querySelector("#mops-btn-export").onclick = openExcelExporter;
  }

  window.MUC_ADMIN_OPS = {
    openImporter: openSmartCollegeImporter,
    openTransfer: openUniversalTransferHub,
    openQuickAdd: openQuickAddModal,
    openExporter: openExcelExporter
  };

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      const s = document.getElementById("ap-global-search");
      if (s) { e.preventDefault(); s.focus(); s.select(); }
    }
  });

  setInterval(mountOpsDock, 700);
  setTimeout(mountOpsDock, 300);
})();
