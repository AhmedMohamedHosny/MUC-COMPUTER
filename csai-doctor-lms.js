import { CONFIG } from "./config.js";
import { getStoredToken } from "./cf-auth.js";

const API = CONFIG.apiBaseUrl;
let coursesCache = [];
let selectedCourseId = "";
let activeTab = "materials";
let materialsCache = [];
let quizzesCache = [];
let draftQuestions = [];

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function authHeaders() {
  const token = getStoredToken();
  return { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}

function isLoggedInStaff() {
  const token = getStoredToken();
  if (!token) return false;
  try {
    const raw = localStorage.getItem("muc_csai_user") || sessionStorage.getItem("muc_csai_user");
    const u = raw ? JSON.parse(raw) : null;
    if (!u || u.isAnonymous) return false;
    const loginEl = document.getElementById("login-email") || document.getElementById("email-input");
    if (loginEl && loginEl.offsetParent !== null) return false;
    return ["admin", "doctor", "ta"].includes(u.role || "doctor");
  } catch {
    return false;
  }
}

function fmtTime(ms) {
  if (!ms) return "—";
  try { return new Date(ms).toLocaleString("ar-EG", { dateStyle: "short", timeStyle: "short" }); }
  catch { return ""; }
}

function fmtDur(sec) {
  if (!sec) return "—";
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${m}د ${s}ث`;
}

async function loadDoctorCourses() {
  const res = await fetch(`${API}/api/lms/doctor/courses`, { headers: authHeaders() });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "تعذر تحميل مقرراتك");
  coursesCache = data.courses || [];
  if (!selectedCourseId || !coursesCache.some((c) => c.id === selectedCourseId)) {
    selectedCourseId = coursesCache[0] ? coursesCache[0].id : "";
  }
}

async function loadCourseDetails() {
  if (!selectedCourseId) return;
  const [mRes, qRes] = await Promise.all([
    fetch(`${API}/api/lms/materials/${encodeURIComponent(selectedCourseId)}`, { headers: authHeaders() }),
    fetch(`${API}/api/lms/quizzes/manage/${encodeURIComponent(selectedCourseId)}`, { headers: authHeaders() }),
  ]);
  const mData = await mRes.json();
  const qData = await qRes.json();
  materialsCache = mData.materials || [];
  quizzesCache = qData.quizzes || [];
}

function resetDraftQuestions() {
  draftQuestions = [
    { id: "q_1", type: "mcq", text: "", options: ["", "", "", ""], correctIndex: 0, marks: 1 }
  ];
}

function exportQuizCsv(quiz) {
  const rows = [
    ["الرقم الجامعي", "اسم الطالب", "الدرجة", "الدرجة الكلية", "المدة المستغرقة", "عدد المخالفات (خروج من الشاشة)", "تسليم إجباري", "توقيت التسليم"]
  ];
  for (const s of quiz.submissions || []) {
    rows.push([
      s.studentId,
      s.studentName,
      s.score,
      s.totalMarks,
      fmtDur(s.durationSeconds),
      s.tabSwitches,
      s.autoSubmitted ? `نعم (${s.autoReason || "تلقائي"})` : "لا",
      fmtTime(s.submittedAt)
    ]);
  }
  const csv = "\uFEFF" + rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `quiz_${quiz.id}_results.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function renderStudioBody() {
  const body = document.getElementById("csai-lms-body");
  if (!body) return;

  if (!coursesCache.length) {
    body.innerHTML = `<div style="text-align:center;padding:50px;color:#64748b;font-weight:700;">لا توجد مقررات مسندة لحسابك حالياً. تواصل مع إدارة الكلية لإسناد مقرراتك.</div>`;
    return;
  }

  const course = coursesCache.find((c) => c.id === selectedCourseId) || coursesCache[0];

  if (activeTab === "materials") {
    body.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:18px;align-items:start;">
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;padding:16px;">
          <h4 style="margin:0 0 12px;color:#0f172a;">➕ إضافة ملف / رابط محاضرة أو سكشن</h4>
          <div style="display:grid;gap:10px;">
            <input id="lms-mat-title" type="text" placeholder="عنوان الملف (مثال: المحاضرة الأولى - مقدمة الذكاء الاصطناعي)" style="padding:10px;border:1px solid #cbd5e1;border-radius:8px;">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <select id="lms-mat-type" style="padding:10px;border:1px solid #cbd5e1;border-radius:8px;">
                <option value="pdf">📄 ملف PDF / شيت</option>
                <option value="slides">📊 عرض تقديمي (Slides)</option>
                <option value="video">🎥 فيديو مسجّل / YouTube</option>
                <option value="link">🔗 رابط Drive / OneDrive / كود</option>
              </select>
              <input id="lms-mat-lec" type="number" min="0" value="1" placeholder="رقم المحاضرة" style="padding:10px;border:1px solid #cbd5e1;border-radius:8px;">
            </div>
            <input id="lms-mat-url" type="url" dir="ltr" placeholder="https://drive.google.com/file/d/... (رابط الملف)" style="padding:10px;border:1px solid #cbd5e1;border-radius:8px;">
            <textarea id="lms-mat-desc" rows="2" placeholder="ملاحظات مختصرة للطلاب (اختياري)..." style="padding:10px;border:1px solid #cbd5e1;border-radius:8px;"></textarea>
            <button id="lms-mat-save" type="button" style="background:#7f1d1d;color:#fff;border:none;padding:11px;border-radius:10px;font-weight:800;cursor:pointer;">📤 نشر الملف للطلاب فوراً</button>
          </div>
        </div>

        <div style="background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:16px;">
          <h4 style="margin:0 0 12px;color:#0f172a;">📚 الملفات المنشورة في ${esc(course.courseName)} (${materialsCache.length})</h4>
          ${materialsCache.length === 0 ? `<div style="padding:26px;text-align:center;color:#94a3b8;">لم تقم برفع ملفات لهذا المقرر بعد.</div>` :
            `<div style="display:grid;gap:10px;">${materialsCache.map((m) => `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;">
                <div>
                  <div style="font-weight:800;color:#0f172a;">${m.file_type === "video" ? "🎥" : m.file_type === "slides" ? "📊" : "📄"} ${esc(m.title)} ${m.lecture_number ? `<span style="background:#dbeafe;color:#1e40af;padding:2px 8px;border-radius:999px;font-size:11px;">محاضرة #${m.lecture_number}</span>` : ""}</div>
                  ${m.description ? `<div style="font-size:12px;color:#475569;margin-top:3px;">${esc(m.description)}</div>` : ""}
                  <div style="font-size:11px;color:#64748b;margin-top:4px;">${fmtTime(m.created_at)}</div>
                </div>
                <div style="display:flex;gap:6px;flex-shrink:0;">
                  <a href="${esc(m.file_url)}" target="_blank" rel="noopener" style="background:#0284c7;color:#fff;padding:6px 10px;border-radius:8px;text-decoration:none;font-size:12px;font-weight:700;">فتح</a>
                  <button type="button" class="lms-mat-del" data-id="${esc(m.id)}" style="background:#fee2e2;color:#b91c1c;border:none;padding:6px 10px;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer;">حذف</button>
                </div>
              </div>`).join("")}</div>`}
        </div>
      </div>`;

    document.getElementById("lms-mat-save").onclick = async () => {
      const title = document.getElementById("lms-mat-title").value.trim();
      const fileUrl = document.getElementById("lms-mat-url").value.trim();
      const fileType = document.getElementById("lms-mat-type").value;
      const lectureNumber = Number(document.getElementById("lms-mat-lec").value) || 0;
      const description = document.getElementById("lms-mat-desc").value.trim();
      if (!title || !fileUrl) return alert("اكتب عنوان الملف ورابط التحميل أولاً.");
      const res = await fetch(`${API}/api/lms/materials`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ courseId: selectedCourseId, title, fileUrl, fileType, lectureNumber, description })
      });
      if (!res.ok) return alert("تعذر حفظ الملف.");
      await loadCourseDetails();
      renderStudioBody();
    };

    body.querySelectorAll(".lms-mat-del").forEach((btn) => {
      btn.onclick = async () => {
        if (!confirm("حذف هذا الملف نهائياً؟")) return;
        await fetch(`${API}/api/lms/materials/${encodeURIComponent(btn.dataset.id)}`, { method: "DELETE", headers: authHeaders() });
        await loadCourseDetails();
        renderStudioBody();
      };
    });
    return;
  }

  if (activeTab === "quizzes") {
    if (!draftQuestions.length) resetDraftQuestions();

    const toggleRow = (id, label, checked, note = "") => `
      <label style="display:flex;align-items:flex-start;gap:8px;background:#fff;padding:8px 10px;border-radius:8px;border:1px solid #e2e8f0;cursor:pointer;font-size:12px;">
        <input id="${id}" type="checkbox" ${checked ? "checked" : ""} style="margin-top:2px;width:16px;height:16px;accent-color:#7f1d1d;">
        <span><b style="color:#0f172a;">${label}</b>${note ? `<div style="color:#64748b;font-size:11px;">${note}</div>` : ""}</span>
      </label>`;

    body.innerHTML = `
      <div style="display:grid;gap:20px;">
        <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:14px;padding:16px;">
          <h4 style="margin:0 0 12px;color:#0f172a;">📝 إنشاء كويز أونلاين جديد — ${esc(course.courseName)}</h4>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-bottom:12px;">
            <input id="qz-title" type="text" placeholder="عنوان الكويز (مثال: Quiz 1 - Search Algorithms)" style="padding:9px;border:1px solid #cbd5e1;border-radius:8px;">
            <input id="qz-dur" type="number" min="1" value="15" placeholder="مدة الكويز (دقائق)" title="مدة الكويز بالدقائق" style="padding:9px;border:1px solid #cbd5e1;border-radius:8px;">
            <input id="qz-bank" type="number" min="0" value="0" placeholder="عدد الأسئلة لكل طالب (0=الكل)" title="سحب عشوائي من بنك الأسئلة (0 = عرض كل الأسئلة)" style="padding:9px;border:1px solid #cbd5e1;border-radius:8px;">
            <input id="qz-code" type="text" placeholder="كود دخول اختياري (مثال: AI2026)" style="padding:9px;border:1px solid #cbd5e1;border-radius:8px;">
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-bottom:12px;">
            <label style="font-size:12px;color:#475569;">وقت الفتح (اختياري):<input id="qz-start" type="datetime-local" style="width:100%;box-sizing:border-box;padding:7px;border:1px solid #cbd5e1;border-radius:8px;margin-top:3px;"></label>
            <label style="font-size:12px;color:#475569;">وقت الإغلاق (اختياري):<input id="qz-end" type="datetime-local" style="width:100%;box-sizing:border-box;padding:7px;border:1px solid #cbd5e1;border-radius:8px;margin-top:3px;"></label>
            <label style="font-size:12px;color:#475569;">أقصى عدد خروج من التبويب (0=بدون قيد):<input id="qz-maxtab" type="number" min="0" value="2" style="width:100%;box-sizing:border-box;padding:7px;border:1px solid #cbd5e1;border-radius:8px;margin-top:3px;"></label>
            <label style="font-size:12px;color:#475569;">مؤقت لكل سؤال بالثواني (0=وقت مفتوح):<input id="qz-secq" type="number" min="0" value="0" style="width:100%;box-sizing:border-box;padding:7px;border:1px solid #cbd5e1;border-radius:8px;margin-top:3px;"></label>
          </div>

          <div style="margin-bottom:14px;">
            <div style="font-size:13px;font-weight:800;color:#7f1d1d;margin-bottom:8px;">🛡️ لوحة تحكم قيود منع الغش الأونلاين (تحكم كامل للدكتور):</div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:8px;">
              ${toggleRow("qz-shuf-q", "🔀 خلط ترتيب الأسئلة عشوائياً", true, "كل طالب يظهر له ترتيب مختلف")}
              ${toggleRow("qz-shuf-o", "🔀 خلط ترتيب الاختيارات", true, "يمنع الغش بـ (الأول أ، الثاني ب)")}
              ${toggleRow("qz-oneq", "1️⃣ سؤال واحد فقط في الشاشة", true, "يمنع تصوير الامتحان كله دفعة واحدة")}
              ${toggleRow("qz-noback", "⛔ منع الرجوع للسؤال السابق", true, "يُغلق السؤال فور الانتقال للتالي")}
              ${toggleRow("qz-fs", "🖥️ إجبار وضع ملء الشاشة (Fullscreen)", true, "الخروج من ملء الشاشة يُحسب مخالفة")}
              ${toggleRow("qz-nocopy", "🚫 منع النسخ + علامة مائية برقم الطالب", true, "يطبع الـ ID خلف الأسئلة لكشف التصوير")}
              ${toggleRow("qz-devlock", "📱 قفل المحاولة على جهاز واحد", true, "يمنع فتح الحساب من جهازين معاً")}
              ${toggleRow("qz-showscore", "📊 إظهار الدرجة فور التسليم", false, "اتركه مغلقاً لمنع تسريب النتائج حتى تنتهي الدفعة")}
              ${toggleRow("qz-reqatt", "✅ اشتراط الحضور اليوم أولاً", false, "يُفتح فقط للطلاب الحاضرين اليوم")}
              ${toggleRow("qz-reqgeo", "📍 اشتراط الحرم الجامعي (GPS)", false, "مغلق افتراضياً لأن الامتحان أونلاين من البيت")}
            </div>
          </div>

          <div id="qz-questions-box" style="display:grid;gap:10px;margin-bottom:12px;"></div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;align-items:center;">
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button id="qz-add-mcq" type="button" style="background:#0284c7;color:#fff;border:none;padding:8px 14px;border-radius:8px;font-weight:700;cursor:pointer;">+ سؤال اختياري (MCQ)</button>
              <button id="qz-add-tf" type="button" style="background:#7c3aed;color:#fff;border:none;padding:8px 14px;border-radius:8px;font-weight:700;cursor:pointer;">+ سؤال صح / خطأ</button>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button id="qz-save-draft" type="button" style="background:#475569;color:#fff;border:none;padding:10px 16px;border-radius:10px;font-weight:800;cursor:pointer;">💾 حفظ كمسودة</button>
              <button id="qz-save-pub" type="button" style="background:#16a34a;color:#fff;border:none;padding:10px 18px;border-radius:10px;font-weight:800;cursor:pointer;">🚀 حفظ ونشر للطلاب الآن</button>
            </div>
          </div>
        </div>

        <div style="background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:16px;">
          <h4 style="margin:0 0 12px;color:#0f172a;">📋 الكويزات المنشأة وتقارير الغش والدرجات (${quizzesCache.length})</h4>
          ${quizzesCache.length === 0 ? `<div style="padding:24px;text-align:center;color:#94a3b8;">لا توجد كويزات لهذا المقرر بعد.</div>` :
            `<div style="display:grid;gap:12px;">${quizzesCache.map((q) => `
              <div style="border:1px solid #cbd5e1;border-radius:12px;padding:14px;background:#f8fafc;">
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
                  <div>
                    <div style="font-size:15px;font-weight:900;color:#0f172a;">${esc(q.title)} ${q.isPublished ? '<span style="background:#dcfce7;color:#166534;padding:2px 8px;border-radius:999px;font-size:11px;">🟢 منشور</span>' : '<span style="background:#e2e8f0;color:#475569;padding:2px 8px;border-radius:999px;font-size:11px;">⚫ مسودة</span>'}</div>
                    <div style="font-size:12px;color:#475569;margin-top:4px;">الأسئلة: <b>${q.questions.length}</b> • الدرجة: <b>${q.totalMarks}</b> • المدة: <b>${q.durationMinutes} دقيقة</b> • عدد التسليمات: <b style="color:#2563eb;">${q.submissions.length}</b></div>
                  </div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <button type="button" class="qz-toggle-pub" data-id="${esc(q.id)}" data-pub="${q.isPublished ? "1" : "0"}" style="background:#0f172a;color:#fff;border:none;padding:6px 10px;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer;">${q.isPublished ? "إخفاء" : "نشر"}</button>
                    <button type="button" class="qz-toggle-res" data-id="${esc(q.id)}" data-rel="${q.settings && q.settings.resultsReleased ? "1" : "0"}" style="background:#0284c7;color:#fff;border:none;padding:6px 10px;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer;">${q.settings && q.settings.resultsReleased ? "إخفاء الدرجات" : "إظهار الدرجات للطلاب"}</button>
                    <button type="button" class="qz-export" data-id="${esc(q.id)}" style="background:#15803d;color:#fff;border:none;padding:6px 10px;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer;">📥 Excel (CSV)</button>
                    <button type="button" class="qz-del" data-id="${esc(q.id)}" style="background:#fee2e2;color:#b91c1c;border:none;padding:6px 10px;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer;">حذف</button>
                  </div>
                </div>
                ${q.submissions.length > 0 ? `
                  <div style="margin-top:10px;overflow-x:auto;">
                    <table style="width:100%;border-collapse:collapse;font-size:12px;background:#fff;border-radius:8px;overflow:hidden;">
                      <thead><tr style="background:#e2e8f0;text-align:right;"><th style="padding:7px;">الرقم الجامعي</th><th style="padding:7px;">اسم الطالب</th><th style="padding:7px;">الدرجة</th><th style="padding:7px;">الوقت</th><th style="padding:7px;">مخالفات الغش</th><th style="padding:7px;">الحالة</th></tr></thead>
                      <tbody>
                        ${q.submissions.map((s) => `
                          <tr style="border-bottom:1px solid #f1f5f9;">
                            <td style="padding:7px;font-family:monospace;font-weight:700;">${esc(s.studentId)}</td>
                            <td style="padding:7px;">${esc(s.studentName)}</td>
                            <td style="padding:7px;font-weight:900;color:#2563eb;">${s.score} / ${s.totalMarks}</td>
                            <td style="padding:7px;">${fmtDur(s.durationSeconds)}</td>
                            <td style="padding:7px;font-weight:800;color:${s.tabSwitches > 0 ? "#dc2626" : "#16a34a"};">${s.tabSwitches > 0 ? `⚠️ ${s.tabSwitches} مخالفة` : "✅ سليم"}</td>
                            <td style="padding:7px;">${s.autoSubmitted ? `<span style="color:#dc2626;font-weight:700;">🔒 إغلاق إجباري (${esc(s.autoReason || "تجاوز")})</span>` : "تسليم طبيعي"}</td>
                          </tr>`).join("")}
                      </tbody>
                    </table>
                  </div>` : ""}
              </div>`).join("")}</div>`}
        </div>
      </div>`;

    const renderDraftQuestions = () => {
      const box = document.getElementById("qz-questions-box");
      if (!box) return;
      box.innerHTML = draftQuestions.map((q, idx) => `
        <div style="background:#fff;border:1px solid #cbd5e1;border-radius:10px;padding:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <b style="color:#0f172a;">سؤال #${idx + 1} (${q.type === "tf" ? "صح / خطأ" : "اختيار من متعدد"})</b>
            <div style="display:flex;gap:8px;align-items:center;">
              <label style="font-size:12px;">الدرجة: <input type="number" min="0.5" step="0.5" value="${q.marks}" data-qidx="${idx}" class="dq-marks" style="width:60px;padding:4px;border:1px solid #cbd5e1;border-radius:6px;"></label>
              ${draftQuestions.length > 1 ? `<button type="button" data-qidx="${idx}" class="dq-remove" style="background:#fee2e2;color:#b91c1c;border:none;padding:4px 8px;border-radius:6px;cursor:pointer;font-size:12px;">✕</button>` : ""}
            </div>
          </div>
          <input type="text" value="${esc(q.text)}" data-qidx="${idx}" class="dq-text" placeholder="اكتب نص السؤال هنا..." style="width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;margin-bottom:8px;font-weight:700;">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;">
            ${q.options.map((opt, oIdx) => `
              <div style="display:flex;align-items:center;gap:6px;background:${q.correctIndex === oIdx ? "#dcfce7" : "#f8fafc"};padding:6px 8px;border-radius:8px;border:1px solid ${q.correctIndex === oIdx ? "#16a34a" : "#e2e8f0"};">
                <input type="radio" name="dq_corr_${idx}" value="${oIdx}" ${q.correctIndex === oIdx ? "checked" : ""} data-qidx="${idx}" data-oidx="${oIdx}" class="dq-corr" title="تحديد كإجابة صحيحة">
                <input type="text" value="${esc(opt)}" ${q.type === "tf" ? "readonly" : ""} data-qidx="${idx}" data-oidx="${oIdx}" class="dq-opt" placeholder="اختيار ${oIdx + 1}" style="flex:1;border:none;background:transparent;outline:none;font-size:13px;">
              </div>`).join("")}
          </div>
        </div>`).join("");

      box.querySelectorAll(".dq-text").forEach((el) => el.oninput = (e) => { draftQuestions[Number(e.target.dataset.qidx)].text = e.target.value; });
      box.querySelectorAll(".dq-marks").forEach((el) => el.oninput = (e) => { draftQuestions[Number(e.target.dataset.qidx)].marks = Number(e.target.value) || 1; });
      box.querySelectorAll(".dq-opt").forEach((el) => el.oninput = (e) => { draftQuestions[Number(e.target.dataset.qidx)].options[Number(e.target.dataset.oidx)] = e.target.value; });
      box.querySelectorAll(".dq-corr").forEach((el) => el.onchange = (e) => { draftQuestions[Number(e.target.dataset.qidx)].correctIndex = Number(e.target.dataset.oidx); renderDraftQuestions(); });
      box.querySelectorAll(".dq-remove").forEach((el) => el.onclick = (e) => { draftQuestions.splice(Number(e.target.dataset.qidx), 1); renderDraftQuestions(); });
    };
    renderDraftQuestions();

    document.getElementById("qz-add-mcq").onclick = () => {
      draftQuestions.push({ id: `q_${Date.now()}`, type: "mcq", text: "", options: ["", "", "", ""], correctIndex: 0, marks: 1 });
      renderDraftQuestions();
    };
    document.getElementById("qz-add-tf").onclick = () => {
      draftQuestions.push({ id: `q_${Date.now()}`, type: "tf", text: "", options: ["صح", "خطأ"], correctIndex: 0, marks: 1 });
      renderDraftQuestions();
    };

    const saveQuiz = async (isPublished) => {
      const title = document.getElementById("qz-title").value.trim();
      if (!title) return alert("اكتب عنوان الكويز أولاً.");
      const cleanQs = draftQuestions.filter((q) => q.text.trim());
      if (!cleanQs.length) return alert("اكتب نص سؤال واحد على الأقل.");
      const startVal = document.getElementById("qz-start").value;
      const endVal = document.getElementById("qz-end").value;

      const payload = {
        courseId: selectedCourseId,
        title,
        durationMinutes: Number(document.getElementById("qz-dur").value) || 15,
        startsAt: startVal ? new Date(startVal).getTime() : 0,
        endsAt: endVal ? new Date(endVal).getTime() : 0,
        isPublished,
        questions: cleanQs,
        settings: {
          questionBankCount: Number(document.getElementById("qz-bank").value) || 0,
          accessCode: document.getElementById("qz-code").value.trim(),
          maxTabSwitches: Number(document.getElementById("qz-maxtab").value) || 0,
          secondsPerQuestion: Number(document.getElementById("qz-secq").value) || 0,
          shuffleQuestions: document.getElementById("qz-shuf-q").checked,
          shuffleOptions: document.getElementById("qz-shuf-o").checked,
          oneQuestionMode: document.getElementById("qz-oneq").checked,
          preventBacktrack: document.getElementById("qz-noback").checked,
          requireFullscreen: document.getElementById("qz-fs").checked,
          preventCopy: document.getElementById("qz-nocopy").checked,
          showWatermark: document.getElementById("qz-nocopy").checked,
          deviceLock: document.getElementById("qz-devlock").checked,
          showScoreImmediately: document.getElementById("qz-showscore").checked,
          requireAttendance: document.getElementById("qz-reqatt").checked,
          requireGeofence: document.getElementById("qz-reqgeo").checked,
        }
      };

      const res = await fetch(`${API}/api/lms/quizzes`, { method: "POST", headers: authHeaders(), body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok) return alert(data.error || "تعذر حفظ الكويز");
      resetDraftQuestions();
      await loadCourseDetails();
      renderStudioBody();
      alert(isPublished ? "🚀 تم نشر الكويز للطلاب بنجاح!" : "💾 تم حفظ الكويز كمسودة.");
    };

    document.getElementById("qz-save-draft").onclick = () => saveQuiz(false);
    document.getElementById("qz-save-pub").onclick = () => saveQuiz(true);

    body.querySelectorAll(".qz-toggle-pub").forEach((b) => b.onclick = async () => {
      await fetch(`${API}/api/lms/quizzes/${encodeURIComponent(b.dataset.id)}/publish`, {
        method: "POST", headers: authHeaders(), body: JSON.stringify({ isPublished: b.dataset.pub !== "1" })
      });
      await loadCourseDetails(); renderStudioBody();
    });
    body.querySelectorAll(".qz-toggle-res").forEach((b) => b.onclick = async () => {
      await fetch(`${API}/api/lms/quizzes/${encodeURIComponent(b.dataset.id)}/publish`, {
        method: "POST", headers: authHeaders(), body: JSON.stringify({ resultsReleased: b.dataset.rel !== "1" })
      });
      await loadCourseDetails(); renderStudioBody();
    });
    body.querySelectorAll(".qz-export").forEach((b) => b.onclick = () => {
      const q = quizzesCache.find((x) => x.id === b.dataset.id);
      if (q) exportQuizCsv(q);
    });
    body.querySelectorAll(".qz-del").forEach((b) => b.onclick = async () => {
      if (!confirm("حذف الكويز وكل تسليمات الطلاب الخاصة به نهائياً؟")) return;
      await fetch(`${API}/api/lms/quizzes/${encodeURIComponent(b.dataset.id)}`, { method: "DELETE", headers: authHeaders() });
      await loadCourseDetails(); renderStudioBody();
    });
    return;
  }

  // تبويب 3: رصد الدرجات السريع
  const students = course.students || [];
  const gMap = course.grades || {};
  body.innerHTML = `
    <div style="background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:16px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
        <div>
          <h4 style="margin:0;color:#0f172a;">📊 رصد درجات الطلاب — ${esc(course.courseName)} (${students.length} طالب)</h4>
          <div style="font-size:12px;color:#64748b;">أي درجة تحفظها هنا تظهر فوراً للطالب داخل صفحته الخاصة بالمادة.</div>
        </div>
        <button id="lms-save-grades" type="button" style="background:#16a34a;color:#fff;border:none;padding:10px 18px;border-radius:10px;font-weight:800;cursor:pointer;">💾 حفظ كل الدرجات</button>
      </div>
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;text-align:right;">
          <thead>
            <tr style="background:#f1f5f9;border-bottom:2px solid #cbd5e1;">
              <th style="padding:9px;">الرقم الجامعي</th>
              <th style="padding:9px;">اسم الطالب</th>
              <th style="padding:9px;">أعمال السنة</th>
              <th style="padding:9px;">الميدتيرم (Midterm)</th>
              <th style="padding:9px;">العملي / السكشن</th>
              <th style="padding:9px;">بونص</th>
            </tr>
          </thead>
          <tbody>
            ${students.length === 0 ? `<tr><td colspan="6" style="padding:20px;text-align:center;color:#94a3b8;">لا يوجد طلاب مقيدون في هذا المقرر بعد.</td></tr>` :
              students.map((st) => {
                const row = gMap[st.id] || {};
                const inp = (field) => `<input type="text" data-sid="${esc(st.id)}" data-field="${field}" class="lms-g-inp" value="${esc(row[field] ?? "")}" style="width:85px;padding:6px;border:1px solid #cbd5e1;border-radius:6px;text-align:center;">`;
                return `<tr style="border-bottom:1px solid #e2e8f0;">
                  <td style="padding:8px;font-family:monospace;font-weight:700;">${esc(st.id)}</td>
                  <td style="padding:8px;font-weight:700;">${esc(st.name)}</td>
                  <td style="padding:8px;">${inp("أعمال السنة")}</td>
                  <td style="padding:8px;">${inp("Midterm")}</td>
                  <td style="padding:8px;">${inp("العملي")}</td>
                  <td style="padding:8px;">${inp("بونص")}</td>
                </tr>`;
              }).join("")}
          </tbody>
        </table>
      </div>
    </div>`;

  const saveBtn = document.getElementById("lms-save-grades");
  if (saveBtn) {
    saveBtn.onclick = async () => {
      const grades = {};
      body.querySelectorAll(".lms-g-inp").forEach((inp) => {
        const sid = inp.dataset.sid, field = inp.dataset.field, val = inp.value.trim();
        if (!grades[sid]) grades[sid] = {};
        if (val !== "") grades[sid][field] = isNaN(Number(val)) ? val : Number(val);
      });
      saveBtn.disabled = true; saveBtn.textContent = "⏳ جاري الحفظ...";
      const res = await fetch(`${API}/api/lms/grades/save`, {
        method: "POST", headers: authHeaders(), body: JSON.stringify({ courseId: selectedCourseId, grades })
      });
      if (res.ok) {
        await loadDoctorCourses();
        alert("✅ تم حفظ درجات المقرر وظهرت للطلاب فوراً!");
      } else {
        alert("❌ تعذر حفظ الدرجات.");
      }
      renderStudioBody();
    };
  }
}

async function openDoctorStudio() {
  let modal = document.getElementById("csai-lms-studio");
  if (modal) modal.remove();

  modal = document.createElement("div");
  modal.id = "csai-lms-studio";
  modal.style.cssText = "position:fixed;inset:0;z-index:99995;background:rgba(15,23,42,0.8);backdrop-filter:blur(5px);display:flex;align-items:center;justify-content:center;padding:14px;direction:rtl;font-family:inherit;";
  modal.innerHTML = `
    <div style="width:100%;max-width:1180px;max-height:92vh;background:#f8fafc;border-radius:18px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,0.45);">
      <div style="background:#7f1d1d;color:#fff;padding:14px 20px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div>
          <div style="font-size:18px;font-weight:900;">🎓 استوديو المقرر التعليمي — المحاضرات والكويزات والدرجات</div>
          <div style="font-size:12px;opacity:0.85;">كلية الحاسبات والذكاء الاصطناعي • Cloudflare D1</div>
        </div>
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
          <select id="csai-lms-course-sel" style="padding:8px 12px;border-radius:8px;border:none;font-weight:800;min-width:220px;"></select>
          <button id="csai-lms-close" type="button" style="background:rgba(255,255,255,0.18);color:#fff;border:none;width:34px;height:34px;border-radius:50%;font-size:16px;cursor:pointer;">✕</button>
        </div>
      </div>
      <div style="background:#fff;border-bottom:1px solid #e2e8f0;padding:10px 20px;display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" class="csai-lms-tab" data-tab="materials" style="padding:8px 16px;border-radius:999px;border:none;font-weight:800;cursor:pointer;">📚 ملفات المحاضرات</button>
        <button type="button" class="csai-lms-tab" data-tab="quizzes" style="padding:8px 16px;border-radius:999px;border:none;font-weight:800;cursor:pointer;">📝 الكويزات الأونلاين ومنع الغش</button>
        <button type="button" class="csai-lms-tab" data-tab="grades" style="padding:8px 16px;border-radius:999px;border:none;font-weight:800;cursor:pointer;">📊 رصد الدرجات</button>
      </div>
      <div id="csai-lms-body" style="padding:18px;overflow-y:auto;flex:1;">
        <div style="text-align:center;padding:50px;font-weight:700;color:#475569;">⏳ جاري تحميل مقرراتك من Cloudflare D1...</div>
      </div>
    </div>`;
  document.body.appendChild(modal);

  document.getElementById("csai-lms-close").onclick = () => modal.remove();

  const syncTabButtons = () => {
    modal.querySelectorAll(".csai-lms-tab").forEach((b) => {
      const on = b.dataset.tab === activeTab;
      b.style.background = on ? "#7f1d1d" : "#f1f5f9";
      b.style.color = on ? "#fff" : "#334155";
    });
  };
  modal.querySelectorAll(".csai-lms-tab").forEach((b) => {
    b.onclick = () => { activeTab = b.dataset.tab; syncTabButtons(); renderStudioBody(); };
  });
  syncTabButtons();

  try {
    await loadDoctorCourses();
    const sel = document.getElementById("csai-lms-course-sel");
    sel.innerHTML = coursesCache.map((c) => `<option value="${esc(c.id)}" ${c.id === selectedCourseId ? "selected" : ""}>${esc(c.courseCode)} — ${esc(c.courseName)}</option>`).join("");
    sel.onchange = async () => {
      selectedCourseId = sel.value;
      document.getElementById("csai-lms-body").innerHTML = `<div style="text-align:center;padding:40px;font-weight:700;color:#475569;">⏳ جاري تحميل بيانات المقرر...</div>`;
      await loadCourseDetails();
      renderStudioBody();
    };
    await loadCourseDetails();
    renderStudioBody();
  } catch (e) {
    document.getElementById("csai-lms-body").innerHTML = `<div style="text-align:center;padding:40px;color:#dc2626;font-weight:700;">❌ ${esc(e.message)}</div>`;
  }
}

function mountDoctorLmsButton() {
  if (location.pathname.includes("admin")) return;
  const sync = () => {
    const show = isLoggedInStaff();
    let fab = document.getElementById("csai-doctor-lms-fab");
    if (!show) {
      if (fab) fab.style.display = "none";
      return;
    }
    if (!fab) {
      fab = document.createElement("button");
      fab.id = "csai-doctor-lms-fab";
      fab.type = "button";
      fab.textContent = "🎓 المحاضرات والكويزات والدرجات";
      fab.style.cssText = "position:fixed;bottom:24px;right:24px;z-index:9998;background:linear-gradient(135deg,#7f1d1d,#b91c1c);color:#fff;border:2px solid #fbbf24;border-radius:999px;padding:12px 20px;font-weight:800;font-size:14px;cursor:pointer;box-shadow:0 10px 28px rgba(0,0,0,0.32);";
      fab.onclick = openDoctorStudio;
      document.body.appendChild(fab);
    }
    fab.style.display = "inline-flex";
  };
  sync();
  setInterval(sync, 900);
}

window.CSAI_DOCTOR_LMS = { open: openDoctorStudio };
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountDoctorLmsButton);
else mountDoctorLmsButton();
