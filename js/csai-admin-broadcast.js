// MUC CSAI Faculty-Wide & Year-Specific Push Broadcast Console (v17.9)
(function () {
  if (!document.getElementById("admin-app-view")) return;

  const isEn = () => (document.documentElement.lang || localStorage.getItem("muc_lang") || "ar").toLowerCase().startsWith("en");
  const L = (ar, en) => (isEn() ? en : ar);
  const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const getJwt = () => localStorage.getItem("muc_csai_jwt") || sessionStorage.getItem("muc_csai_jwt") || "";
  const authHdrs = () => ({ "Content-Type": "application/json", ...(getJwt() ? { Authorization: "Bearer " + getJwt() } : {}) });

  function showToast(msg, ok = true) {
    let el = document.getElementById("mbc-toast");
    if (el) el.remove();
    el = document.createElement("div");
    el.id = "mbc-toast";
    el.dir = isEn() ? "ltr" : "rtl";
    el.style.cssText = `position:fixed;bottom:22px;inset-inline-start:22px;z-index:2147483646;background:${ok ? "#15803d" : "#b91c1c"};color:#fff;padding:11px 18px;border-radius:12px;font-size:13px;font-weight:800;box-shadow:0 14px 36px rgba(0,0,0,0.42);max-width:430px;`;
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => { el.style.opacity = "0"; el.style.transition = "opacity .25s"; setTimeout(() => el.remove(), 260); }, 4200);
  }

  async function openBroadcastModal() {
    document.getElementById("mbc-overlay")?.remove();
    const [sumRes, ovRes] = await Promise.all([
      fetch("/api/push/subscribers-summary", { headers: authHdrs() }).then((r) => r.json()).catch(() => ({ ok: false, totalDevices: 0, uniqueStudents: 0, byYear: {} })),
      fetch("/api/admin/overview", { headers: authHdrs() }).then((r) => r.json()).catch(() => ({ courses: [] }))
    ]);
    const courses = ovRes.courses || [];
    const byY = sumRes.byYear || { "1": 0, "2": 0, "3": 0, "4": 0 };

    const ov = document.createElement("div");
    ov.id = "mbc-overlay";
    ov.dir = isEn() ? "ltr" : "rtl";
    ov.style.cssText = "position:fixed;inset:0;z-index:2147483620;background:rgba(8,10,15,0.82);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;";
    ov.innerHTML = `
      <div style="background:var(--sh-surface,#151820);color:var(--sh-text,#eef2f7);border:1px solid rgba(212,168,67,0.38);border-radius:20px;width:100%;max-width:680px;max-height:90vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 28px 80px rgba(0,0,0,0.65);">
        <div style="padding:16px 22px;border-bottom:1px solid var(--sh-border,#252b37);display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <div style="font-size:15.5px;font-weight:900;display:flex;align-items:center;gap:9px;">
            <i class="fa-solid fa-bullhorn" style="color:#D4A843;"></i>
            <span>${L("\u0625\u0631\u0633\u0627\u0644 \u0625\u0634\u0639\u0627\u0631 \u0641\u0648\u0631\u064a \u0644\u0644\u0643\u0644\u064a\u0629 (Web Push Broadcast)", "Faculty Broadcast Push Notification")}</span>
          </div>
          <button type="button" id="mbc-x" style="border:1px solid var(--sh-border,#334155);background:var(--sh-surface-2,#1b1f2a);color:var(--sh-text,#eef2f7);border-radius:9px;padding:5px 11px;font-weight:800;cursor:pointer;">X</button>
        </div>

        <div style="padding:18px 22px;overflow-y:auto;display:grid;gap:13px;">
          <div style="background:rgba(212,168,67,0.10);border:1px solid rgba(212,168,67,0.32);border-radius:13px;padding:11px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:12.5px;">
            <span><i class="fa-solid fa-tower-broadcast" style="color:#D4A843;margin-inline-end:6px;"></i><b>${L("\u0627\u0644\u0623\u062c\u0647\u0632\u0629 \u0627\u0644\u0645\u0634\u062a\u0631\u0643\u0629 \u062d\u0627\u0644\u064a\u0627\u064b:", "Subscribed Devices:")}</b></span>
            <span style="font-weight:900;color:#FDE68A;">${Number(sumRes.totalDevices || 0)} ${L("\u062c\u0647\u0627\u0632", "devices")} (${Number(sumRes.uniqueStudents || 0)} ${L("\u0637\u0627\u0644\u0628", "students")})</span>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;">
            <div>
              <label style="display:block;font-size:11.5px;font-weight:800;color:var(--sh-muted,#94a3b8);margin-bottom:5px;">${L("\u0627\u0644\u062c\u0645\u0647\u0648\u0631 \u0627\u0644\u0645\u0633\u062a\u0647\u062f\u0641:", "Target Audience:")}</label>
              <select id="mbc-scope" style="width:100%;padding:9px 11px;border-radius:10px;border:1.5px solid var(--sh-border,#334155);background:var(--input-bg,#10131a);color:var(--sh-text,#eef2f7);font-weight:700;">
                <option value="ALL">${L("\u0643\u0644 \u0637\u0644\u0627\u0628 \u0627\u0644\u0643\u0644\u064a\u0629 (\u0627\u0644\u062c\u0645\u064a\u0639)", "All Faculty Students")} (${Number(sumRes.totalDevices || 0)})</option>
                <option value="YEAR:1">${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u0623\u0648\u0644\u0649 \u0641\u0642\u0637", "Year 1 Only")} (${Number(byY["1"] || 0)})</option>
                <option value="YEAR:2">${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u062b\u0627\u0646\u064a\u0629 \u0641\u0642\u0637", "Year 2 Only")} (${Number(byY["2"] || 0)})</option>
                <option value="YEAR:3">${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u062b\u0627\u0644\u062b\u0629 \u0641\u0642\u0637", "Year 3 Only")} (${Number(byY["3"] || 0)})</option>
                <option value="YEAR:4">${L("\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u0631\u0627\u0628\u0639\u0629 \u0641\u0642\u0637", "Year 4 Only")} (${Number(byY["4"] || 0)})</option>
                <option value="COURSE">${L("\u0637\u0644\u0627\u0628 \u0645\u0642\u0631\u0631 \u0645\u062d\u062f\u062f...", "Specific Course...")}</option>
              </select>
            </div>
            <div id="mbc-crs-wrap" style="display:none;">
              <label style="display:block;font-size:11.5px;font-weight:800;color:var(--sh-muted,#94a3b8);margin-bottom:5px;">${L("\u0627\u062e\u062a\u0631 \u0627\u0644\u0645\u0642\u0631\u0631:", "Select Course:")}</label>
              <select id="mbc-crs" style="width:100%;padding:9px 11px;border-radius:10px;border:1.5px solid var(--sh-border,#334155);background:var(--input-bg,#10131a);color:var(--sh-text,#eef2f7);font-weight:700;">
                ${courses.map((c) => `<option value="${esc(c.id)}">${esc(c.courseCode || "")} - ${esc(c.courseName || "")}</option>`).join("")}
              </select>
            </div>
          </div>

          <div>
            <div style="font-size:11.5px;font-weight:800;color:var(--sh-muted,#94a3b8);margin-bottom:6px;">${L("\u0642\u0648\u0627\u0644\u0628 \u0633\u0631\u064a\u0639\u0629 (\u0627\u062e\u062a\u064a\u0627\u0631\u064a):", "Quick Templates:")}</div>
            <div style="display:flex;gap:7px;flex-wrap:wrap;">
              <button type="button" class="mbc-tpl" data-k="holiday" style="border:1px solid var(--sh-border,#334155);background:var(--sh-surface-2,#1b1f2a);color:var(--sh-text,#eef2f7);padding:6px 11px;border-radius:9px;font-size:11.5px;font-weight:800;cursor:pointer;">${L("\u0625\u062c\u0627\u0632\u0629 \u0637\u0627\u0631\u0626\u0629", "Holiday")}</button>
              <button type="button" class="mbc-tpl" data-k="exam" style="border:1px solid var(--sh-border,#334155);background:var(--sh-surface-2,#1b1f2a);color:var(--sh-text,#eef2f7);padding:6px 11px;border-radius:9px;font-size:11.5px;font-weight:800;cursor:pointer;">${L("\u062a\u0646\u0628\u064a\u0647 \u0627\u0645\u062a\u062d\u0627\u0646\u0627\u062a", "Exams Alert")}</button>
              <button type="button" class="mbc-tpl" data-k="sched" style="border:1px solid var(--sh-border,#334155);background:var(--sh-surface-2,#1b1f2a);color:var(--sh-text,#eef2f7);padding:6px 11px;border-radius:9px;font-size:11.5px;font-weight:800;cursor:pointer;">${L("\u062a\u0639\u062f\u064a\u0644 \u062c\u062f\u0648\u0644", "Schedule Update")}</button>
              <button type="button" class="mbc-tpl" data-k="urgent" style="border:1px solid var(--sh-border,#334155);background:var(--sh-surface-2,#1b1f2a);color:var(--sh-text,#eef2f7);padding:6px 11px;border-radius:9px;font-size:11.5px;font-weight:800;cursor:pointer;">${L("\u0625\u0639\u0644\u0627\u0646 \u0639\u0627\u062c\u0644", "Urgent Notice")}</button>
            </div>
          </div>

          <div>
            <label style="display:block;font-size:11.5px;font-weight:800;color:var(--sh-muted,#94a3b8);margin-bottom:5px;">${L("\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0625\u0634\u0639\u0627\u0631 *", "Notification Title *")}</label>
            <input id="mbc-title" type="text" maxlength="95" placeholder="${L("\u0645\u062b\u0627\u0644: \u0625\u0639\u0644\u0627\u0646 \u0647\u0627\u0645 \u0645\u0646 \u0639\u0645\u064a\u062f \u0627\u0644\u0643\u0644\u064a\u0629", "e.g. Official Notice from Faculty Dean")}" style="width:100%;padding:9px 12px;border-radius:10px;border:1.5px solid var(--sh-border,#334155);background:var(--input-bg,#10131a);color:var(--sh-text,#eef2f7);font-weight:700;" />
          </div>

          <div>
            <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:800;color:var(--sh-muted,#94a3b8);margin-bottom:5px;">
              <span>${L("\u0646\u0635 \u0627\u0644\u0631\u0633\u0627\u0644\u0629 * (\u062d\u062f \u0623\u0642\u0635\u0649 180 \u062d\u0631\u0641)", "Message Body * (max 180 chars)")}</span>
              <span id="mbc-len" style="font-family:monospace;">0 / 180</span>
            </div>
            <textarea id="mbc-body" rows="3" maxlength="180" placeholder="${L("\u0627\u0643\u062a\u0628 \u0627\u0644\u0631\u0633\u0627\u0644\u0629 \u0627\u0644\u062a\u064a \u0633\u062a\u0638\u0647\u0631 \u0639\u0644\u0649 \u0634\u0627\u0634\u0629 \u0645\u0648\u0628\u0627\u064a\u0644 \u0627\u0644\u0637\u0644\u0627\u0628...", "Write the push notification text...")}" style="width:100%;padding:9px 12px;border-radius:10px;border:1.5px solid var(--sh-border,#334155);background:var(--input-bg,#10131a);color:var(--sh-text,#eef2f7);font-weight:600;resize:vertical;"></textarea>
          </div>

          <div style="background:rgba(15,23,42,0.55);border:1px solid var(--sh-border,#252b37);border-radius:14px;padding:12px 14px;">
            <div style="font-size:11px;font-weight:800;color:var(--sh-muted,#94a3b8);margin-bottom:8px;">${L("\u0645\u0639\u0627\u064a\u0646\u0629 \u0634\u0643\u0644 \u0627\u0644\u0625\u0634\u0639\u0627\u0631 \u0639\u0644\u0649 \u0645\u0648\u0628\u0627\u064a\u0644 \u0627\u0644\u0637\u0627\u0644\u0628:", "Live Mobile Notification Preview:")}</div>
            <div style="background:#1c212c;border:1px solid rgba(255,255,255,0.10);border-radius:13px;padding:10px 12px;display:flex;align-items:flex-start;gap:10px;">
              <img src="./assets/images/logo.jpg" alt="MUC" style="width:36px;height:36px;border-radius:9px;object-fit:cover;background:#fff;flex-shrink:0;" />
              <div style="min-width:0;flex:1;">
                <div style="font-size:10.5px;color:#94a3b8;font-weight:700;">${L("\u0628\u0648\u0627\u0628\u0629 \u062c\u0627\u0645\u0639\u0629 \u0645\u0627\u064a\u0648 \u00b7 \u0627\u0644\u0622\u0646", "MUC Portal | Now")}</div>
                <div id="mbc-pv-t" style="font-size:13px;font-weight:900;color:#fff;margin-top:2px;">-</div>
                <div id="mbc-pv-b" style="font-size:12px;color:#cbd5e1;margin-top:2px;line-height:1.45;">-</div>
              </div>
            </div>
          </div>
        </div>

        <div style="padding:12px 22px;border-top:1px solid var(--sh-border,#252b37);display:flex;justify-content:flex-end;gap:10px;">
          <button type="button" id="mbc-cancel" style="border:1px solid var(--sh-border,#334155);background:var(--sh-surface-2,#1b1f2a);color:var(--sh-text,#eef2f7);padding:9px 16px;border-radius:10px;font-weight:800;cursor:pointer;">${L("\u0625\u063a\u0644\u0627\u0642", "Close")}</button>
          <button type="button" id="mbc-send" style="border:none;background:linear-gradient(135deg,#981829,#7A0C16);color:#fff;padding:9px 18px;border-radius:10px;font-weight:900;cursor:pointer;display:inline-flex;align-items:center;gap:7px;"><i class="fa-solid fa-paper-plane"></i> ${L("\u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0625\u0634\u0639\u0627\u0631 \u0627\u0644\u0641\u0648\u0631\u064a \u0627\u0644\u0622\u0646", "Send Push Broadcast Now")}</button>
        </div>
      </div>`;
    document.body.appendChild(ov);

    const tInp = ov.querySelector("#mbc-title");
    const bInp = ov.querySelector("#mbc-body");
    const scSel = ov.querySelector("#mbc-scope");
    const crsWrap = ov.querySelector("#mbc-crs-wrap");
    const pvT = ov.querySelector("#mbc-pv-t");
    const pvB = ov.querySelector("#mbc-pv-b");
    const lenEl = ov.querySelector("#mbc-len");

    const syncPv = () => {
      pvT.textContent = tInp.value.trim() || "-";
      pvB.textContent = bInp.value.trim() || "-";
      lenEl.textContent = bInp.value.length + " / 180";
    };
    tInp.oninput = syncPv;
    bInp.oninput = syncPv;
    scSel.onchange = () => { crsWrap.style.display = scSel.value === "COURSE" ? "block" : "none"; };

    const TPLS = {
      holiday: [
        L("\u062a\u0646\u0628\u064a\u0647 \u0639\u0627\u062c\u0644 \u2014 \u0625\u062c\u0627\u0632\u0629 \u0631\u0633\u0645\u064a\u0629", "Official Holiday Notice"),
        L("\u062a\u0639\u0644\u0646 \u0625\u062f\u0627\u0631\u0629 \u0627\u0644\u0643\u0644\u064a\u0629 \u062a\u0639\u0644\u064a\u0642 \u0627\u0644\u062f\u0631\u0627\u0633\u0629 \u063a\u062f\u0627\u064b \u0646\u0638\u0631\u0627\u064b \u0644\u0644\u0625\u062c\u0627\u0632\u0629 \u0627\u0644\u0631\u0633\u0645\u064a\u0629\u060c \u0648\u062a\u064f\u0633\u062a\u0623\u0646\u0641 \u0627\u0644\u0645\u062d\u0627\u0636\u0631\u0627\u062a \u0641\u064a \u0645\u0648\u0639\u062f\u0647\u0627 \u0627\u0644\u062a\u0627\u0644\u064a.", "Classes are suspended tomorrow for an official holiday.")
      ],
      exam: [
        L("\u062a\u0646\u0628\u064a\u0647 \u0647\u0627\u0645 \u0628\u062e\u0635\u0648\u0635 \u0627\u0644\u0627\u0645\u062a\u062d\u0627\u0646\u0627\u062a", "Important Exams Alert"),
        L("\u064a\u0631\u062c\u0649 \u0645\u0631\u0627\u062c\u0639\u0629 \u062c\u062f\u0648\u0644 \u0627\u0644\u0627\u0645\u062a\u062d\u0627\u0646\u0627\u062a \u0627\u0644\u0645\u062d\u062f\u0651\u062b \u0648\u0627\u0644\u0627\u0644\u062a\u0632\u0627\u0645 \u0628\u0627\u0644\u062d\u0636\u0648\u0631 \u0642\u0628\u0644 \u0645\u0648\u0639\u062f \u0627\u0644\u0644\u062c\u0646\u0629 \u0628\u0640 20 \u062f\u0642\u064a\u0642\u0629 \u0628\u0627\u0644\u0643\u0627\u0631\u0646\u064a\u0647 \u0627\u0644\u062c\u0627\u0645\u0639\u064a.", "Please review the updated exam schedule and bring your university ID.")
      ],
      sched: [
        L("\u062a\u062d\u062f\u064a\u062b \u0641\u064a \u0627\u0644\u062c\u062f\u0648\u0644 \u0627\u0644\u062f\u0631\u0627\u0633\u064a", "Timetable Update"),
        L("\u062a\u0645 \u062a\u062d\u062f\u064a\u062b \u0645\u0648\u0627\u0639\u064a\u062f \u0628\u0639\u0636 \u0627\u0644\u0645\u062d\u0627\u0636\u0631\u0627\u062a \u0648\u0627\u0644\u0633\u0643\u0627\u0634\u0646 \u2014 \u064a\u0631\u062c\u0649 \u0641\u062a\u062d \u062a\u0628\u0648\u064a\u0628 \u0627\u0644\u062c\u062f\u0648\u0644 \u0641\u064a \u0628\u0648\u0627\u0628\u0629 \u0627\u0644\u0637\u0627\u0644\u0628 \u0644\u0644\u0627\u0637\u0644\u0627\u0639.", "Lecture and section timings have been updated in the Student Portal.")
      ],
      urgent: [
        L("\u0625\u0639\u0644\u0627\u0646 \u0647\u0627\u0645 \u0645\u0646 \u0625\u062f\u0627\u0631\u0629 \u0627\u0644\u0643\u0644\u064a\u0629", "Urgent Faculty Notice"),
        L("\u064a\u0631\u062c\u0649 \u0645\u0646 \u062c\u0645\u064a\u0639 \u0627\u0644\u0637\u0644\u0627\u0628 \u0645\u062a\u0627\u0628\u0639\u0629 \u0627\u0644\u062a\u062d\u062f\u064a\u062b\u0627\u062a \u0627\u0644\u062c\u062f\u064a\u062f\u0629 \u0641\u064a \u0628\u0648\u0627\u0628\u0629 \u0627\u0644\u0637\u0627\u0644\u0628 \u0627\u0644\u064a\u0648\u0645.", "Please check the latest announcements in your Student Portal today.")
      ]
    };
    ov.querySelectorAll(".mbc-tpl").forEach((b) => {
      b.onclick = () => {
        const pair = TPLS[b.dataset.k];
        if (pair) { tInp.value = pair[0]; bInp.value = pair[1]; syncPv(); }
      };
    });

    ov.querySelector("#mbc-x").onclick = () => ov.remove();
    ov.querySelector("#mbc-cancel").onclick = () => ov.remove();
    ov.onclick = (e) => { if (e.target === ov) ov.remove(); };

    ov.querySelector("#mbc-send").onclick = async () => {
      const title = tInp.value.trim();
      const body = bInp.value.trim();
      if (!title || !body) return showToast(L("\u064a\u0631\u062c\u0649 \u0643\u062a\u0627\u0628\u0629 \u0639\u0646\u0648\u0627\u0646 \u0648\u0646\u0635 \u0627\u0644\u0625\u0634\u0639\u0627\u0631 \u0623\u0648\u0644\u0627\u064b.", "Enter title and message first"), false);
      if (!confirm(L("\u0647\u0644 \u0623\u0646\u062a \u0645\u062a\u0623\u0643\u062f \u0645\u0646 \u0625\u0631\u0633\u0627\u0644 \u0647\u0630\u0627 \u0627\u0644\u0625\u0634\u0639\u0627\u0631 \u0627\u0644\u0641\u0648\u0631\u064a \u0625\u0644\u0649 \u0627\u0644\u0645\u0648\u0628\u0627\u064a\u0644\u0627\u062a \u0627\u0644\u0645\u0633\u062a\u0647\u062f\u0641\u0629 \u0627\u0644\u0622\u0646\u061f", "Send this live push notification now?"))) return;

      const scope = scSel.value === "COURSE" ? ("COURSE:" + ov.querySelector("#mbc-crs").value) : scSel.value;
      const btn = ov.querySelector("#mbc-send");
      btn.disabled = true;
      btn.textContent = L("\u062c\u0627\u0631\u064a \u0627\u0644\u0625\u0631\u0633\u0627\u0644...", "Sending...");
      try {
        const res = await fetch("/api/push/broadcast", {
          method: "POST",
          headers: authHdrs(),
          body: JSON.stringify({ scope, title, body })
        });
        const d = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(d.error || "HTTP " + res.status);
        if (Number(d.total || 0) === 0) {
          showToast(L("\u0644\u0627 \u062a\u0648\u062c\u062f \u0623\u062c\u0647\u0632\u0629 \u0645\u0634\u062a\u0631\u0643\u0629 \u0641\u064a \u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062a \u0636\u0645\u0646 \u0647\u0630\u0647 \u0627\u0644\u0641\u0626\u0629 \u062d\u0627\u0644\u064a\u0627\u064b.", "No subscribed devices in this target group yet."), false);
        } else {
          showToast(L("\u062a\u0645 \u0625\u0637\u0644\u0627\u0642 \u0627\u0644\u0625\u0634\u0639\u0627\u0631 \u0627\u0644\u0641\u0648\u0631\u064a \u0628\u0646\u062c\u0627\u062d!", "Broadcast launched!") + ` (${d.total} ${L("\u062c\u0647\u0627\u0632", "devices")})`);
        }
        ov.remove();
      } catch (e) {
        showToast("Error: " + e.message, false);
        btn.disabled = false;
      }
    };
  }

  function mountBroadcastButton() {
    const nav = document.querySelector("#muc-as-sidebar .mas-nav-scroll");
    if (!nav || document.getElementById("mas-btn-broadcast")) return;
    const anchor = nav.querySelector('[data-cmd="ap-btn-new-staff"]');
    const btn = document.createElement("button");
    btn.id = "mas-btn-broadcast";
    btn.type = "button";
    btn.className = "mas-nav-btn cmd-primary";
    btn.innerHTML = `<i class="fa-solid fa-bullhorn"></i><span>${L("\u0625\u0634\u0639\u0627\u0631 \u0639\u0627\u0645 \u0644\u0644\u0643\u0644\u064a\u0629 / \u0641\u0631\u0642\u0629", "Faculty Push Broadcast")}</span>`;
    btn.onclick = () => {
      document.getElementById("muc-as-sidebar")?.classList.remove("open");
      document.getElementById("mas-backdrop")?.classList.remove("open");
      openBroadcastModal();
    };
    if (anchor && anchor.parentNode === nav) nav.insertBefore(btn, anchor);
    else nav.appendChild(btn);
  }

  window.MUC_OPEN_BROADCAST = openBroadcastModal;
  setInterval(mountBroadcastButton, 800);
  setTimeout(mountBroadcastButton, 400);
})();
