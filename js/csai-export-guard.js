// MUC CSAI Doctor & TA Excel/CSV Export Guard (Cooldown 60s + Daily Quota 15 + Audit Log)
import { CONFIG } from "./config.js";
import { getStoredToken } from "./cf-auth.js";

const API = CONFIG.apiBaseUrl;
const COOLDOWN_MS = 60 * 1000;
const LS_LAST_EXP = "muc_csai_last_export_ts";
let checking = false;
let bypassOnce = false;

function getCurrentUser() {
  try {
    const raw = localStorage.getItem("muc_csai_user") || sessionStorage.getItem("muc_csai_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function isAdminUser() {
  const u = getCurrentUser();
  if (!u) return false;
  const em = String(u.email || "").toLowerCase();
  return u.role === "admin" || ["csai.dean.admin@muc.edu.eg", "muc.dean.admin@muc.edu.eg", "admin@muc.edu.eg"].includes(em);
}

function notifyGuard(msg, kind) {
  if (typeof window.showToast === "function") {
    window.showToast(msg, kind === "err" ? "danger" : kind === "warn" ? "warning" : "info");
    return;
  }
  const prev = document.getElementById("muc-eg-toast");
  if (prev) prev.remove();
  const el = document.createElement("div");
  el.id = "muc-eg-toast";
  const bg = kind === "err" ? "#991b1b" : kind === "warn" ? "#92400e" : "#0f172a";
  el.style.cssText = `position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:999999;background:${bg};color:#fff;padding:12px 18px;border-radius:12px;font-size:13px;font-weight:800;box-shadow:0 14px 36px rgba(0,0,0,0.34);max-width:92vw;text-align:center;direction:rtl;font-family:inherit;`;
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => { if (el.parentNode) el.remove(); }, 4600);
}

function isExportTrigger(target) {
  if (!target || typeof target.closest !== "function") return null;
  const el = target.closest(
    "#btn-export-sheet-csv, #btn-export-grades-excel, #btn-export-csv, [data-ctx-action='export-grades-excel'], [data-ctx-action='export-sheet-csv']"
  );
  if (el) return el;

  const btn = target.closest("button");
  if (btn) {
    const txt = (btn.textContent || "").trim();
    if (/تصدير\s*(إكسيل|شيت|النتائج|CSV|Excel)|Export\s*(Excel|CSV|Grades|Results)/i.test(txt)) {
      return btn;
    }
  }
  return null;
}

document.addEventListener("click", async (e) => {
  if (bypassOnce) {
    bypassOnce = false;
    return;
  }
  if (Boolean(document.getElementById("admin-app-view")) || isAdminUser()) return;

  const trigger = isExportTrigger(e.target);
  if (!trigger) return;

  const token = getStoredToken();
  if (!token) return;

  // Always intercept first in capture phase before ExcelJS builds the file
  e.preventDefault();
  e.stopImmediatePropagation();

  if (checking) return;

  const lastLocal = Number(localStorage.getItem(LS_LAST_EXP) || 0);
  const diff = Date.now() - lastLocal;
  if (lastLocal > 0 && diff < COOLDOWN_MS) {
    const waitSec = Math.ceil((COOLDOWN_MS - diff) / 1000);
    notifyGuard(`⏳ حماية السيرفر: يرجى الانتظار ${waitSec} ثانية قبل التصدير التالي.`, "warn");
    return;
  }

  checking = true;
  const origOpacity = trigger.style.opacity;
  trigger.style.opacity = "0.6";

  try {
    const label = (trigger.textContent || trigger.id || "excel").trim().slice(0, 60);
    const res = await fetch(`${API}/api/lms/staff/export-guard`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ type: label, course: document.title || "" })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (data.waitSec) {
        localStorage.setItem(LS_LAST_EXP, String(Date.now() - (COOLDOWN_MS - data.waitSec * 1000)));
      }
      notifyGuard("🛑 " + (data.error || "تم تقييد التصدير مؤقتاً لحماية المنظومة."), "err");
      return;
    }

    localStorage.setItem(LS_LAST_EXP, String(Date.now()));
    if (typeof data.remainingToday === "number" && !data.unlimited) {
      notifyGuard(`📊 جاري تجهيز ملف الإكسيل... (المتبقي لك اليوم: ${data.remainingToday} من ${data.maxDaily} تصدير)`, "info");
    }

    bypassOnce = true;
    trigger.click();
  } catch (err) {
    notifyGuard("⚠️ تعذر التحقق من صلاحية التصدير: " + (err.message || "خطأ في الاتصال"), "err");
  } finally {
    checking = false;
    trigger.style.opacity = origOpacity;
  }
}, true);
