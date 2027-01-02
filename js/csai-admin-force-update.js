// MUC CSAI Admin Force App Update Console (v17.11)
(function () {
  if (!document.getElementById("admin-app-view")) return;

  const isEn = () => (document.documentElement.lang || localStorage.getItem("muc_lang") || "ar").toLowerCase().startsWith("en");
  const L = (ar, en) => (isEn() ? en : ar);
  const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const getJwt = () => localStorage.getItem("muc_csai_jwt") || sessionStorage.getItem("muc_csai_jwt") || "";
  const authHdrs = () => ({ "Content-Type": "application/json", ...(getJwt() ? { Authorization: "Bearer " + getJwt() } : {}) });

  function toast(msg, ok = true) {
    let el = document.getElementById("mfu-toast");
    if (el) el.remove();
    el = document.createElement("div");
    el.id = "mfu-toast";
    el.dir = isEn() ? "ltr" : "rtl";
    el.style.cssText = `position:fixed;bottom:22px;inset-inline-start:22px;z-index:2147483646;background:${ok ? "#15803d" : "#b91c1c"};color:#fff;padding:11px 18px;border-radius:12px;font-size:13px;font-weight:800;box-shadow:0 14px 36px rgba(0,0,0,0.42);max-width:440px;`;
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => { el.style.opacity = "0"; el.style.transition = "opacity .25s"; setTimeout(() => el.remove(), 260); }, 4200);
  }

  async function openForceUpdateModal() {
    document.getElementById("mfu-overlay")?.remove();
    const cur = await fetch("/api/app/version?t=" + Date.now(), { cache: "no-store" })
      .then((r) => r.json())
      .catch(() => ({ version: 1, forcedAt: 0, note: "" }));

    const lastTimeStr = cur.forcedAt
      ? new Date(Number(cur.forcedAt)).toLocaleString(isEn() ? "en-US" : "ar-EG", { dateStyle: "medium", timeStyle: "short" })
      : L("\u0644\u0645 \u064a\u062a\u0645 \u0625\u0637\u0644\u0627\u0642 \u062a\u062d\u062f\u064a\u062b \u0625\u062c\u0628\u0627\u0631\u064a \u0628\u0639\u062f", "No forced update pushed yet");

    const ov = document.createElement("div");
    ov.id = "mfu-overlay";
    ov.dir = isEn() ? "ltr" : "rtl";
    ov.style.cssText = "position:fixed;inset:0;z-index:2147483625;background:rgba(8,10,15,0.82);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;";
    ov.innerHTML = `
      <div style="background:var(--sh-surface,#151820);color:var(--sh-text,#eef2f7);border:1px solid rgba(212,168,67,0.42);border-radius:20px;width:100%;max-width:560px;overflow:hidden;box-shadow:0 28px 80px rgba(0,0,0,0.66);">
        <div style="padding:16px 22px;border-bottom:1px solid var(--sh-border,#252b37);display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <div style="font-size:15.5px;font-weight:900;display:flex;align-items:center;gap:9px;">
            <i class="fa-solid fa-rocket" style="color:#D4A843;"></i>
            <span>${L("\u062f\u0641\u0639 \u062a\u062d\u062f\u064a\u062b \u0625\u062c\u0628\u0627\u0631\u064a \u0644\u0628\u0648\u0627\u0628\u0629 \u0627\u0644\u0637\u0627\u0644\u0628 (Force App Update)", "Force App Update for All Students")}</span>
          </div>
          <button type="button" id="mfu-x" style="border:1px solid var(--sh-border,#334155);background:var(--sh-surface-2,#1b1f2a);color:var(--sh-text,#eef2f7);border-radius:9px;padding:5px 11px;font-weight:800;cursor:pointer;">X</button>
        </div>

        <div style="padding:18px 22px;display:grid;gap:13px;">
          <p style="margin:0;font-size:12.5px;color:var(--sh-muted,#94a3b8);line-height:1.65;">${L("\u0628\u0645\u062c\u0631\u062f \u0627\u0644\u0636\u063a\u0637 \u0647\u0646\u0627\u060c \u0623\u064a \u0637\u0627\u0644\u0628 \u064a\u0641\u062a\u062d \u0627\u0644\u0628\u0648\u0627\u0628\u0629 (\u062d\u062a\u0649 \u0644\u0648 \u0645\u062b\u0628\u0651\u062a\u0647\u0627 \u0643\u062a\u0637\u0628\u064a\u0642 PWA) \u0633\u064a\u0645\u0633\u062d \u0643\u0627\u0634\u0647 \u0627\u0644\u0642\u062f\u064a\u0645 \u0648\u064a\u062d\u0645\u0651\u0644 \u0623\u062d\u062f\u062b \u0646\u0633\u062e\u0629 \u0625\u062c\u0628\u0627\u0631\u064a\u0627\u064b \u0628\u062f\u0648\u0646 \u062d\u0630\u0641 \u0645\u0644\u0641\u0627\u062a\u0647 \u0627\u0644\u0623\u0648\u0641\u0644\u0627\u064a\u0646.", "Every student opening the portal will automatically purge stale app caches and load the newest version while preserving all offline files.")}</p>

          <div style="background:rgba(212,168,67,0.09);border:1px solid rgba(212,168,67,0.30);border-radius:13px;padding:12px 14px;display:grid;gap:6px;font-size:12.5px;">
            <div style="display:flex;justify-content:space-between;gap:8px;">
              <span style="color:var(--sh-muted,#94a3b8);font-weight:700;">${L("\u0631\u0642\u0645 \u0627\u0644\u0625\u0635\u062f\u0627\u0631 \u0627\u0644\u062d\u0627\u0644\u064a:", "Current Version:")}</span>
              <span style="font-family:monospace;font-weight:900;color:#FDE68A;">v${esc(cur.version || 1)}</span>
            </div>
            <div style="display:flex;justify-content:space-between;gap:8px;">
              <span style="color:var(--sh-muted,#94a3b8);font-weight:700;">${L("\u0622\u062e\u0631 \u062a\u062d\u062f\u064a\u062b \u0625\u062c\u0628\u0627\u0631\u064a:", "Last Forced Update:")}</span>
              <span style="font-weight:800;">${esc(lastTimeStr)}</span>
            </div>
          </div>

          <div>
            <label style="display:block;font-size:11.5px;font-weight:800;color:var(--sh-muted,#94a3b8);margin-bottom:5px;">${L("\u0631\u0633\u0627\u0644\u0629 \u062a\u0638\u0647\u0631 \u0644\u0644\u0637\u0627\u0644\u0628 \u0623\u062b\u0646\u0627\u0621 \u0627\u0644\u062a\u062d\u062f\u064a\u062b (\u0627\u062e\u062a\u064a\u0627\u0631\u064a):", "Update message shown to students:")}</label>
            <input id="mfu-note" type="text" maxlength="140" value="${esc(L("\u062a\u0645 \u0625\u0637\u0644\u0627\u0642 \u062a\u062d\u062f\u064a\u062b \u062c\u062f\u064a\u062f \u0644\u0628\u0648\u0627\u0628\u0629 \u0627\u0644\u0637\u0627\u0644\u0628 \u2014 \u062c\u0627\u0631\u064a \u062a\u062d\u062f\u064a\u062b \u0627\u0644\u062a\u0637\u0628\u064a\u0642 \u062a\u0644\u0642\u0627\u0626\u064a\u0627\u064b...", "A new portal update is being installed automatically..."))}" style="width:100%;padding:9px 12px;border-radius:10px;border:1.5px solid var(--sh-border,#334155);background:var(--input-bg,#10131a);color:var(--sh-text,#eef2f7);font-weight:700;" />
          </div>

          <label style="display:flex;align-items:center;gap:9px;cursor:pointer;font-size:12.5px;font-weight:700;background:rgba(255,255,255,0.03);border:1px solid var(--sh-border,#252b37);padding:10px 12px;border-radius:11px;">
            <input id="mfu-push" type="checkbox" style="width:auto;" />
            <span>${L("\u0625\u0631\u0633\u0627\u0644 \u0625\u0634\u0639\u0627\u0631 \u0641\u0648\u0631\u064a (Web Push) \u0644\u0643\u0644 \u0627\u0644\u0645\u0648\u0628\u0627\u064a\u0644\u0627\u062a \u0628\u0648\u062c\u0648\u062f \u062a\u062d\u062f\u064a\u062b \u062c\u062f\u064a\u062f", "Also send a Web Push alert to all subscribed phones")}</span>
          </label>
        </div>

        <div style="padding:12px 22px;border-top:1px solid var(--sh-border,#252b37);display:flex;justify-content:flex-end;gap:10px;">
          <button type="button" id="mfu-cancel" style="border:1px solid var(--sh-border,#334155);background:var(--sh-surface-2,#1b1f2a);color:var(--sh-text,#eef2f7);padding:9px 16px;border-radius:10px;font-weight:800;cursor:pointer;">${L("\u0625\u063a\u0644\u0627\u0642", "Close")}</button>
          <button type="button" id="mfu-go" style="border:none;background:linear-gradient(135deg,#981829,#7A0C16);color:#fff;padding:9px 18px;border-radius:10px;font-weight:900;cursor:pointer;display:inline-flex;align-items:center;gap:7px;"><i class="fa-solid fa-bolt"></i> ${L("\u0625\u0637\u0644\u0627\u0642 \u0627\u0644\u062a\u062d\u062f\u064a\u062b \u0627\u0644\u0625\u062c\u0628\u0627\u0631\u064a \u0627\u0644\u0622\u0646", "Push Force Update Now")}</button>
        </div>
      </div>`;
    document.body.appendChild(ov);

    ov.querySelector("#mfu-x").onclick = () => ov.remove();
    ov.querySelector("#mfu-cancel").onclick = () => ov.remove();
    ov.onclick = (e) => { if (e.target === ov) ov.remove(); };

    ov.querySelector("#mfu-go").onclick = async () => {
      if (!confirm(L("\u0647\u0644 \u062a\u0631\u064a\u062f \u0625\u0637\u0644\u0627\u0642 \u062a\u062d\u062f\u064a\u062b \u0625\u062c\u0628\u0627\u0631\u064a \u0627\u0644\u0622\u0646 \u0644\u062c\u0645\u064a\u0639 \u0637\u0644\u0627\u0628 \u0627\u0644\u0643\u0644\u064a\u0629\u061f \u0633\u064a\u0639\u064a\u062f \u0627\u0644\u062a\u0637\u0628\u064a\u0642 \u062a\u062d\u0645\u064a\u0644 \u0646\u0641\u0633\u0647 \u062a\u0644\u0642\u0627\u0626\u064a\u0627\u064b \u0628\u0623\u062d\u062f\u062b \u0646\u0633\u062e\u0629 \u0639\u0646\u062f \u0643\u0644 \u0637\u0627\u0644\u0628.", "Push a mandatory update to all students now?"))) return;
      const btn = ov.querySelector("#mfu-go");
      btn.disabled = true;
      btn.textContent = L("\u062c\u0627\u0631\u064a \u0625\u0637\u0644\u0627\u0642 \u0627\u0644\u062a\u062d\u062f\u064a\u062b...", "Pushing update...");
      try {
        const note = ov.querySelector("#mfu-note").value.trim();
        const sendPush = Boolean(ov.querySelector("#mfu-push").checked);
        const res = await fetch("/api/admin/force-update", {
          method: "POST",
          headers: authHdrs(),
          body: JSON.stringify({ note, sendPush, pushTitle: L("\u062a\u062d\u062f\u064a\u062b \u062c\u062f\u064a\u062f \u0644\u0628\u0648\u0627\u0628\u0629 \u0627\u0644\u0637\u0627\u0644\u0628", "Student Portal Update Ready") })
        });
        const d = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(d.error || "HTTP " + res.status);
        toast(L("\u062a\u0645 \u0625\u0637\u0644\u0627\u0642 \u0627\u0644\u062a\u062d\u062f\u064a\u062b \u0627\u0644\u0625\u062c\u0628\u0627\u0631\u064a \u0628\u0646\u062c\u0627\u062d! \u0627\u0644\u0625\u0635\u062f\u0627\u0631 \u0627\u0644\u062c\u062f\u064a\u062f:", "Force update live! Version:") + " v" + d.version);
        ov.remove();
      } catch (e) {
        toast("Error: " + e.message, false);
        btn.disabled = false;
      }
    };
  }

  function mountForceUpdateBtn() {
    const nav = document.querySelector("#muc-as-sidebar .mas-nav-scroll");
    if (!nav || document.getElementById("mas-btn-force-update")) return;
    const anchor = document.getElementById("mas-btn-broadcast") || nav.querySelector('[data-cmd="ap-btn-new-staff"]');
    const btn = document.createElement("button");
    btn.id = "mas-btn-force-update";
    btn.type = "button";
    btn.className = "mas-nav-btn cmd-primary";
    btn.innerHTML = `<i class="fa-solid fa-rocket"></i><span>${L("\u062a\u062d\u062f\u064a\u062b \u0625\u062c\u0628\u0627\u0631\u064a \u0644\u0644\u0637\u0644\u0627\u0628", "Force Student Update")}</span>`;
    btn.onclick = () => {
      document.getElementById("muc-as-sidebar")?.classList.remove("open");
      document.getElementById("mas-backdrop")?.classList.remove("open");
      openForceUpdateModal();
    };
    if (anchor && anchor.parentNode === nav) nav.insertBefore(btn, anchor);
    else nav.appendChild(btn);
  }

  window.MUC_OPEN_FORCE_UPDATE = openForceUpdateModal;
  setInterval(mountForceUpdateBtn, 850);
  setTimeout(mountForceUpdateBtn, 450);
})();
