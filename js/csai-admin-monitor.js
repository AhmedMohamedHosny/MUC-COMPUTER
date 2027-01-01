import { CONFIG } from "./config.js";
import { getStoredToken } from "./cf-auth.js";

const API = CONFIG.apiBaseUrl;
let monitorCache = null;
let roleFilter = "all";
let searchQuery = "";

function authHeaders() {
  const token = getStoredToken();
  return { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}

function fmtDate(ms) {
  if (!ms) return "لم يدخل بعد";
  try {
    return new Date(ms).toLocaleString("ar-EG", { dateStyle: "short", timeStyle: "short" });
  } catch { return new Date(ms).toISOString(); }
}

function actionLabel(act) {
  const map = {
    LOGIN: "🔑 تسجيل دخول",
    SESSION_OPEN: "🟢 فتح محاضرة/سكشن",
    SESSION_CLOSE: "🔒 إغلاق جلسة",
    DATA_WRITE: "✏️ تعديل بيانات",
    STUDENT_CHECKIN: "✅ تسجيل حضور طالب"
  };
  return map[act] || act;
}

function roleBadge(role) {
  if (role === "admin") return '<span style="background:#7c2d12;color:#fff;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;">أدمن</span>';
  if (role === "ta") return '<span style="background:#0369a1;color:#fff;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;">معيد (TA)</span>';
  return '<span style="background:#15803d;color:#fff;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;">دكتور</span>';
}

async function fetchMonitorData() {
  const res = await fetch(`${API}/api/admin/monitor`, { headers: authHeaders() });
  if (!res.ok) throw new Error("فشل تحميل بيانات المراقبة (تأكد من تسجيل الدخول بحساب الأدمن)");
  monitorCache = await res.json();
  return monitorCache;
}

function renderStaffPanel(container) {
  if (!monitorCache) return;
  const { totals, staff, sessions, recentLogs } = monitorCache;
  const q = searchQuery.trim().toLowerCase();

  const filteredStaff = (staff || []).filter((s) => {
    if (roleFilter === "doctor" && s.role !== "doctor") return false;
    if (roleFilter === "ta" && s.role !== "ta") return false;
    if (roleFilter === "active" && s.loginCount === 0 && s.sessionsCount === 0) return false;
    if (q && !(String(s.name || "").toLowerCase().includes(q) || String(s.email || "").toLowerCase().includes(q))) return false;
    return true;
  });

  const filteredSessions = (sessions || []).filter((s) => {
    if (roleFilter === "doctor" && s.hostRole === "ta") return false;
    if (roleFilter === "ta" && s.hostRole !== "ta") return false;
    if (q && !(String(s.doctorName || "").toLowerCase().includes(q) || String(s.courseName || "").toLowerCase().includes(q))) return false;
    return true;
  });

  const kpi = (title, val, sub, color) => `
    <div style="background:#fff;border-radius:12px;padding:14px 16px;border-top:4px solid ${color};box-shadow:0 2px 8px rgba(0,0,0,0.06);text-align:center;">
      <div style="font-size:12px;color:#475569;font-weight:700;">${title}</div>
      <div style="font-size:28px;font-weight:900;color:${color};margin:4px 0;">${val}</div>
      <div style="font-size:11px;color:#64748b;">${sub}</div>
    </div>`;

  container.innerHTML = `
    <div style="direction:rtl;font-family:inherit;padding:8px 4px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
        <div>
          <h3 style="margin:0;color:#0f172a;font-size:18px;">👁️ مراقبة نشاط الدكاترة والمعيدين — كلية الحاسبات والذكاء الاصطناعي</h3>
          <div style="font-size:12px;color:#64748b;margin-top:2px;">بيانات حية مباشرة من Cloudflare D1 • آخر تحديث: ${fmtDate(monitorCache.serverTimeMs)}</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <input id="csai-mon-search" type="text" value="${searchQuery.replace(/"/g, "&quot;")}" placeholder="ابحث بالاسم أو البريد أو المادة..." style="padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;min-width:210px;">
          <select id="csai-mon-filter" style="padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;font-weight:700;">
            <option value="all" ${roleFilter === "all" ? "selected" : ""}>الكل (دكاترة + معيدين)</option>
            <option value="doctor" ${roleFilter === "doctor" ? "selected" : ""}>الدكاترة فقط</option>
            <option value="ta" ${roleFilter === "ta" ? "selected" : ""}>المعيدون (TA) فقط</option>
            <option value="active" ${roleFilter === "active" ? "selected" : ""}>النشطون فقط</option>
          </select>
          <button id="csai-mon-refresh" type="button" style="background:#0f172a;color:#fff;border:none;padding:8px 16px;border-radius:8px;font-weight:700;cursor:pointer;">🔄 تحديث مباشر</button>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-bottom:18px;">
        ${kpi("أعضاء هيئة التدريس والمعيدين", totals.totalStaff, `سجّل دخول منهم: ${totals.loggedInStaff}`, "#2563eb")}
        ${kpi("المحاضرات والسكاشن المفتوحة الآن", totals.activeSessionsNow, `من إجمالي ${totals.totalSessions} جلسة`, "#16a34a")}
        ${kpi("إجمالي حضور الطلاب المسجّل", totals.totalAttended, "عبر كل المحاضرات والسكاشن", "#7c3aed")}
        ${kpi("استهلاك Cloudflare D1 الكلي", (totals.totalReads + totals.totalWrites).toLocaleString(), `قراءات: ${totals.totalReads.toLocaleString()} • كتابات: ${totals.totalWrites.toLocaleString()}`, "#d97706")}
      </div>

      <div style="background:#fff;border-radius:12px;padding:14px;box-shadow:0 2px 8px rgba(0,0,0,0.06);margin-bottom:18px;overflow-x:auto;">
        <h4 style="margin:0 0 10px 0;color:#1e293b;">👨‍🏫 أداء واستهلاك الدكاترة والمعيدين (${filteredStaff.length})</h4>
        <table style="width:100%;border-collapse:collapse;font-size:13px;text-align:right;">
          <thead>
            <tr style="background:#f1f5f9;color:#334155;border-bottom:2px solid #cbd5e1;">
              <th style="padding:10px;">الاسم</th>
              <th style="padding:10px;">الدور</th>
              <th style="padding:10px;">البريد الإلكتروني</th>
              <th style="padding:10px;">مرات الدخول</th>
              <th style="padding:10px;">آخر تسجيل دخول</th>
              <th style="padding:10px;">المحاضرات/السكاشن</th>
              <th style="padding:10px;">إجمالي حضور الطلاب</th>
              <th style="padding:10px;">استهلاك السيرفر (قراءة / كتابة / حذف)</th>
            </tr>
          </thead>
          <tbody>
            ${filteredStaff.length === 0 ? '<tr><td colspan="8" style="padding:18px;text-align:center;color:#64748b;">لا توجد بيانات مطابقة حتى الآن.</td></tr>' :
              filteredStaff.map((s) => `
                <tr style="border-bottom:1px solid #e2e8f0;">
                  <td style="padding:10px;font-weight:700;color:#0f172a;">${s.name || "—"}</td>
                  <td style="padding:10px;">${roleBadge(s.role)}</td>
                  <td style="padding:10px;font-family:monospace;font-size:12px;color:#475569;">${s.email || "—"}</td>
                  <td style="padding:10px;font-weight:700;color:${s.loginCount > 0 ? "#16a34a" : "#94a3b8"};">${s.loginCount}</td>
                  <td style="padding:10px;font-size:12px;">${fmtDate(s.lastLoginAt)}</td>
                  <td style="padding:10px;font-weight:700;">${s.sessionsCount} ${s.activeSessionsCount > 0 ? `<span style="color:#16a34a;font-size:11px;">(🟢 ${s.activeSessionsCount} لايف)</span>` : ""}</td>
                  <td style="padding:10px;font-weight:800;color:#7c3aed;">${s.totalStudentsAttended}</td>
                  <td style="padding:10px;font-family:monospace;font-size:12px;">
                    <span style="color:#2563eb;">R:${s.readsCount}</span> /
                    <span style="color:#d97706;">W:${s.writesCount}</span> /
                    <span style="color:#dc2626;">D:${s.deletesCount}</span>
                  </td>
                </tr>`).join("")}
          </tbody>
        </table>
      </div>

      <div style="background:#fff;border-radius:12px;padding:14px;box-shadow:0 2px 8px rgba(0,0,0,0.06);margin-bottom:18px;overflow-x:auto;">
        <h4 style="margin:0 0 10px 0;color:#1e293b;">📚 سجل المحاضرات والسكاشن وعدد الحضور الفعلي (${filteredSessions.length})</h4>
        <table style="width:100%;border-collapse:collapse;font-size:13px;text-align:right;">
          <thead>
            <tr style="background:#f1f5f9;color:#334155;border-bottom:2px solid #cbd5e1;">
              <th style="padding:10px;">المقرر</th>
              <th style="padding:10px;">المحاضر / المعيد</th>
              <th style="padding:10px;">النوع والرقم</th>
              <th style="padding:10px;">الحالة</th>
              <th style="padding:10px;">عدد الطلاب الحاضرين</th>
              <th style="padding:10px;">التاريخ</th>
            </tr>
          </thead>
          <tbody>
            ${filteredSessions.length === 0 ? '<tr><td colspan="6" style="padding:18px;text-align:center;color:#64748b;">لم يتم فتح أي محاضرات أو سكاشن بعد.</td></tr>' :
              filteredSessions.map((s) => `
                <tr style="border-bottom:1px solid #e2e8f0;">
                  <td style="padding:10px;font-weight:700;">${s.courseName} <span style="color:#64748b;font-size:11px;">(${s.courseCode || s.courseId})</span></td>
                  <td style="padding:10px;">${s.doctorName} ${roleBadge(s.hostRole)}</td>
                  <td style="padding:10px;font-weight:700;">${s.sessionType === "section" ? "سكشن" : "محاضرة"} #${s.lectureNumber}</td>
                  <td style="padding:10px;">${s.status === "active" ? '<span style="background:#dcfce7;color:#166534;padding:3px 10px;border-radius:999px;font-weight:700;font-size:12px;">🟢 مفتوحة الآن</span>' : '<span style="background:#f1f5f9;color:#475569;padding:3px 10px;border-radius:999px;font-weight:700;font-size:12px;">⚫ مغلقة</span>'}</td>
                  <td style="padding:10px;font-weight:800;color:#2563eb;">${s.attendedCount} ${s.totalEnrolled ? `<span style="color:#64748b;font-weight:400;">/ ${s.totalEnrolled}</span>` : ""} ${s.suspiciousCount > 0 ? `<span style="color:#dc2626;font-size:11px;">(⚠️ ${s.suspiciousCount} مشبوه)</span>` : ""}</td>
                  <td style="padding:10px;font-size:12px;">${s.startedAtDate || fmtDate(s.startMs)}</td>
                </tr>`).join("")}
          </tbody>
        </table>
      </div>

      <div style="background:#fff;border-radius:12px;padding:14px;box-shadow:0 2px 8px rgba(0,0,0,0.06);overflow-x:auto;">
        <h4 style="margin:0 0 10px 0;color:#1e293b;">⚡ سجل النشاط اللحظي على السيرفر (آخر ${(recentLogs || []).length} عملية)</h4>
        <table style="width:100%;border-collapse:collapse;font-size:12px;text-align:right;">
          <thead>
            <tr style="background:#f8fafc;color:#475569;border-bottom:1px solid #cbd5e1;">
              <th style="padding:8px;">التوقيت</th>
              <th style="padding:8px;">الحساب</th>
              <th style="padding:8px;">العملية</th>
              <th style="padding:8px;">التفاصيل</th>
            </tr>
          </thead>
          <tbody>
            ${(recentLogs || []).length === 0 ? '<tr><td colspan="4" style="padding:14px;text-align:center;color:#64748b;">لا توجد عمليات مسجلة بعد.</td></tr>' :
              recentLogs.map((l) => `
                <tr style="border-bottom:1px solid #f1f5f9;">
                  <td style="padding:8px;white-space:nowrap;">${fmtDate(l.created_at)}</td>
                  <td style="padding:8px;font-family:monospace;">${l.email || "—"} ${roleBadge(l.role)}</td>
                  <td style="padding:8px;font-weight:700;">${actionLabel(l.action)}</td>
                  <td style="padding:8px;color:#334155;">${l.details || l.collection || "—"}</td>
                </tr>`).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;

  const sInput = document.getElementById("csai-mon-search");
  if (sInput) sInput.oninput = (e) => { searchQuery = e.target.value; renderStaffPanel(container); };
  const fSel = document.getElementById("csai-mon-filter");
  if (fSel) fSel.onchange = (e) => { roleFilter = e.target.value; renderStaffPanel(container); };
  const rBtn = document.getElementById("csai-mon-refresh");
  if (rBtn) rBtn.onclick = async () => {
    rBtn.disabled = true; rBtn.textContent = "جاري التحديث...";
    await fetchMonitorData();
    renderStaffPanel(container);
  };
}

function renderCloudflareMonitorBox(targetPanel, tabBar) {
  if (!monitorCache || !targetPanel) return;
  if (targetPanel.contains(tabBar) || (targetPanel.textContent || "").includes("إدارة وقيد الطلاب")) return;

  const { totals, quotas, collections } = monitorCache;
  const rPct = ((totals.totalReads / quotas.dailyReadsLimit) * 100).toFixed(4);
  const wPct = ((totals.totalWrites / quotas.dailyWritesLimit) * 100).toFixed(4);

  targetPanel.innerHTML = `
    <div style="direction:rtl;padding:8px 4px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:10px;">
        <h3 style="margin:0;color:#0f172a;">☁️ مراقب عمليات Cloudflare Workers + D1 المباشر (مجاني)</h3>
        <button id="csai-d1-refresh-btn" type="button" style="background:#0f172a;color:#fff;border:none;padding:8px 16px;border-radius:8px;font-weight:700;cursor:pointer;">🔄 تحديث أرقام السيرفر</button>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:16px;">
        <div style="background:#fff;padding:16px;border-radius:12px;border-top:4px solid #2563eb;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,0.06);">
          <div style="font-size:13px;font-weight:700;color:#1e40af;">قراءات D1 المسجلة</div>
          <div style="font-size:30px;font-weight:900;color:#2563eb;">${totals.totalReads.toLocaleString()}</div>
          <div style="font-size:11px;color:#64748b;">${rPct}% من حصة الـ 5,000,000 اليومية</div>
        </div>
        <div style="background:#fff;padding:16px;border-radius:12px;border-top:4px solid #d97706;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,0.06);">
          <div style="font-size:13px;font-weight:700;color:#92400e;">كتابات D1 المسجلة</div>
          <div style="font-size:30px;font-weight:900;color:#d97706;">${totals.totalWrites.toLocaleString()}</div>
          <div style="font-size:11px;color:#64748b;">${wPct}% من حصة الـ 100,000 اليومية</div>
        </div>
        <div style="background:#fff;padding:16px;border-radius:12px;border-top:4px solid #dc2626;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,0.06);">
          <div style="font-size:13px;font-weight:700;color:#991b1b;">عمليات الحذف</div>
          <div style="font-size:30px;font-weight:900;color:#dc2626;">${totals.totalDeletes.toLocaleString()}</div>
          <div style="font-size:11px;color:#64748b;">مسجلة على قاعدة بيانات D1</div>
        </div>
        <div style="background:#fff;padding:16px;border-radius:12px;border-top:4px solid #16a34a;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,0.06);">
          <div style="font-size:13px;font-weight:700;color:#166534;">إجمالي مستندات السيرفر</div>
          <div style="font-size:30px;font-weight:900;color:#16a34a;">${totals.totalDocs.toLocaleString()}</div>
          <div style="font-size:11px;color:#64748b;">مخزّنة فعلياً في Cloudflare D1</div>
        </div>
      </div>
      <div style="background:#fff;padding:14px;border-radius:12px;box-shadow:0 2px 8px rgba(0,0,0,0.06);">
        <h4 style="margin:0 0 10px 0;">📊 حجم الجداول الفعلي في قاعدة بيانات Cloudflare D1</h4>
        <table style="width:100%;border-collapse:collapse;font-size:13px;text-align:right;">
          <thead><tr style="background:#f1f5f9;"><th style="padding:9px;">اسم الجدول (Collection)</th><th style="padding:9px;">عدد المستندات بالسيرفر</th></tr></thead>
          <tbody>
            ${(collections || []).map((c) => `<tr style="border-bottom:1px solid #e2e8f0;"><td style="padding:9px;font-family:monospace;font-weight:700;">${c.col}</td><td style="padding:9px;font-weight:800;color:#2563eb;">${c.count.toLocaleString()}</td></tr>`).join("") || '<tr><td colspan="2" style="padding:12px;text-align:center;">لا توجد بيانات بعد</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
  `;
  const btn = document.getElementById("csai-d1-refresh-btn");
  if (btn) btn.onclick = async () => {
    btn.disabled = true; btn.textContent = "جاري التحديث...";
    await fetchMonitorData();
    renderCloudflareMonitorBox(targetPanel, tabBar);
  };
}

function findExactMonitorPanel(cfTabBtn, tabBar) {
  const attrs = [
    cfTabBtn.getAttribute("data-tab"),
    cfTabBtn.getAttribute("data-target"),
    cfTabBtn.getAttribute("aria-controls")
  ].filter(Boolean);
  const oc = cfTabBtn.getAttribute("onclick") || "";
  const m = oc.match(/['"]([a-zA-Z0-9_-]+)['"]/);
  if (m) attrs.push(m[1]);

  for (const raw of attrs) {
    const clean = raw.replace(/^#/, "");
    const ids = [clean, "tab-" + clean, "panel-" + clean, "section-" + clean, "view-" + clean, clean + "-tab", clean + "-panel"];
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el && !el.contains(tabBar) && !(el.textContent || "").includes("إدارة وقيد الطلاب")) return el;
    }
  }

  const marker = Array.from(document.querySelectorAll("h1,h2,h3,h4,div,span")).find(
    (el) => el.children.length <= 3 && /مراقب عمليات Cloudflare D1 المباشر|تفصيل الاستهلاك حسب كل جدول/.test(el.textContent || "")
  );
  if (marker) {
    let cur = marker;
    while (cur && cur.parentElement && cur.parentElement !== document.body) {
      const parent = cur.parentElement;
      const sibs = Array.from(parent.children).filter((c) => c.tagName === "DIV" || c.tagName === "SECTION");
      if (
        sibs.length >= 3 &&
        !cur.contains(tabBar) &&
        !(cur.textContent || "").includes("إدارة وقيد الطلاب") &&
        !(cur.textContent || "").includes("الهواتف المربوطة وفك القفل")
      ) {
        return cur;
      }
      cur = parent;
    }
  }
  return null;
}

function initAdminMonitorTab() {
  if (!document.getElementById("admin-app-view")) return;

  if (!document.getElementById("csai-monitor-style")) {
    const st = document.createElement("style");
    st.id = "csai-monitor-style";
    st.textContent = ".csai-hidden-by-monitor { display: none !important; }";
    document.head.appendChild(st);
  }

  document.querySelectorAll("select").forEach((sel) => {
    const txt = sel.textContent || "";
    if (txt.includes("هندسة الحاسب") || txt.includes("هندسة مدنية") || txt.includes("العمارة")) {
      const allOpt = Array.from(sel.options).find((o) => /^(all|ALL|)$/.test(o.value));
      const safeVal = allOpt ? allOpt.value : "all";
      sel.innerHTML = `<option value="${safeVal}" selected>البرنامج العام — حاسبات وذكاء اصطناعي</option>`;
      sel.value = safeVal;
    }
  });

  const buttons = Array.from(document.querySelectorAll("button"));
  const cfTabBtn = buttons.find((b) => /Firebase|Cloudflare|مراقب استهلاك/i.test(b.textContent || ""));
  if (!cfTabBtn || document.getElementById("csai-staff-monitor-tab-btn")) return;

  cfTabBtn.innerHTML = "☁️ مراقب Cloudflare D1";

  const tabBar = cfTabBtn.parentElement;
  const allNativeTabBtns = Array.from(tabBar.querySelectorAll("button"));
  const cfPanel = findExactMonitorPanel(cfTabBtn, tabBar);
  const panelsHost = (cfPanel && cfPanel.parentElement) || tabBar.parentElement || document.body;

  const staffBtn = document.createElement("button");
  staffBtn.id = "csai-staff-monitor-tab-btn";
  staffBtn.type = "button";
  staffBtn.className = cfTabBtn.className.replace(/\bactive\b/g, "").trim();
  staffBtn.innerHTML = "👁️ مراقبة الدكاترة والمعيدين";
  tabBar.insertBefore(staffBtn, cfTabBtn);

  const staffPanel = document.createElement("div");
  staffPanel.id = "csai-staff-monitor-panel";
  staffPanel.style.cssText = "display:none;max-width:1400px;margin:16px auto;padding:12px;";
  panelsHost.appendChild(staffPanel);

  const getSiblingPanels = () =>
    Array.from(panelsHost.children).filter(
      (el) =>
        el !== staffPanel &&
        el !== tabBar &&
        !el.contains(tabBar) &&
        !tabBar.contains(el) &&
        !["HEADER", "NAV", "FOOTER", "SCRIPT", "STYLE"].includes(el.tagName) &&
        !(el.textContent || "").includes("تم تصميم وتنفيذ البرنامج")
    );

  staffBtn.onclick = async () => {
    allNativeTabBtns.forEach((b) => b.classList.remove("active"));
    staffBtn.classList.add("active");
    getSiblingPanels().forEach((p) => p.classList.add("csai-hidden-by-monitor"));
    staffPanel.style.display = "block";
    staffPanel.innerHTML = '<div style="text-align:center;padding:40px;font-weight:700;color:#475569;">⏳ جاري تحميل بيانات الدكاترة والمعيدين من Cloudflare D1...</div>';
    try {
      await fetchMonitorData();
      renderStaffPanel(staffPanel);
    } catch (e) {
      staffPanel.innerHTML = `<div style="text-align:center;padding:30px;color:#dc2626;font-weight:700;">❌ ${e.message}</div>`;
    }
  };

  allNativeTabBtns.forEach((b) => {
    b.addEventListener("click", async () => {
      staffBtn.classList.remove("active");
      staffPanel.style.display = "none";
      getSiblingPanels().forEach((p) => p.classList.remove("csai-hidden-by-monitor"));
      if (b === cfTabBtn && cfPanel) {
        try {
          await fetchMonitorData();
          renderCloudflareMonitorBox(cfPanel, tabBar);
        } catch {}
      }
    });
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => setTimeout(initAdminMonitorTab, 350));
} else {
  setTimeout(initAdminMonitorTab, 350);
}
