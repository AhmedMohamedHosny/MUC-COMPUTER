import { CONFIG } from "./config.js";
import { getStoredToken } from "./cf-auth.js";

const API = CONFIG.apiBaseUrl;
let coursesCache = [];
let selectedCourseId = "";
let activeSubTab = "sections";
let sectionsCache = [];
const collapsedDocSecs = new Set();
let materialsCache = [];
let quizzesCache = [];
let announcementsCache = [];
let draftQuestions = [];
let storageCfg = { gdriveBridgeUrl: "", hasGeminiKey: false };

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

function fmtTime(ms) {
  if (!ms) return "—";
  try { return new Date(ms).toLocaleString("en-US", { dateStyle: "short", timeStyle: "short" }); }
  catch { return ""; }
}

function fmtDur(sec) {
  if (!sec) return "—";
  return `${Math.floor(sec / 60)}m ${sec % 60}s`;
}

function fmtSize(bytes) {
  if (!bytes) return "";
  if (bytes >= 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  return Math.round(bytes / 1024) + " KB";
}

function detectFileType(fileName) {
  const ext = (String(fileName || "").split(".").pop() || "").toLowerCase();
  if (["ppt", "pptx"].includes(ext)) return "slides";
  if (["mp4", "mov", "webm"].includes(ext)) return "video";
  if (["doc", "docx"].includes(ext)) return "docx";
  if (["png", "jpg", "jpeg", "webp"].includes(ext)) return "image";
  if (["zip", "rar", "7z"].includes(ext)) return "zip";
  return "pdf";
}

// =========================================================
// CLEAN IN-APP TOASTS & MODALS (Zero browser alert/prompt)
// =========================================================
function notify(msg, type = "ok") {
  let stack = document.getElementById("csai-lms-toasts");
  if (!stack) {
    stack = document.createElement("div");
    stack.id = "csai-lms-toasts";
    stack.style.cssText = "position:fixed;top:18px;right:18px;z-index:100001;display:flex;flex-direction:column;gap:8px;max-width:360px;";
    document.body.appendChild(stack);
  }
  const el = document.createElement("div");
  const bg = type === "err" ? "#991b1b" : type === "info" ? "#0369a1" : "#15803d";
  el.style.cssText = `background:${bg};color:#fff;padding:11px 16px;border-radius:10px;font-size:13px;font-weight:700;box-shadow:0 10px 28px rgba(0,0,0,0.28);animation:fadeIn .15s ease;`;
  el.textContent = msg;
  stack.appendChild(el);
  setTimeout(() => { el.style.opacity = "0"; el.style.transition = "opacity .25s"; setTimeout(() => el.remove(), 260); }, 3400);
}

function openCleanModal({ title, subtitle = "", bodyHtml, maxWidth = 520 }) {
  const prev = document.getElementById("csai-lms-modal-backdrop");
  if (prev) prev.remove();
  const backdrop = document.createElement("div");
  backdrop.id = "csai-lms-modal-backdrop";
  backdrop.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,0.72);backdrop-filter:blur(5px);display:flex;align-items:center;justify-content:center;padding:14px;";
  backdrop.innerHTML = `
    <div style="width:100%;max-width:${maxWidth}px;max-height:90vh;display:flex;flex-direction:column;background:#ffffff;color:#0f172a;border-radius:16px;overflow:hidden;box-shadow:0 24px 64px rgba(0,0,0,0.4);">
      <div style="padding:16px 20px;border-bottom:1px solid #e2e8f0;display:flex;justify-content:space-between;align-items:center;background:#f8fafc;">
        <div>
          <div style="font-size:16.5px;font-weight:800;color:#0f172a;">${title}</div>
          ${subtitle ? `<div style="font-size:12px;color:#64748b;margin-top:2px;">${subtitle}</div>` : ""}
        </div>
        <button id="lms-m-close" type="button" style="background:#e2e8f0;color:#334155;border:none;width:30px;height:30px;border-radius:50%;font-weight:800;cursor:pointer;">✕</button>
      </div>
      <div id="lms-m-body" style="padding:18px 20px;overflow-y:auto;color:#0f172a;">${bodyHtml}</div>
    </div>`;
  document.body.appendChild(backdrop);
  const close = () => backdrop.remove();
  backdrop.querySelector("#lms-m-close").onclick = close;
  backdrop.onclick = (e) => { if (e.target === backdrop) close(); };
  return { backdrop, body: backdrop.querySelector("#lms-m-body"), close };
}

function uiConfirm({ title, message, confirmText = "Confirm", danger = false }) {
  return new Promise((resolve) => {
    const { body, close } = openCleanModal({
      title,
      maxWidth: 420,
      bodyHtml: `
        <p style="margin:0 0 18px;font-size:13.5px;color:#334155;line-height:1.6;">${esc(message)}</p>
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button id="cf-no" type="button" style="background:#e2e8f0;color:#1e293b;border:none;padding:9px 16px;border-radius:8px;font-weight:700;cursor:pointer;">Cancel</button>
          <button id="cf-yes" type="button" style="background:${danger ? "#dc2626" : "#7f1d1d"};color:#fff;border:none;padding:9px 18px;border-radius:8px;font-weight:700;cursor:pointer;">${esc(confirmText)}</button>
        </div>`
    });
    body.querySelector("#cf-no").onclick = () => { close(); resolve(false); };
    body.querySelector("#cf-yes").onclick = () => { close(); resolve(true); };
  });
}

// =========================================================
// FILE UPLOAD ENGINES (50MB D1 Direct + Google Drive Bridge)
// =========================================================
function arrayBufferToBase64(bytes) {
  let binary = "";
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

async function uploadFileSmart(courseId, file, destination, onProgress) {
  if (destination === "gdrive") {
    if (!storageCfg.gdriveBridgeUrl) throw new Error("\u0644\u0645 \u064a\u062a\u0645 \u062a\u0647\u064a\u0626\u0629 \u0627\u0644\u0633\u062d\u0627\u0628\u0629 \u0627\u0644\u0623\u0643\u0627\u062f\u064a\u0645\u064a\u0629 \u0628\u0639\u062f\u060c \u064a\u0631\u062c\u0649 \u0645\u0631\u0627\u062c\u0639\u0629 \u0645\u0634\u0631\u0641 \u0627\u0644\u0645\u0646\u0638\u0648\u0645\u0629.");
    if (file.size > 35 * 1024 * 1024) throw new Error("\u0627\u0644\u062d\u062f \u0627\u0644\u0623\u0642\u0635\u0649 \u0644\u062d\u062c\u0645 \u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0648\u0627\u062d\u062f \u0647\u0648 35 \u0645\u064a\u062c\u0627 (35 MB). \u0644\u0644\u0645\u0644\u0641\u0627\u062a \u0627\u0644\u0623\u0643\u0628\u0631 \u0627\u0633\u062a\u062e\u062f\u0645 \u0631\u0627\u0628\u0637\u0627\u064b \u062e\u0627\u0631\u062c\u064a\u0627\u064b.");
    onProgress(4, "\u062c\u0627\u0631\u064a \u062a\u062c\u0647\u064a\u0632 \u0627\u0644\u0645\u0644\u0641 \u0644\u0644\u0631\u0641\u0639...");
    const buf = new Uint8Array(await file.arrayBuffer());
    const dataB64 = arrayBufferToBase64(buf);
    const payloadStr = JSON.stringify({ courseId, fileName: file.name, mimeType: file.type || "application/octet-stream", dataB64 });

    const data = await new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      let cloudTicker = null;
      let cloudSec = 0;
      const stopTicker = () => { if (cloudTicker) { clearInterval(cloudTicker); cloudTicker = null; } };

      xhr.open("POST", `${API}/api/lms/files/gdrive-upload`, true);
      const hdrs = authHeaders();
      Object.keys(hdrs).forEach((k) => xhr.setRequestHeader(k, hdrs[k]));

      xhr.upload.onprogress = (ev) => {
        if (!ev.lengthComputable || ev.total <= 0) return;
        const ratio = Math.min(1, ev.loaded / ev.total);
        const pct = Math.min(76, Math.max(6, Math.round(6 + ratio * 70)));
        const sentBytes = Math.min(file.size, Math.round(file.size * ratio));
        onProgress(pct, `\u062c\u0627\u0631\u064a \u0627\u0644\u0631\u0641\u0639 \u0644\u0644\u0633\u064a\u0631\u0641\u0631: ${Math.round(ratio * 100)}% (${fmtSize(sentBytes)} / ${fmtSize(file.size)})`);
      };

      xhr.upload.onload = () => {
        onProgress(78, "\u0648\u0635\u0644 \u0644\u0644\u0633\u064a\u0631\u0641\u0631 \u2014 \u062c\u0627\u0631\u064a \u0627\u0644\u062d\u0641\u0638 \u0641\u064a \u0627\u0644\u0633\u062d\u0627\u0628\u0629 \u0627\u0644\u0623\u0643\u0627\u062f\u064a\u0645\u064a\u0629...");
        cloudTicker = setInterval(() => {
          cloudSec++;
          const pct = Math.min(96, 78 + cloudSec * 2);
          onProgress(pct, `\u062c\u0627\u0631\u064a \u0627\u0644\u062d\u0641\u0638 \u0648\u0627\u0644\u062a\u0648\u062b\u064a\u0642 \u0641\u064a \u0627\u0644\u0633\u062d\u0627\u0628\u0629 \u0627\u0644\u0623\u0643\u0627\u062f\u064a\u0645\u064a\u0629... (${cloudSec}\u062b)`);
        }, 1000);
      };

      xhr.onload = () => {
        stopTicker();
        let parsed = {};
        try { parsed = JSON.parse(xhr.responseText || "{}"); } catch {}
        if (xhr.status >= 200 && xhr.status < 300 && parsed.ok && parsed.url) resolve(parsed);
        else reject(new Error(parsed.error || `\u062a\u0639\u0630\u0631 \u0631\u0641\u0639 \u0627\u0644\u0645\u0644\u0641 (\u0643\u0648\u062f ${xhr.status})\u060c \u062d\u0627\u0648\u0644 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649.`));
      };
      xhr.onerror = () => { stopTicker(); reject(new Error("\u0627\u0646\u0642\u0637\u0639 \u0627\u0644\u0627\u062a\u0635\u0627\u0644 \u0623\u062b\u0646\u0627\u0621 \u0627\u0644\u0631\u0641\u0639\u060c \u062d\u0627\u0648\u0644 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649.")); };
      xhr.ontimeout = () => { stopTicker(); reject(new Error("\u0627\u0646\u062a\u0647\u062a \u0645\u0647\u0644\u0629 \u0627\u0644\u0631\u0641\u0639 \u2014 \u062a\u0623\u0643\u062f \u0645\u0646 \u0627\u0633\u062a\u0642\u0631\u0627\u0631 \u0627\u0644\u0625\u0646\u062a\u0631\u0646\u062a.")); };
      xhr.timeout = 120000;
      xhr.send(payloadStr);
    });

    onProgress(100, "\u062a\u0645 \u0631\u0641\u0639 \u0627\u0644\u0645\u0644\u0641 \u0628\u0646\u062c\u0627\u062d!");
    return { fileId: "", fileUrl: data.url };
  }

  // Default: Direct Cloudflare D1 Chunked Upload (up to 50 MB)
  if (file.size > 35 * 1024 * 1024) throw new Error("الحد الأقصى لحجم الملف الواحد هو 35 ميجا (35 MB). للملفات الأكبر استخدم رابطاً خارجياً.");
  const initRes = await fetch(`${API}/api/lms/files/init`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ courseId, fileName: file.name, mimeType: file.type || "application/octet-stream", sizeBytes: file.size })
  });
  const initData = await initRes.json();
  if (!initRes.ok) throw new Error(initData.error || "Failed to initialize upload");
  const fileId = initData.fileId;

  const buf = new Uint8Array(await file.arrayBuffer());
  const chunkSize = 480 * 1024; // ~480KB binary (~640KB b64) -> fast & safe in D1
  const totalChunks = Math.max(1, Math.ceil(buf.length / chunkSize));

  for (let i = 0; i < totalChunks; i++) {
    const slice = buf.subarray(i * chunkSize, (i + 1) * chunkSize);
    const dataB64 = arrayBufferToBase64(slice);
    const cRes = await fetch(`${API}/api/lms/files/${encodeURIComponent(fileId)}/chunk`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ chunkIndex: i, dataB64 })
    });
    if (!cRes.ok) throw new Error(`Upload interrupted on chunk ${i + 1}/${totalChunks}`);
    const pct = Math.round(((i + 1) / totalChunks) * 100);
    onProgress(pct, `Uploading ${pct}% (${fmtSize(Math.min((i + 1) * chunkSize, file.size))} / ${fmtSize(file.size)})...`);
  }
  return { fileId, fileUrl: "" };
}

function resetDraftQuestions() {
  draftQuestions = [{ id: "q_1", type: "mcq", text: "", options: ["", "", "", ""], correctIndex: 0, marks: 1 }];
}

function syncLocalGradebookCache(courseId, title, maxVal, colId) {
  try {
    const key = `muc_grades_${courseId}`;
    const localData = (window.AppState?.courseGradesCache?.[courseId]) || JSON.parse(localStorage.getItem(key) || "null") || { columns: [], scores: {}, rules: [] };
    if (!Array.isArray(localData.columns)) localData.columns = [];
    const ex = localData.columns.find((c) => c.id === colId || String(c.title || "").toLowerCase() === title.toLowerCase());
    if (ex) { ex.title = title; ex.max = Number(maxVal) || 10; }
    else localData.columns.push({ id: colId, title, max: Number(maxVal) || 10 });
    if (window.AppState?.courseGradesCache) window.AppState.courseGradesCache[courseId] = localData;
    localStorage.setItem(key, JSON.stringify(localData));
  } catch {}
}

function exportQuizCsv(quiz) {
  const rows = [["Student ID", "Student Name", "Score", "Total Marks", "Duration", "Violations", "Auto-Submitted", "Submitted At"]];
  for (const s of quiz.submissions || []) {
    rows.push([s.studentId, s.studentName, s.score, s.totalMarks, fmtDur(s.durationSeconds), s.tabSwitches, s.autoSubmitted ? `Yes (${s.autoReason})` : "No", fmtTime(s.submittedAt)]);
  }
  const csv = "\uFEFF" + rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${quiz.title.replace(/\s+/g, "_")}_results.csv`;
  a.click();
}

async function loadCourses() {
  const [cRes, stRes] = await Promise.all([
    fetch(`${API}/api/lms/doctor/courses`, { headers: authHeaders() }),
    fetch(`${API}/api/lms/settings/storage`, { headers: authHeaders() }).catch(() => null)
  ]);
  const data = await cRes.json();
  if (!cRes.ok) throw new Error(data.error || "Unable to load courses");
  coursesCache = data.courses || [];
  if (stRes && stRes.ok) storageCfg = await stRes.json();
  if (!selectedCourseId || !coursesCache.some((c) => c.id === selectedCourseId)) {
    selectedCourseId = coursesCache[0] ? coursesCache[0].id : "";
  }
}

async function loadCourseContent() {
  if (!selectedCourseId) return;
  const [sRes, mRes, qRes, aRes] = await Promise.all([
    fetch(`${API}/api/lms/sections/${encodeURIComponent(selectedCourseId)}`, { headers: authHeaders() }),
    fetch(`${API}/api/lms/materials/${encodeURIComponent(selectedCourseId)}`, { headers: authHeaders() }),
    fetch(`${API}/api/lms/quizzes/manage/${encodeURIComponent(selectedCourseId)}`, { headers: authHeaders() }),
    fetch(`${API}/api/lms/announcements/${encodeURIComponent(selectedCourseId)}`, { headers: authHeaders() }).catch(() => null),
  ]);
  sectionsCache = (await sRes.json()).sections || [];
  materialsCache = (await mRes.json()).materials || [];
  quizzesCache = (await qRes.json()).quizzes || [];
  announcementsCache = aRes && aRes.ok ? ((await aRes.json()).announcements || []) : [];
}

// =========================================================
// CLEAN MODALS: ADD SECTION / RENAME / CLOUD STORAGE / AI SCANNER
// =========================================================
function openAddSectionModal() {
  const presets = ["Lectures", "Sheets", "Labs & Sections", "Assignments", "Midterm Results", "Revision & Past Exams", "Project Teams", "Online Quizzes"];
  const { body, close } = openCleanModal({
    title: "➕ Add Main Course Section",
    subtitle: "Create a new accordion section visible in the student course stream.",
    maxWidth: 480,
    bodyHtml: `
      <div style="margin-bottom:12px;">
        <div style="font-size:12px;font-weight:700;color:#475569;margin-bottom:6px;">Quick Presets:</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${presets.map((p) => `<button type="button" class="sec-preset-chip" data-name="${esc(p)}" style="background:#f1f5f9;color:#0f172a;border:1px solid #cbd5e1;padding:5px 10px;border-radius:999px;font-size:12px;font-weight:700;cursor:pointer;">${esc(p)}</button>`).join("")}
        </div>
      </div>
      <div style="margin-bottom:14px;">
        <label style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:5px;">Section Title *</label>
        <input id="new-sec-title" type="text" placeholder="e.g. Week 5 — Deep Learning" style="width:100%;box-sizing:border-box;padding:10px 12px;border:1.5px solid #cbd5e1;border-radius:9px;font-size:14px;color:#0f172a;background:#fff;" />
      </div>
      <div style="margin-bottom:16px;">
        <label style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:5px;">Section Type</label>
        <select id="new-sec-type" style="width:100%;padding:9px 12px;border:1.5px solid #cbd5e1;border-radius:9px;font-size:13.5px;color:#0f172a;background:#fff;">
          <option value="custom">📂 Files, Lectures, Sheets & Links</option>
          <option value="quizzes">📝 Online Quizzes Container</option>
        </select>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px;">
        <button id="ns-cancel" type="button" style="background:#e2e8f0;color:#1e293b;border:none;padding:9px 15px;border-radius:8px;font-weight:700;cursor:pointer;">Cancel</button>
        <button id="ns-save" type="button" style="background:#7f1d1d;color:#fff;border:none;padding:9px 18px;border-radius:8px;font-weight:800;cursor:pointer;">Create Section</button>
      </div>`
  });

  const titleInp = body.querySelector("#new-sec-title");
  const typeSel = body.querySelector("#new-sec-type");
  setTimeout(() => titleInp.focus(), 60);

  body.querySelectorAll(".sec-preset-chip").forEach((c) => {
    c.onclick = () => {
      titleInp.value = c.dataset.name;
      typeSel.value = c.dataset.name === "Online Quizzes" ? "quizzes" : "custom";
    };
  });
  body.querySelector("#ns-cancel").onclick = close;
  body.querySelector("#ns-save").onclick = async () => {
    const title = titleInp.value.trim();
    if (!title) return notify("Please enter a section title.", "err");
    const btn = body.querySelector("#ns-save");
    btn.disabled = true; btn.textContent = "Creating...";
    const res = await fetch(`${API}/api/lms/sections`, {
      method: "POST", headers: authHeaders(), body: JSON.stringify({ courseId: selectedCourseId, title, sectionType: typeSel.value })
    });
    if (!res.ok) { notify("Failed to create section.", "err"); btn.disabled = false; btn.textContent = "Create Section"; return; }
    close();
    await loadCourseContent();
    renderView();
    notify(`✅ Section "${title}" created!`);
  };
}

function openRenameSectionModal(sec) {
  const { body, close } = openCleanModal({
    title: "✏️ Rename Section",
    maxWidth: 420,
    bodyHtml: `
      <div style="margin-bottom:16px;">
        <label style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:5px;">New Title *</label>
        <input id="rn-sec-inp" type="text" value="${esc(sec.title)}" style="width:100%;box-sizing:border-box;padding:10px 12px;border:1.5px solid #cbd5e1;border-radius:9px;font-size:14px;color:#0f172a;background:#fff;" />
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px;">
        <button id="rn-cancel" type="button" style="background:#e2e8f0;color:#1e293b;border:none;padding:9px 15px;border-radius:8px;font-weight:700;cursor:pointer;">Cancel</button>
        <button id="rn-save" type="button" style="background:#7f1d1d;color:#fff;border:none;padding:9px 18px;border-radius:8px;font-weight:800;cursor:pointer;">Save Name</button>
      </div>`
  });
  const inp = body.querySelector("#rn-sec-inp");
  setTimeout(() => { inp.focus(); inp.select(); }, 60);
  body.querySelector("#rn-cancel").onclick = close;
  body.querySelector("#rn-save").onclick = async () => {
    const title = inp.value.trim();
    if (!title) return notify("Title cannot be empty.", "err");
    const res = await fetch(`${API}/api/lms/sections/${encodeURIComponent(sec.id)}/update`, {
      method: "POST", headers: authHeaders(), body: JSON.stringify({ title })
    });
    if (!res.ok) return notify("Failed to rename section.", "err");
    close();
    await loadCourseContent();
    renderView();
    notify(`✅ Section renamed to "${title}"`);
  };
}

function openStorageSettingsModal() {
  const appsScriptCode = `function doPost(e) {
  var d = JSON.parse(e.postData.contents);
  var root = DriveApp.getFoldersByName("MUC_CSAI_Portal");
  var folder = root.hasNext() ? root.next() : DriveApp.createFolder("MUC_CSAI_Portal");
  var bytes = Utilities.base64Decode(d.dataB64);
  var blob = Utilities.newBlob(bytes, d.mimeType, (d.courseId || "CSAI") + "_" + d.fileName);
  var file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return ContentService.createTextOutput(JSON.stringify({ ok: true, url: file.getUrl() })).setMimeType(ContentService.MimeType.JSON);
}`;

  const { body, close } = openCleanModal({
    title: "☁️ Cloud Storage Settings (50MB Direct + 15GB Google Drive)",
    subtitle: "Direct uploads up to 50 MB work out-of-the-box. Optionally connect your free 15 GB Google Drive.",
    maxWidth: 580,
    bodyHtml: `
      <div style="background:#f0fdf4;border:1px solid #bbf7d0;color:#166534;padding:10px 12px;border-radius:9px;font-size:12.5px;font-weight:700;margin-bottom:14px;">
        ✅ Direct Cloudflare Storage is active (up to <b>50 MB</b> per file). Connecting Google Drive lets you save files directly to your own <b>15 GB free Drive folder</b>.
      </div>
      <div style="margin-bottom:12px;">
        <label style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:5px;">Google Apps Script Web App URL (optional)</label>
        <input id="gd-url-inp" type="url" value="${esc(storageCfg.gdriveBridgeUrl)}" placeholder="https://script.google.com/macros/s/AKfycb.../exec" style="width:100%;box-sizing:border-box;padding:10px;border:1.5px solid #cbd5e1;border-radius:8px;color:#0f172a;background:#fff;" />
      </div>
      <details style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:9px;padding:10px 12px;margin-bottom:14px;font-size:12px;color:#334155;">
        <summary style="cursor:pointer;font-weight:800;color:#0284c7;">📖 How to get your free Google Drive Web App URL (60 seconds)</summary>
        <ol style="margin:8px 0;padding-left:18px;line-height:1.7;">
          <li>Go to <b>script.google.com</b> → Click <b>New Project</b>.</li>
          <li>Paste the 10-line code below, click <b>Deploy → New deployment → Web app</b>.</li>
          <li>Set <b>Execute as: Me</b> and <b>Who has access: Anyone</b> → Click <b>Deploy</b> and copy the URL here.</li>
        </ol>
        <pre style="background:#0f172a;color:#e2e8f0;padding:10px;border-radius:8px;overflow-x:auto;font-size:11px;margin:6px 0 0;">${esc(appsScriptCode)}</pre>
      </details>
      <div style="display:flex;justify-content:flex-end;gap:8px;">
        <button id="gd-cancel" type="button" style="background:#e2e8f0;color:#1e293b;border:none;padding:9px 15px;border-radius:8px;font-weight:700;cursor:pointer;">Close</button>
        <button id="gd-save" type="button" style="background:#7f1d1d;color:#fff;border:none;padding:9px 18px;border-radius:8px;font-weight:800;cursor:pointer;">Save Storage Settings</button>
      </div>`
  });

  body.querySelector("#gd-cancel").onclick = close;
  body.querySelector("#gd-save").onclick = async () => {
    const url = body.querySelector("#gd-url-inp").value.trim();
    const res = await fetch(`${API}/api/lms/settings/storage`, {
      method: "POST", headers: authHeaders(), body: JSON.stringify({ gdriveBridgeUrl: url })
    });
    const d = await res.json();
    if (!res.ok) return notify(d.error || "Invalid URL", "err");
    storageCfg.gdriveBridgeUrl = d.gdriveBridgeUrl || "";
    close();
    notify(url ? "✅ Google Drive 15 GB Bridge connected!" : "ℹ️ Google Drive Bridge disconnected (using 50 MB direct storage).");
  };
}

function openAddItemModal(section) {
  const { body, close } = openCleanModal({
    title: `➕ Add Content to "${esc(section.title)}"`,
    subtitle: "Upload directly from your computer/phone (up to 35 MB) or attach an external link.",
    maxWidth: 530,
    bodyHtml: `
      <div style="display:flex;gap:8px;margin-bottom:14px;">
        <button id="aim-mode-file" type="button" style="flex:1;padding:9px;border-radius:8px;border:none;background:#7f1d1d;color:#fff;font-weight:700;cursor:pointer;">📁 Upload from Device (35 MB)</button>
        <button id="aim-mode-link" type="button" style="flex:1;padding:9px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;color:#334155;font-weight:700;cursor:pointer;">🔗 External Link / YouTube</button>
      </div>

      <div style="display:grid;gap:12px;">
        <div>
          <label style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px;">Title *</label>
          <input id="aim-title" type="text" placeholder="e.g. Lecture 1 — Introduction to AI" style="width:100%;box-sizing:border-box;padding:10px;border:1.5px solid #cbd5e1;border-radius:8px;color:#0f172a;background:#fff;" />
        </div>

        <div id="aim-file-wrap">
          <div id="aim-dropzone" style="border:2px dashed #94a3b8;border-radius:12px;padding:22px 14px;text-align:center;background:#f8fafc;cursor:pointer;transition:all .15s;">
            <div style="font-size:26px;margin-bottom:4px;">📄</div>
            <div id="aim-drop-label" style="font-size:13px;font-weight:700;color:#0f172a;">Click to choose a file or drag & drop here</div>
            <div style="font-size:11.5px;color:#64748b;margin-top:3px;">PDF, PPTX, DOCX, ZIP — Max <b>35 MB</b> per file</div>
            <input id="aim-file-input" type="file" style="display:none;" />
          </div>
          ${storageCfg.gdriveBridgeUrl ? `
            <div style="display:none;"><!-- MUC_HIDE_DRIVE_FROM_DOCTOR_V1 -->
              <label style="cursor:pointer;"><input type="radio" name="aim-dest" value="gdrive" checked> ☁️ Save to Google Drive (College Cloud)</label>
              <label style="cursor:pointer;"><input type="radio" name="aim-dest" value="d1"> ⚡ Direct Portal Storage (up to 50 MB)</label>
            </div>` : ""}
          <div id="aim-progress-wrap" style="display:none;margin-top:10px;">
            <div id="aim-progress-txt" style="font-size:12px;font-weight:700;color:#0284c7;margin-bottom:4px;">Uploading 0%...</div>
            <div style="height:8px;background:#e2e8f0;border-radius:999px;overflow:hidden;"><div id="aim-progress-bar" style="height:100%;width:0%;background:#0284c7;transition:width .15s;"></div></div>
          </div>
        </div>

        <div id="aim-link-wrap" style="display:none;">
          <label style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px;">External URL (YouTube, Cloud Link, GitHub — Unlimited Size) *</label>
          <input id="aim-url-input" type="url" placeholder="https://drive.google.com/file/d/..." style="width:100%;box-sizing:border-box;padding:10px;border:1.5px solid #cbd5e1;border-radius:8px;color:#0f172a;background:#fff;" />
        </div>

        <div>
          <label style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px;">Notes / Instructions (optional)</label>
          <textarea id="aim-desc" rows="2" placeholder="Optional notes or due date for students..." style="width:100%;box-sizing:border-box;padding:9px;border:1.5px solid #cbd5e1;border-radius:8px;color:#0f172a;background:#fff;"></textarea>
        </div>

        <div style="background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:10px;padding:10px 12px;">
          <div style="font-size:12px;font-weight:800;color:#0f172a;margin-bottom:7px;">🕒 موعد ظهور المحاضرة للطلاب (Release Schedule)</div>
          <div style="display:flex;gap:14px;flex-wrap:wrap;font-size:12.5px;font-weight:700;color:#334155;">
            <label style="cursor:pointer;display:flex;align-items:center;gap:5px;">
              <input type="radio" name="aim-sched" value="now" checked> 📤 نشر فوري الآن
            </label>
            <label style="cursor:pointer;display:flex;align-items:center;gap:5px;">
              <input type="radio" name="aim-sched" value="later"> 🗓️ جدولة بيوم وساعة محددة
            </label>
          </div>
          <div id="aim-sched-wrap" style="display:none;margin-top:9px;">
            <label style="display:block;font-size:11.5px;font-weight:700;color:#64748b;margin-bottom:4px;">اختر اليوم والساعة (تظهر تلقائياً للطلاب في هذا التوقيت بالضبط):</label>
            <input id="aim-publish-at" type="datetime-local" style="width:100%;box-sizing:border-box;padding:9px;border:1.5px solid #cbd5e1;border-radius:8px;color:#0f172a;background:#fff;font-family:inherit;" />
          </div>
        </div>

        <div id="aim-err" style="display:none;background:#fee2e2;color:#b91c1c;padding:8px 10px;border-radius:8px;font-size:12.5px;font-weight:700;"></div>

        <button id="aim-submit" type="button" style="background:#7f1d1d;color:#fff;border:none;padding:11px;border-radius:9px;font-weight:800;font-size:14px;cursor:pointer;">📤 Publish to Students</button>
      </div>`
  });

  let mode = "file";
  let pickedFile = null;
  const btnFile = body.querySelector("#aim-mode-file");
  const btnLink = body.querySelector("#aim-mode-link");
  const fileWrap = body.querySelector("#aim-file-wrap");
  const linkWrap = body.querySelector("#aim-link-wrap");
  const dropzone = body.querySelector("#aim-dropzone");
  const dropLabel = body.querySelector("#aim-drop-label");
  const fileInp = body.querySelector("#aim-file-input");
  const titleInp = body.querySelector("#aim-title");
  const errBox = body.querySelector("#aim-err");
  const submitBtn = body.querySelector("#aim-submit");

  const setPickedFile = (f) => {
    if (!f) return;
    pickedFile = f;
    dropLabel.innerHTML = `✅ <b>${esc(f.name)}</b> (${fmtSize(f.size)})`;
    dropzone.style.borderColor = "#16a34a";
    dropzone.style.background = "#f0fdf4";
    if (!titleInp.value.trim()) titleInp.value = f.name.replace(/\.[^.]+$/, "");
  };

  dropzone.onclick = () => fileInp.click();
  fileInp.onchange = () => setPickedFile(fileInp.files[0]);
  dropzone.ondragover = (e) => { e.preventDefault(); dropzone.style.borderColor = "#0284c7"; dropzone.style.background = "#e0f2fe"; };
  dropzone.ondragleave = () => { dropzone.style.borderColor = pickedFile ? "#16a34a" : "#94a3b8"; dropzone.style.background = pickedFile ? "#f0fdf4" : "#f8fafc"; };
  dropzone.ondrop = (e) => { e.preventDefault(); setPickedFile(e.dataTransfer.files[0]); };

  btnFile.onclick = () => {
    mode = "file"; fileWrap.style.display = "block"; linkWrap.style.display = "none";
    btnFile.style.background = "#7f1d1d"; btnFile.style.color = "#fff";
    btnLink.style.background = "#f8fafc"; btnLink.style.color = "#334155";
  };
  btnLink.onclick = () => {
    mode = "link"; fileWrap.style.display = "none"; linkWrap.style.display = "block";
    btnLink.style.background = "#7f1d1d"; btnLink.style.color = "#fff";
    btnFile.style.background = "#f8fafc"; btnFile.style.color = "#334155";
  };

  // MUC_DOCTOR_SCHEDULE_V1
  const schedWrap = body.querySelector("#aim-sched-wrap");
  const schedInp = body.querySelector("#aim-publish-at");
  body.querySelectorAll('input[name="aim-sched"]').forEach((r) => {
    r.onchange = () => {
      const later = r.value === "later" && r.checked;
      schedWrap.style.display = later ? "block" : "none";
      submitBtn.textContent = later ? "🕒 جدولة النشر التلقائي" : "📤 Publish to Students";
      if (later && !schedInp.value) {
        const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
        d.setMinutes(0, 0, 0);
        const pad = (n) => String(n).padStart(2, "0");
        schedInp.value = d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + "T" + pad(d.getHours()) + ":00";
      }
    };
  });

  submitBtn.onclick = async () => {
    const title = titleInp.value.trim();
    const description = body.querySelector("#aim-desc").value.trim();
    errBox.style.display = "none";
    if (!title) { errBox.style.display = "block"; errBox.textContent = "Please enter a title."; return; }

    submitBtn.disabled = true;
    try {
      let fileId = "", fileUrl = "", fileType = "link";
      if (mode === "file") {
        if (!pickedFile) throw new Error("Please select or drop a file first.");
        const destEl = body.querySelector('input[name="aim-dest"]:checked');
        const dest = destEl ? destEl.value : "d1";
        body.querySelector("#aim-progress-wrap").style.display = "block";
        submitBtn.textContent = "⏳ Uploading...";
        const up = await uploadFileSmart(selectedCourseId, pickedFile, dest, (pct, label) => {
          body.querySelector("#aim-progress-txt").textContent = label;
          body.querySelector("#aim-progress-bar").style.width = `${pct}%`;
        });
        fileId = up.fileId;
        fileUrl = up.fileUrl;
        fileType = detectFileType(pickedFile.name);
      } else {
        fileUrl = body.querySelector("#aim-url-input").value.trim();
        if (!fileUrl) throw new Error("Please paste a valid URL.");
        fileType = /youtube\.com|youtu\.be/i.test(fileUrl) ? "video" : /\.pdf($|\?)/i.test(fileUrl) ? "pdf" : /\.pptx?($|\?)/i.test(fileUrl) ? "slides" : "link";
      }

      const res = await fetch(`${API}/api/lms/materials`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          courseId: selectedCourseId,
          sectionId: section.id,
          title,
          description,
          fileId,
          fileUrl,
          fileType,
          publishAt: (() => {
            const isLater = body.querySelector('input[name="aim-sched"]:checked')?.value === "later";
            if (!isLater) return 0;
            const rawDt = schedInp ? schedInp.value : "";
            const ts = rawDt ? new Date(rawDt).getTime() : 0;
            if (!ts || isNaN(ts)) throw new Error("يرجى اختيار تاريخ وساعة صحيحة للجدولة.");
            return ts;
          })()
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to publish item");
      close();
      await loadCourseContent();
      renderView();
      notify(body.querySelector('input[name="aim-sched"]:checked')?.value === "later" ? `🕒 تم جدولة "${title}" وستنزل تلقائياً في موعدها!` : `✅ "${title}" published to students!`);
    } catch (e) {
      errBox.style.display = "block";
      errBox.textContent = "❌ " + e.message;
      submitBtn.disabled = false;
      submitBtn.textContent = "📤 Publish to Students";
    }
  };
}

// =========================================================
// ✨ AI IMAGE-TO-QUIZ SCANNER + SMART TEXT PARSER
// =========================================================
function parseRawQuizText(raw) {
  const blocks = raw.trim().split(/\n\s*\n+/).map((b) => b.trim()).filter(Boolean);
  const out = [];
  for (const b of blocks) {
    const lines = b.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) continue;
    const qText = lines[0].replace(/^(\d+[\).\-\s]+|Q\d+[:.\s]+)/i, "").trim();
    const opts = [];
    let correctIndex = 0;
    for (let i = 1; i < lines.length; i++) {
      let line = lines[i];
      if (/^(answer|ans|correct|الإجابة)\s*[:\-]/i.test(line)) {
        const val = line.replace(/^(answer|ans|correct|الإجابة)\s*[:\-]\s*/i, "").trim().toUpperCase();
        const letterIdx = ["A", "B", "C", "D", "E"].indexOf(val[0]);
        if (letterIdx >= 0 && letterIdx < opts.length) correctIndex = letterIdx;
        else if (/true|صح/i.test(val)) correctIndex = 0;
        else if (/false|خطأ/i.test(val)) correctIndex = 1;
        continue;
      }
      const isMarked = /^\*|\*$|✅|✔|\(correct\)/i.test(line);
      line = line.replace(/^\*|\*$|✅|✔|\(correct\)/gi, "").replace(/^[A-Ea-e1-5][\).\-\s]+/, "").trim();
      if (!line) continue;
      if (isMarked) correctIndex = opts.length;
      opts.push(line);
    }
    if (qText && opts.length >= 2) {
      const isTf = opts.length === 2 && /true|false|صح|خطأ/i.test(opts.join(" "));
      out.push({ id: `txt_${Date.now()}_${out.length}`, type: isTf ? "tf" : "mcq", text: qText, options: opts, correctIndex, marks: 1 });
    }
  }
  return out;
}

function openAiQuizScannerModal(onExtracted) {
  const savedTempKey = localStorage.getItem("muc_csai_temp_gemini_key") || "";
  const { body, close } = openCleanModal({
    title: "✨ AI Quiz Scanner (Image / Screenshot → Auto Quiz)",
    subtitle: "Upload or paste (Ctrl+V) a photo of exam questions — AI extracts every question, options, and correct answer automatically.",
    maxWidth: 560,
    bodyHtml: `
      <div style="display:flex;gap:8px;margin-bottom:14px;">
        <button id="ais-tab-img" type="button" style="flex:1;padding:9px;border-radius:8px;border:none;background:#7c3aed;color:#fff;font-weight:800;cursor:pointer;">📸 Scan Image / Screenshot (AI)</button>
        <button id="ais-tab-txt" type="button" style="flex:1;padding:9px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;color:#334155;font-weight:700;cursor:pointer;">📋 Import from Text</button>
      </div>

      <div id="ais-img-panel">
        <div id="ais-drop" style="border:2px dashed #8b5cf6;border-radius:12px;padding:24px 14px;text-align:center;background:#f5f3ff;cursor:pointer;">
          <div style="font-size:30px;margin-bottom:4px;">🖼️</div>
          <div style="font-size:13.5px;font-weight:800;color:#4c1d95;">Click to choose image, Drag & Drop, or press Ctrl+V to Paste</div>
          <div style="font-size:11.5px;color:#6d28d9;margin-top:3px;">Supports printed exams, slides, screenshots, English & Arabic</div>
          <input id="ais-file" type="file" accept="image/*" style="display:none;" />
        </div>
        <div id="ais-preview-wrap" style="display:none;margin-top:10px;text-align:center;">
          <img id="ais-preview-img" style="max-height:200px;max-width:100%;border-radius:10px;border:1px solid #cbd5e1;" />
        </div>
        <label style="display:flex;align-items:center;gap:8px;margin-top:12px;font-size:12.5px;font-weight:700;color:#0f172a;cursor:pointer;">
          <input id="ais-autosolve" type="checkbox" checked style="width:16px;height:16px;accent-color:#7c3aed;" />
          Auto-solve & mark the correct answer if not highlighted in the image
        </label>
        <div id="ais-key-box" style="display:${storageCfg.hasGeminiKey ? "none" : "block"};margin-top:12px;background:#fffbeb;border:1px solid #fde68a;padding:10px 12px;border-radius:9px;">
          <label style="display:block;font-size:11.5px;font-weight:800;color:#92400e;margin-bottom:4px;">🔑 Free Gemini API Key (only needed if not set on Worker yet — saved locally):</label>
          <input id="ais-temp-key" type="password" value="${esc(savedTempKey)}" placeholder="AIzaSy... (from aistudio.google.com/apikey)" style="width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid #fcd34d;border-radius:7px;font-size:12.5px;background:#fff;color:#0f172a;" />
        </div>
        <div id="ais-err" style="display:none;margin-top:10px;background:#fee2e2;color:#b91c1c;padding:9px 11px;border-radius:8px;font-size:12.5px;font-weight:700;"></div>
        <button id="ais-run-img" type="button" style="margin-top:14px;width:100%;background:linear-gradient(135deg,#7c3aed,#4f46e5);color:#fff;border:none;padding:12px;border-radius:10px;font-weight:800;font-size:14px;cursor:pointer;">✨ Extract Questions & Correct Answers</button>
      </div>

      <div id="ais-txt-panel" style="display:none;">
        <div style="font-size:12px;color:#475569;margin-bottom:6px;">Paste questions separated by blank lines. Mark the correct answer with <b>*</b> or add <b>Answer: B</b>.</div>
        <textarea id="ais-raw-txt" rows="9" placeholder="1. Which data structure uses FIFO?\nA) Stack\n*B) Queue\nC) Tree\nD) Graph\n\n2. Python is a compiled-only language.\nA) True\n*B) False" style="width:100%;box-sizing:border-box;padding:10px;border:1.5px solid #cbd5e1;border-radius:9px;font-size:13px;font-family:monospace;color:#0f172a;background:#fff;"></textarea>
        <button id="ais-run-txt" type="button" style="margin-top:12px;width:100%;background:#0284c7;color:#fff;border:none;padding:11px;border-radius:9px;font-weight:800;font-size:14px;cursor:pointer;">📥 Import Questions to Quiz Builder</button>
      </div>`
  });

  let pickedB64 = "", pickedMime = "image/jpeg";
  const imgPanel = body.querySelector("#ais-img-panel");
  const txtPanel = body.querySelector("#ais-txt-panel");
  const tabImg = body.querySelector("#ais-tab-img");
  const tabTxt = body.querySelector("#ais-tab-txt");
  const drop = body.querySelector("#ais-drop");
  const fileInp = body.querySelector("#ais-file");
  const prevWrap = body.querySelector("#ais-preview-wrap");
  const prevImg = body.querySelector("#ais-preview-img");
  const errBox = body.querySelector("#ais-err");
  const runImg = body.querySelector("#ais-run-img");

  tabImg.onclick = () => { imgPanel.style.display = "block"; txtPanel.style.display = "none"; tabImg.style.background = "#7c3aed"; tabImg.style.color = "#fff"; tabTxt.style.background = "#f8fafc"; tabTxt.style.color = "#334155"; };
  tabTxt.onclick = () => { imgPanel.style.display = "none"; txtPanel.style.display = "block"; tabTxt.style.background = "#0284c7"; tabTxt.style.color = "#fff"; tabImg.style.background = "#f8fafc"; tabImg.style.color = "#334155"; };

  const loadImageFile = (file) => {
    if (!file || !file.type.startsWith("image/")) return;
    pickedMime = file.type;
    const reader = new FileReader();
    reader.onload = () => {
      pickedB64 = String(reader.result || "");
      prevImg.src = pickedB64;
      prevWrap.style.display = "block";
      drop.style.borderColor = "#16a34a";
      drop.style.background = "#f0fdf4";
    };
    reader.readAsDataURL(file);
  };

  drop.onclick = () => fileInp.click();
  fileInp.onchange = () => loadImageFile(fileInp.files[0]);
  drop.ondragover = (e) => { e.preventDefault(); drop.style.background = "#ede9fe"; };
  drop.ondrop = (e) => { e.preventDefault(); loadImageFile(e.dataTransfer.files[0]); };

  const onPaste = (e) => {
    if (!document.getElementById("csai-lms-modal-backdrop")) { window.removeEventListener("paste", onPaste); return; }
    const items = e.clipboardData?.items || [];
    for (const it of items) {
      if (it.type.startsWith("image/")) { loadImageFile(it.getAsFile()); break; }
    }
  };
  window.addEventListener("paste", onPaste);

  runImg.onclick = async () => {
    errBox.style.display = "none";
    if (!pickedB64) { errBox.style.display = "block"; errBox.textContent = "Please upload, drop, or paste (Ctrl+V) an image first."; return; }
    const tempApiKey = (body.querySelector("#ais-temp-key")?.value || "").trim();
    if (tempApiKey) localStorage.setItem("muc_csai_temp_gemini_key", tempApiKey);

    runImg.disabled = true;
    runImg.textContent = "⏳ AI is reading & solving questions from image...";
    try {
      const res = await fetch(`${API}/api/lms/quizzes/extract-image`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          imageBase64: pickedB64,
          mimeType: pickedMime,
          autoSolve: body.querySelector("#ais-autosolve").checked,
          tempApiKey
        })
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.needsApiKey) body.querySelector("#ais-key-box").style.display = "block";
        throw new Error(data.error || "Failed to scan image");
      }
      window.removeEventListener("paste", onPaste);
      close();
      onExtracted(data.questions, data.quizTitle);
      notify(`✨ Extracted ${data.questions.length} questions with correct answers! Review & publish.`);
    } catch (e) {
      errBox.style.display = "block";
      errBox.textContent = "❌ " + e.message;
      runImg.disabled = false;
      runImg.textContent = "✨ Extract Questions & Correct Answers";
    }
  };

  body.querySelector("#ais-run-txt").onclick = () => {
    const raw = body.querySelector("#ais-raw-txt").value;
    const qs = parseRawQuizText(raw);
    if (!qs.length) return notify("No valid questions found. Separate each question with a blank line.", "err");
    window.removeEventListener("paste", onPaste);
    close();
    onExtracted(qs, "");
    notify(`✅ Imported ${qs.length} questions from text!`);
  };
}

// =========================================================
// MAIN VIEW RENDERER
// =========================================================

function openEditItemModal(mat) {
  const customSecs = sectionsCache.filter((s) => s.section_type !== "quizzes");
  const { body, close } = openCleanModal({
    title: `✏️ تعديل الملف: ${esc(mat.title)}`,
    subtitle: "يمكنك تعديل العنوان أو الوصف أو نقل الملف لقسم آخر أو استبدال الملف بالكامل — وسيظهر للطلاب شارة «محدّث من الدكتور».",
    maxWidth: 530,
    bodyHtml: `
      <div style="display:grid;gap:12px;">
        <div>
          <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">عنوان الملف *</label>
          <input id="em-title" type="text" value="${esc(mat.title)}" style="width:100%;box-sizing:border-box;padding:10px;border:1.5px solid #cbd5e1;border-radius:8px;color:#0f172a;background:#fff;" />
        </div>
        <div>
          <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">القسم الرئيسي (Main Section)</label>
          <select id="em-sec" style="width:100%;padding:9px 10px;border:1.5px solid #cbd5e1;border-radius:8px;color:#0f172a;background:#fff;font-weight:700;">
            ${customSecs.map((s) => `<option value="${esc(s.id)}" ${s.id === mat.section_id ? "selected" : ""}>${esc(s.title)}</option>`).join("")}
          </select>
        </div>
        <div>
          <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">الوصف / الملاحظات للطلاب</label>
          <textarea id="em-desc" rows="2" style="width:100%;box-sizing:border-box;padding:9px;border:1.5px solid #cbd5e1;border-radius:8px;color:#0f172a;background:#fff;">${esc(mat.description || "")}</textarea>
        </div>
        <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:11px 12px;">
          <div style="font-size:12px;font-weight:800;margin-bottom:6px;">استبدال الملف أو الرابط (اختياري — اتركه فارغاً للإبقاء على الملف الحالي)</div>
          <input id="em-file" type="file" style="width:100%;font-size:12px;margin-bottom:8px;" />
          <input id="em-url" type="url" placeholder="أو الصق رابطاً خارجياً / YouTube جديد..." style="width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;color:#0f172a;background:#fff;font-size:12.5px;" />
          <div id="em-prog-wrap" style="display:none;margin-top:8px;">
            <div id="em-prog-txt" style="font-size:11.5px;font-weight:700;color:#7A0C16;margin-bottom:3px;">جاري رفع النسخة الجديدة...</div>
            <div style="height:6px;background:#e2e8f0;border-radius:999px;overflow:hidden;"><div id="em-prog-bar" style="height:100%;width:0%;background:#7A0C16;"></div></div>
          </div>
        </div>
        <div id="em-err" style="display:none;background:#fee2e2;color:#b91c1c;padding:8px 10px;border-radius:8px;font-size:12.5px;font-weight:700;"></div>
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button id="em-cancel" type="button" style="background:#e2e8f0;color:#0f172a;border:none;padding:9px 15px;border-radius:8px;font-weight:700;cursor:pointer;">إلغاء</button>
          <button id="em-save" type="button" style="background:#7A0C16;color:#fff;border:none;padding:9px 18px;border-radius:8px;font-weight:800;cursor:pointer;">حفظ التعديلات</button>
        </div>
      </div>`
  });

  body.querySelector("#em-cancel").onclick = close;
  const saveBtn = body.querySelector("#em-save");
  const errBox = body.querySelector("#em-err");

  saveBtn.onclick = async () => {
    errBox.style.display = "none";
    const title = body.querySelector("#em-title").value.trim();
    const description = body.querySelector("#em-desc").value.trim();
    const sectionId = body.querySelector("#em-sec").value;
    const newUrl = body.querySelector("#em-url").value.trim();
    const newFile = body.querySelector("#em-file").files[0] || null;
    if (!title) { errBox.style.display = "block"; errBox.textContent = "يرجى إدخال عنوان الملف."; return; }

    saveBtn.disabled = true;
    saveBtn.textContent = "جاري الحفظ...";
    try {
      const payload = { title, description, sectionId };
      if (newFile) {
        body.querySelector("#em-prog-wrap").style.display = "block";
        const dest = storageCfg.gdriveBridgeUrl ? "gdrive" : "d1";
        const up = await uploadFileSmart(selectedCourseId, newFile, dest, (pct, lbl) => {
          body.querySelector("#em-prog-txt").textContent = lbl;
          body.querySelector("#em-prog-bar").style.width = `${pct}%`;
        });
        payload.fileId = up.fileId;
        payload.fileUrl = up.fileUrl;
        payload.fileType = detectFileType(newFile.name);
      } else if (newUrl) {
        payload.fileUrl = newUrl;
        payload.fileType = /youtube\.com|youtu\.be/i.test(newUrl) ? "video" : /\.pdf($|\?)/i.test(newUrl) ? "pdf" : /\.pptx?($|\?)/i.test(newUrl) ? "slides" : "link";
      }

      const res = await fetch(`${API}/api/lms/materials/${encodeURIComponent(mat.id)}/edit`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "تعذر تحديث الملف");
      close();
      await loadCourseContent();
      renderView();
      notify(`✅ تم تحديث "${title}" وسيظهر للطلاب بأنه محدّث!`);
    } catch (e) {
      errBox.style.display = "block";
      errBox.textContent = e.message;
      saveBtn.disabled = false;
      saveBtn.textContent = "حفظ التعديلات";
    }
  };
}

function renderView() {
  const container = document.getElementById("csai-course-content-root");
  if (!container) return;

  if (!coursesCache.length) {
    container.innerHTML = `<div style="background:#fff;color:#475569;border-radius:12px;padding:40px;text-align:center;font-weight:700;">No courses assigned to your account yet.</div>`;
    return;
  }

  const course = coursesCache.find((c) => c.id === selectedCourseId) || coursesCache[0];

  let tabHtml = "";
  if (activeSubTab === "sections") {
    const unlinkedMats = materialsCache.filter((m) => !m.section_id || !sectionsCache.some((s) => s.id === m.section_id));
    tabHtml = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:16px;">
        <div style="font-size:13px;color:#475569;">Manage course sections, hide/show sections for students, reorder, or upload files up to <b>35 MB</b> directly from your device.</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button id="lms-storage-btn" type="button" style="display:none !important;background:#f1f5f9;color:#0f172a;border:1px solid #cbd5e1;padding:9px 14px;border-radius:8px;font-weight:700;cursor:pointer;font-size:13px;">
            ☁️ ${storageCfg.gdriveBridgeUrl ? "Google Drive Connected ✓" : "Cloud Storage (50MB / Drive)"}
          </button>
          <button id="lms-add-section-btn" type="button" style="background:#7f1d1d;color:#fff;border:none;padding:9px 16px;border-radius:8px;font-weight:800;cursor:pointer;font-size:13px;">+ Add Main Section</button>
        </div>
      </div>

      <div style="display:grid;gap:14px;">
        ${sectionsCache.map((sec, idx) => {
          const isQuizSec = sec.section_type === "quizzes";
          const secItems = materialsCache.filter((m) => m.section_id === sec.id);
          const visible = Number(sec.is_visible) !== 0;
          const isCollapsed = collapsedDocSecs.has(String(sec.id));
          const itemsCnt = isQuizSec ? quizzesCache.filter((q) => q.isPublished).length : secItems.length;
          return `
            <div style="background:#ffffff;color:#0f172a;border:1.5px solid ${visible ? "#e2e8f0" : "#fca5a5"};border-radius:12px;overflow:hidden;">
              <div style="padding:13px 18px;background:${visible ? "#f8fafc" : "#fef2f2"};border-bottom:${isCollapsed ? "none" : "1px solid #e2e8f0"};display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
                <div class="doc-sec-toggle-area" data-secid="${esc(sec.id)}" style="display:flex;align-items:center;gap:10px;cursor:pointer;user-select:none;">
                  <button type="button" class="doc-sec-chev ${isCollapsed ? "collapsed" : ""}" data-secid="${esc(sec.id)}" title="طي / فتح القسم" aria-expanded="${!isCollapsed}">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>
                  </button>
                  <span style="font-size:16px;font-weight:800;color:#0f172a;">${isQuizSec ? "📝" : "📂"} ${esc(sec.title)}</span>
                  <span style="font-size:11px;font-weight:800;padding:2px 9px;border-radius:999px;background:rgba(122,12,22,0.1);color:#7A0C16;">${itemsCnt}</span>
                  <span style="font-size:11px;font-weight:800;padding:3px 10px;border-radius:999px;background:${visible ? "#dcfce7" : "#fee2e2"};color:${visible ? "#166534" : "#b91c1c"};">
                    ${visible ? "👁️ Visible to Students" : "🙈 Hidden from Students"}
                  </span>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                  ${idx > 0 ? `<button type="button" class="sec-move-up" data-idx="${idx}" title="Move Up" style="background:#fff;color:#334155;border:1px solid #cbd5e1;padding:5px 8px;border-radius:6px;font-weight:800;cursor:pointer;">↑</button>` : ""}
                  ${idx < sectionsCache.length - 1 ? `<button type="button" class="sec-move-dn" data-idx="${idx}" title="Move Down" style="background:#fff;color:#334155;border:1px solid #cbd5e1;padding:5px 8px;border-radius:6px;font-weight:800;cursor:pointer;">↓</button>` : ""}
                  ${isQuizSec
                    ? `<button type="button" class="sec-goto-quizzes" style="background:#0284c7;color:#fff;border:none;padding:6px 12px;border-radius:7px;font-size:12px;font-weight:700;cursor:pointer;">Manage Quizzes →</button>`
                    : `<button type="button" class="sec-add-item" data-secid="${esc(sec.id)}" style="background:#7f1d1d;color:#fff;border:none;padding:6px 12px;border-radius:7px;font-size:12px;font-weight:700;cursor:pointer;">+ Upload File / Content</button>`}
                  <button type="button" class="sec-toggle-vis" data-secid="${esc(sec.id)}" data-vis="${visible ? "1" : "0"}" style="background:${visible ? "#e2e8f0" : "#16a34a"};color:${visible ? "#0f172a" : "#fff"};border:none;padding:6px 11px;border-radius:7px;font-size:12px;font-weight:700;cursor:pointer;">${visible ? "🙈 Hide" : "👁️ Show"}</button>
                  <button type="button" class="sec-rename" data-secid="${esc(sec.id)}" style="background:#e2e8f0;color:#0f172a;border:none;padding:6px 10px;border-radius:7px;font-size:12px;font-weight:700;cursor:pointer;">✏️ Rename</button>
                  <button type="button" class="sec-delete" data-secid="${esc(sec.id)}" data-title="${esc(sec.title)}" style="background:#fee2e2;color:#b91c1c;border:none;padding:6px 10px;border-radius:7px;font-size:12px;font-weight:700;cursor:pointer;">🗑️ Delete</button>
                </div>
              </div>
              <div style="padding:12px 18px;background:#fff;color:#0f172a;${isCollapsed ? "display:none;" : ""}">
                ${isQuizSec
                  ? `<div style="font-size:13px;color:#475569;">Displays published <b>Online Quizzes (${quizzesCache.filter((q) => q.isPublished).length})</b> to students. Click <b>Hide</b> to conceal Online Quizzes from the course stream.</div>`
                  : secItems.length === 0
                    ? `<div style="font-size:13px;color:#64748b;padding:6px 0;">No files uploaded in this section yet. Click <b>+ Upload File / Content</b> to upload from your device.</div>`
                    : `<div style="display:grid;gap:8px;">${secItems.map((m) => `
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;border:1px solid #e2e8f0;border-radius:9px;background:#f8fafc;">
                          <div>
                            <div style="font-weight:700;color:#0f172a;font-size:13.5px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                              <span>📄 ${esc(m.title)}</span>
                              <span style="font-size:11px;color:#64748b;text-transform:uppercase;">(${esc(m.file_type)})</span>
                              ${Number(m.publish_at) > Date.now()
                                ? `<span style="background:#fef3c7;color:#92400e;border:1px solid #fcd34d;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:800;">🕒 مجدول: ${esc(fmtTime(Number(m.publish_at)))}</span>`
                                : `<span style="background:#dcfce7;color:#166534;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;">✅ منشور</span>`}
                              ${Number(m.updated_at) > Number(m.created_at || 0) + 60000
                                ? `<span style="background:#e0f2fe;color:#0369a1;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;">🔄 محدّث: ${esc(fmtTime(Number(m.updated_at)))}</span>`
                                : (m.created_at ? `<span style="font-size:11px;color:#64748b;">📅 ${esc(fmtTime(Number(m.created_at)))}</span>` : "")}
                            </div>
                            ${m.description ? `<div style="font-size:12px;color:#475569;margin-top:2px;">${esc(m.description)}</div>` : ""}
                          </div>
                          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                            ${Number(m.publish_at) > Date.now() ? `<button type="button" class="mat-pubnow-btn" data-id="${esc(m.id)}" data-title="${esc(m.title)}" style="background:#dcfce7;color:#166534;border:none;padding:5px 10px;border-radius:6px;font-size:12px;font-weight:700;cursor:pointer;">⚡ نشر الآن</button>` : ""}
                            <button type="button" class="mat-edit-btn" data-id="${esc(m.id)}" style="background:#e2e8f0;color:#0f172a;border:none;padding:5px 10px;border-radius:6px;font-size:12px;font-weight:700;cursor:pointer;">✏️ تعديل</button>
                            <button type="button" class="mat-sched-btn" data-id="${esc(m.id)}" data-title="${esc(m.title)}" data-pub="${Number(m.publish_at) || 0}" style="background:#fef3c7;color:#92400e;border:none;padding:5px 10px;border-radius:6px;font-size:12px;font-weight:700;cursor:pointer;">🕒 الموعد</button>
                            <a href="${esc(m.resolved_url || m.file_url)}" target="_blank" rel="noopener" style="background:#e0f2fe;color:#0369a1;padding:5px 10px;border-radius:6px;text-decoration:none;font-size:12px;font-weight:700;">Open ↗</a>
                            <button type="button" class="mat-del-btn" data-id="${esc(m.id)}" data-title="${esc(m.title)}" style="background:#fee2e2;color:#b91c1c;border:none;padding:5px 10px;border-radius:6px;font-size:12px;font-weight:700;cursor:pointer;">Delete</button>
                          </div>
                        </div>`).join("")}</div>`}
              </div>
            </div>`;
        }).join("")}

        ${unlinkedMats.length > 0 ? `
          <div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:14px 18px;color:#0f172a;">
            <div style="font-weight:800;margin-bottom:8px;">📁 Uncategorized Uploads</div>
            ${unlinkedMats.map((m) => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid #f1f5f9;">
                <a href="${esc(m.resolved_url || m.file_url)}" target="_blank" style="color:#0284c7;font-weight:700;text-decoration:none;">${esc(m.title)}</a>
                <button type="button" class="mat-del-btn" data-id="${esc(m.id)}" data-title="${esc(m.title)}" style="background:#fee2e2;color:#b91c1c;border:none;padding:4px 9px;border-radius:6px;font-size:12px;cursor:pointer;">Delete</button>
              </div>`).join("")}
          </div>` : ""}
      </div>`;

  } else if (activeSubTab === "announcements") {
    tabHtml = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:18px;align-items:start;">
        <div style="background:#f8fafc;color:#0f172a;border:1px solid #cbd5e1;border-radius:12px;padding:18px;">
          <h4 style="margin:0 0 6px;color:#0f172a;">📢 Post Note & Notify Course Students</h4>
          <div style="font-size:12px;color:#475569;margin-bottom:14px;">Appears right above Latest Files on the course page and sends an instant notification to all students enrolled in <b>${esc(course.courseCode)}</b>.</div>
          <div style="display:grid;gap:11px;">
            <div>
              <label style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px;">Title *</label>
              <input id="ann-title" type="text" placeholder="e.g. Lecture 5 Hall Change / Quiz Reminder" style="width:100%;box-sizing:border-box;padding:10px;border:1.5px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;" />
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px;">Priority</label>
              <select id="ann-prio" style="width:100%;padding:9px 10px;border:1.5px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-weight:700;">
                <option value="normal">Normal Note</option>
                <option value="important">Important</option>
                <option value="urgent">Urgent Alert</option>
              </select>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px;">Note / Notification Message *</label>
              <textarea id="ann-body" rows="4" placeholder="Write your message or instructions to students..." style="width:100%;box-sizing:border-box;padding:10px;border:1.5px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;"></textarea>
            </div>
            <button id="ann-send-btn" type="button" style="background:#7f1d1d;color:#fff;border:none;padding:11px;border-radius:9px;font-weight:800;font-size:14px;cursor:pointer;">📢 Publish Note & Send Notification</button>
          </div>
        </div>

        <div style="background:#fff;color:#0f172a;border:1px solid #e2e8f0;border-radius:12px;padding:18px;">
          <h4 style="margin:0 0 12px;color:#0f172a;">📋 Published Notes & Sent Notifications (${announcementsCache.length})</h4>
          ${announcementsCache.length === 0 ? `<div style="padding:28px;text-align:center;color:#64748b;font-size:13px;">No notes sent for this course yet.</div>` : `
            <div style="display:grid;gap:10px;">
              ${announcementsCache.map((a) => {
                const pBg = a.priority === "urgent" ? "#fee2e2" : a.priority === "important" ? "#fef3c7" : "#f1f5f9";
                const pCol = a.priority === "urgent" ? "#b91c1c" : a.priority === "important" ? "#b45309" : "#334155";
                const pLbl = a.priority === "urgent" ? "Urgent" : a.priority === "important" ? "Important" : "Note";
                return `
                  <div style="border:1px solid #e2e8f0;border-radius:10px;padding:12px 14px;background:#f8fafc;">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
                      <div>
                        <span style="background:${pBg};color:${pCol};padding:2px 8px;border-radius:999px;font-size:11px;font-weight:800;">${pLbl}</span>
                        <div style="font-weight:800;font-size:14.5px;color:#0f172a;margin-top:5px;">${esc(a.title)}</div>
                        <div style="font-size:13px;color:#334155;margin-top:4px;white-space:pre-line;line-height:1.55;">${esc(a.body)}</div>
                        <div style="font-size:11px;color:#64748b;margin-top:6px;">${fmtTime(a.created_at)}</div>
                      </div>
                      <button type="button" class="ann-del-btn" data-id="${esc(a.id)}" data-title="${esc(a.title)}" style="background:#fee2e2;color:#b91c1c;border:none;padding:5px 10px;border-radius:6px;font-size:12px;font-weight:700;cursor:pointer;flex-shrink:0;">Delete</button>
                    </div>
                  </div>`;
              }).join("")}
            </div>`}
        </div>
      </div>`;
  } else {
    if (!draftQuestions.length) resetDraftQuestions();
    const toggle = (id, label, checked, sub = "") => `
      <label style="display:flex;align-items:flex-start;gap:8px;background:#ffffff;color:#0f172a;padding:9px 11px;border-radius:9px;border:1px solid #cbd5e1;cursor:pointer;font-size:12px;">
        <input id="${id}" type="checkbox" ${checked ? "checked" : ""} style="margin-top:2px;width:15px;height:15px;accent-color:#7f1d1d;">
        <span><b style="color:#0f172a;">${label}</b>${sub ? `<div style="color:#475569;font-size:11px;margin-top:1px;">${sub}</div>` : ""}</span>
      </label>`;

    tabHtml = `
      <div style="background:#f0fdf4;border:1px solid #bbf7d0;color:#166534;padding:10px 14px;border-radius:10px;font-size:12.5px;font-weight:700;margin-bottom:16px;">
        ⚡ Auto-Gradebook Sync Active: Publishing a quiz automatically creates its column in the <b>Gradebook</b>, and every student submission updates their score live.
      </div>

      <div style="background:#f8fafc;color:#0f172a;border:1px solid #cbd5e1;border-radius:14px;padding:18px;margin-bottom:18px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
          <h4 style="margin:0;color:#0f172a;font-size:16px;">📝 Create Online Quiz — ${esc(course.courseName)}</h4>
          <button id="qz-ai-scan-btn" type="button" style="background:linear-gradient(135deg,#7c3aed,#4f46e5);color:#fff;border:none;padding:9px 16px;border-radius:9px;font-weight:800;font-size:13px;cursor:pointer;box-shadow:0 4px 14px rgba(124,58,237,0.3);">
            ✨ AI Scan Quiz from Image / Text
          </button>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin-bottom:12px;">
          <label style="font-size:12px;font-weight:700;color:#334155;">Quiz Title *
            <input id="qz-title" type="text" placeholder="e.g. Quiz 1" style="width:100%;box-sizing:border-box;padding:9px;border:1px solid #cbd5e1;border-radius:8px;margin-top:3px;background:#fff;color:#0f172a;">
          </label>
          <label style="font-size:12px;font-weight:700;color:#334155;">Duration (Minutes)
            <input id="qz-dur" type="number" min="1" value="15" style="width:100%;box-sizing:border-box;padding:9px;border:1px solid #cbd5e1;border-radius:8px;margin-top:3px;background:#fff;color:#0f172a;">
          </label>
          <label style="font-size:12px;font-weight:700;color:#334155;">Random Subset (0 = All)
            <input id="qz-bank" type="number" min="0" value="0" style="width:100%;box-sizing:border-box;padding:9px;border:1px solid #cbd5e1;border-radius:8px;margin-top:3px;background:#fff;color:#0f172a;">
          </label>
          <label style="font-size:12px;font-weight:700;color:#334155;">Access Code (Optional)
            <input id="qz-code" type="text" placeholder="e.g. CSAI2026" style="width:100%;box-sizing:border-box;padding:9px;border:1px solid #cbd5e1;border-radius:8px;margin-top:3px;background:#fff;color:#0f172a;">
          </label>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin-bottom:14px;">
          <label style="font-size:12px;font-weight:700;color:#334155;">Opens At (Optional):<input id="qz-start" type="datetime-local" style="width:100%;box-sizing:border-box;padding:7px;border:1px solid #cbd5e1;border-radius:8px;margin-top:3px;background:#fff;color:#0f172a;"></label>
          <label style="font-size:12px;font-weight:700;color:#334155;">Closes At (Optional):<input id="qz-end" type="datetime-local" style="width:100%;box-sizing:border-box;padding:7px;border:1px solid #cbd5e1;border-radius:8px;margin-top:3px;background:#fff;color:#0f172a;"></label>
          <label style="font-size:12px;font-weight:700;color:#334155;">Max Tab-Switch Violations (0=off):<input id="qz-maxtab" type="number" min="0" value="2" style="width:100%;box-sizing:border-box;padding:7px;border:1px solid #cbd5e1;border-radius:8px;margin-top:3px;background:#fff;color:#0f172a;"></label>
          <label style="font-size:12px;font-weight:700;color:#334155;">Seconds per Question (0=off):<input id="qz-secq" type="number" min="0" value="0" style="width:100%;box-sizing:border-box;padding:7px;border:1px solid #cbd5e1;border-radius:8px;margin-top:3px;background:#fff;color:#0f172a;"></label>
        </div>

        <div style="font-size:12.5px;font-weight:800;color:#7f1d1d;margin-bottom:8px;">🛡️ Online Anti-Cheating & Proctoring Controls:</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(235px,1fr));gap:8px;margin-bottom:14px;">
          ${toggle("qz-shuf-q", "🔀 Shuffle Questions", true, "Randomized order per student")}
          ${toggle("qz-shuf-o", "🔀 Shuffle Answer Options", true, "Prevents sharing option letters")}
          ${toggle("qz-oneq", "1️⃣ One Question per Screen", true, "Blocks capturing full exam at once")}
          ${toggle("qz-noback", "⛔ Prevent Backtracking", true, "Locks previous questions on next")}
          ${toggle("qz-fs", "🖥️ Force Fullscreen Mode", true, "Exiting fullscreen counts as violation")}
          ${toggle("qz-nocopy", "🚫 Anti-Copy + ID Watermark", true, "Blocks copy & overlays Student ID")}
          ${toggle("qz-devlock", "📱 Single-Device Attempt Lock", true, "Blocks opening on 2 devices")}
          ${toggle("qz-showscore", "📊 Show Score Immediately", false, "Keep off until exam window closes")}
          ${toggle("qz-reqatt", "✅ Require Today's Attendance", false, "Only checked-in students can enter")}
          ${toggle("qz-reqgeo", "📍 On-Campus GPS Only", false, "Off by default for home/online quizzes")}
        </div>

        <div id="qz-questions-box" style="display:grid;gap:10px;margin-bottom:14px;"></div>

        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button id="qz-add-mcq" type="button" style="background:#0284c7;color:#fff;border:none;padding:8px 14px;border-radius:8px;font-weight:700;cursor:pointer;">+ Multiple Choice (MCQ)</button>
            <button id="qz-add-tf" type="button" style="background:#7c3aed;color:#fff;border:none;padding:8px 14px;border-radius:8px;font-weight:700;cursor:pointer;">+ True / False</button>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button id="qz-save-draft" type="button" style="background:#475569;color:#fff;border:none;padding:9px 15px;border-radius:8px;font-weight:700;cursor:pointer;">Save Draft</button>
            <button id="qz-save-pub" type="button" style="background:#16a34a;color:#fff;border:none;padding:9px 18px;border-radius:8px;font-weight:800;cursor:pointer;">🚀 Publish Quiz & Add Gradebook Column</button>
          </div>
        </div>
      </div>

      <div style="background:#ffffff;color:#0f172a;border:1px solid #e2e8f0;border-radius:12px;padding:18px;">
        <h4 style="margin:0 0 12px;color:#0f172a;">📋 Published Quizzes & Proctoring Reports (${quizzesCache.length})</h4>
        ${quizzesCache.length === 0 ? `<div style="text-align:center;padding:24px;color:#64748b;">No quizzes created for this course yet.</div>` :
          `<div style="display:grid;gap:12px;">${quizzesCache.map((q) => `
            <div style="border:1px solid #cbd5e1;border-radius:10px;padding:14px;background:#f8fafc;color:#0f172a;">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
                <div>
                  <div style="font-size:15px;font-weight:800;color:#0f172a;">${esc(q.title)} ${q.isPublished ? '<span style="background:#dcfce7;color:#166534;padding:2px 8px;border-radius:999px;font-size:11px;">Published</span>' : '<span style="background:#e2e8f0;color:#475569;padding:2px 8px;border-radius:999px;font-size:11px;">Draft</span>'}</div>
                  <div style="font-size:12px;color:#475569;margin-top:3px;">Questions: <b>${q.questions.length}</b> • Max: <b>${q.totalMarks}</b> • Time: <b>${q.durationMinutes} min</b> • Submissions: <b style="color:#2563eb;">${q.submissions.length}</b></div>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="qz-toggle-pub" data-id="${esc(q.id)}" data-pub="${q.isPublished ? "1" : "0"}" style="background:#0f172a;color:#fff;border:none;padding:6px 10px;border-radius:7px;font-size:12px;font-weight:700;cursor:pointer;">${q.isPublished ? "Unpublish" : "Publish"}</button>
                  <button type="button" class="qz-toggle-res" data-id="${esc(q.id)}" data-rel="${q.settings?.resultsReleased ? "1" : "0"}" style="background:#0284c7;color:#fff;border:none;padding:6px 10px;border-radius:7px;font-size:12px;font-weight:700;cursor:pointer;">${q.settings?.resultsReleased ? "Hide Scores" : "Release Scores"}</button>
                  <button type="button" class="qz-export" data-id="${esc(q.id)}" style="background:#15803d;color:#fff;border:none;padding:6px 10px;border-radius:7px;font-size:12px;font-weight:700;cursor:pointer;">📥 Export CSV</button>
                  <button type="button" class="qz-del" data-id="${esc(q.id)}" data-title="${esc(q.title)}" style="background:#fee2e2;color:#b91c1c;border:none;padding:6px 10px;border-radius:7px;font-size:12px;font-weight:700;cursor:pointer;">Delete</button>
                </div>
              </div>
              ${q.submissions.length ? `
                <div style="margin-top:10px;overflow-x:auto;">
                  <table style="width:100%;border-collapse:collapse;font-size:12px;background:#fff;color:#0f172a;">
                    <thead><tr style="background:#e2e8f0;text-align:left;color:#0f172a;"><th style="padding:7px;">Student ID</th><th style="padding:7px;">Name</th><th style="padding:7px;">Grade (Synced)</th><th style="padding:7px;">Time</th><th style="padding:7px;">Violations</th><th style="padding:7px;">Status</th></tr></thead>
                    <tbody>
                      ${q.submissions.map((s) => `
                        <tr style="border-bottom:1px solid #f1f5f9;">
                          <td style="padding:7px;font-family:monospace;font-weight:700;">${esc(s.studentId)}</td>
                          <td style="padding:7px;">${esc(s.studentName)}</td>
                          <td style="padding:7px;font-weight:800;color:#2563eb;">${s.score} / ${s.totalMarks}</td>
                          <td style="padding:7px;">${fmtDur(s.durationSeconds)}</td>
                          <td style="padding:7px;font-weight:700;color:${s.tabSwitches > 0 ? "#dc2626" : "#16a34a"};">${s.tabSwitches > 0 ? `⚠️ ${s.tabSwitches}` : "Clean"}</td>
                          <td style="padding:7px;">${s.autoSubmitted ? `<span style="color:#dc2626;font-weight:700;">Auto-closed (${esc(s.autoReason)})</span>` : "Submitted"}</td>
                        </tr>`).join("")}
                    </tbody>
                  </table>
                </div>` : ""}
            </div>`).join("")}</div>`}
      </div>`;
  }

  container.innerHTML = `
    <div style="background:#ffffff;color:#0f172a;border:1px solid #e2e8f0;border-radius:14px;padding:18px 20px;box-shadow:0 2px 10px rgba(15,23,42,0.05);">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:14px;">
        <div>
          <h3 style="margin:0;font-size:19px;color:#0f172a;">📚 Course Content & Online Quizzes Portal</h3>
          <div style="font-size:12.5px;color:#475569;">Manage sections, upload files from your device, scan quizzes from images with AI, and sync grades to the Gradebook.</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <label style="font-size:12.5px;font-weight:700;color:#334155;">Course:</label>
          <select id="lms-course-select" style="padding:8px 12px;border:1.5px solid #cbd5e1;border-radius:8px;font-weight:700;min-width:240px;background:#fff;color:#0f172a;">
            ${coursesCache.map((c) => `<option value="${esc(c.id)}" ${c.id === selectedCourseId ? "selected" : ""}>${esc(c.courseCode)} — ${esc(c.courseName)}</option>`).join("")}
          </select>
        </div>
      </div>

      <div style="display:flex;gap:8px;border-bottom:1px solid #e2e8f0;padding-bottom:12px;margin-bottom:16px;flex-wrap:wrap;">
        <button type="button" class="lms-subtab" data-tab="sections" style="padding:8px 16px;border-radius:8px;border:none;font-weight:800;cursor:pointer;background:${activeSubTab === "sections" ? "#7f1d1d" : "#f1f5f9"};color:${activeSubTab === "sections" ? "#fff" : "#0f172a"};">📂 Sections & Uploaded Files</button>
        <button type="button" class="lms-subtab" data-tab="quizzes" style="padding:8px 16px;border-radius:8px;border:none;font-weight:800;cursor:pointer;background:${activeSubTab === "quizzes" ? "#7f1d1d" : "#f1f5f9"};color:${activeSubTab === "quizzes" ? "#fff" : "#0f172a"};">📝 Online Quizzes & AI Scanner (${quizzesCache.length})</button>
        <button type="button" class="lms-subtab" data-tab="announcements" style="padding:8px 16px;border-radius:8px;border:none;font-weight:800;cursor:pointer;background:${activeSubTab === "announcements" ? "#7f1d1d" : "#f1f5f9"};color:${activeSubTab === "announcements" ? "#fff" : "#0f172a"};">📢 Doctor Notes & Notifications (${announcementsCache.length})</button>
      </div>

      ${tabHtml}
    </div>`;

  document.getElementById("lms-course-select").onchange = async (e) => {
    selectedCourseId = e.target.value;
    await loadCourseContent();
    renderView();
  };
  container.querySelectorAll(".lms-subtab").forEach((b) => {
    b.onclick = () => { activeSubTab = b.dataset.tab; renderView(); };
  });

  if (activeSubTab === "sections") {
    document.getElementById("lms-add-section-btn").onclick = openAddSectionModal;
    document.getElementById("lms-storage-btn").onclick = openStorageSettingsModal;

    container.querySelectorAll(".sec-add-item").forEach((b) => b.onclick = () => {
      const sec = sectionsCache.find((s) => s.id === b.dataset.secid);
      if (sec) openAddItemModal(sec);
    });
    container.querySelectorAll(".sec-goto-quizzes").forEach((b) => b.onclick = () => { activeSubTab = "quizzes"; renderView(); });

    // Hide / Show — FIXED with POST endpoint + instant feedback
    container.querySelectorAll(".doc-sec-toggle-area").forEach((area) => {
      area.onclick = () => {
        const sid = String(area.dataset.secid || "");
        if (!sid) return;
        if (collapsedDocSecs.has(sid)) collapsedDocSecs.delete(sid);
        else collapsedDocSecs.add(sid);
        renderView();
      };
    });

    container.querySelectorAll(".sec-toggle-vis").forEach((b) => b.onclick = async () => {
      const nextVis = b.dataset.vis !== "1";
      b.disabled = true;
      b.textContent = "⏳...";
      try {
        const res = await fetch(`${API}/api/lms/sections/${encodeURIComponent(b.dataset.secid)}/update`, {
          method: "POST", headers: authHeaders(), body: JSON.stringify({ isVisible: nextVis })
        });
        if (!res.ok) throw new Error("Server rejected update");
        await loadCourseContent();
        renderView();
        notify(nextVis ? "👁️ Section is now visible to students." : "🙈 Section hidden from students.");
      } catch (e) {
        notify("❌ " + e.message, "err");
        renderView();
      }
    });

    const reorderSwap = async (i, j) => {
      const copy = [...sectionsCache];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      await fetch(`${API}/api/lms/sections/reorder`, {
        method: "POST", headers: authHeaders(), body: JSON.stringify({ orderedIds: copy.map((s) => s.id) })
      });
      await loadCourseContent();
      renderView();
    };
    container.querySelectorAll(".sec-move-up").forEach((b) => b.onclick = () => reorderSwap(Number(b.dataset.idx), Number(b.dataset.idx) - 1));
    container.querySelectorAll(".sec-move-dn").forEach((b) => b.onclick = () => reorderSwap(Number(b.dataset.idx), Number(b.dataset.idx) + 1));

    container.querySelectorAll(".sec-rename").forEach((b) => b.onclick = () => {
      const sec = sectionsCache.find((s) => s.id === b.dataset.secid);
      if (sec) openRenameSectionModal(sec);
    });

    container.querySelectorAll(".sec-delete").forEach((b) => b.onclick = async () => {
      const ok = await uiConfirm({
        title: "🗑️ Delete Section",
        message: `Are you sure you want to permanently delete "${b.dataset.title}" and all files inside it?`,
        confirmText: "Delete Section",
        danger: true
      });
      if (!ok) return;
      await fetch(`${API}/api/lms/sections/${encodeURIComponent(b.dataset.secid)}`, { method: "DELETE", headers: authHeaders() });
      await loadCourseContent(); renderView();
      notify(`🗑️ Section "${b.dataset.title}" deleted.`);
    });

    container.querySelectorAll(".mat-pubnow-btn").forEach((b) => b.onclick = async () => {
      const res = await fetch(`${API}/api/lms/materials/${encodeURIComponent(b.dataset.id)}/schedule`, {
        method: "POST", headers: authHeaders(), body: JSON.stringify({ publishAt: 0 })
      });
      if (!res.ok) return notify("❌ فشل النشر الفوري", "err");
      await loadCourseContent(); renderView();
      notify(`⚡ تم نشر "${b.dataset.title}" للطلاب الآن!`);
    });

    container.querySelectorAll(".mat-edit-btn").forEach((b) => b.onclick = () => {
      const m = materialsCache.find((x) => x.id === b.dataset.id);
      if (m) openEditItemModal(m);
    });

    container.querySelectorAll(".mat-sched-btn").forEach((b) => b.onclick = () => {
      const curMs = Number(b.dataset.pub) || 0;
      const defDate = new Date(curMs > Date.now() ? curMs : Date.now() + 24 * 60 * 60 * 1000);
      const pad = (n) => String(n).padStart(2, "0");
      const defVal = defDate.getFullYear() + "-" + pad(defDate.getMonth() + 1) + "-" + pad(defDate.getDate()) + "T" + pad(defDate.getHours()) + ":" + pad(defDate.getMinutes());
      const { body: mb, close: mClose } = openCleanModal({
        title: `🕒 تحديد موعد نشر: ${esc(b.dataset.title)}`,
        subtitle: "اختر اليوم والساعة التي ستظهر فيها المحاضرة تلقائياً للطلاب، أو انشرها فوراً.",
        maxWidth: 440,
        bodyHtml: `
          <div style="display:grid;gap:12px;">
            <input id="rs-dt" type="datetime-local" value="${defVal}" style="width:100%;box-sizing:border-box;padding:10px;border:1.5px solid #cbd5e1;border-radius:8px;color:#0f172a;background:#fff;font-family:inherit;" />
            <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;">
              <button id="rs-now" type="button" style="background:#dcfce7;color:#166534;border:none;padding:9px 13px;border-radius:8px;font-weight:700;cursor:pointer;">⚡ نشر فوراً</button>
              <button id="rs-save" type="button" style="background:#7f1d1d;color:#fff;border:none;padding:9px 16px;border-radius:8px;font-weight:800;cursor:pointer;">💾 حفظ الموعد</button>
            </div>
          </div>`
      });
      mb.querySelector("#rs-now").onclick = async () => {
        await fetch(`${API}/api/lms/materials/${encodeURIComponent(b.dataset.id)}/schedule`, {
          method: "POST", headers: authHeaders(), body: JSON.stringify({ publishAt: 0 })
        });
        mClose(); await loadCourseContent(); renderView();
        notify(`⚡ تم نشر "${b.dataset.title}" فوراً!`);
      };
      mb.querySelector("#rs-save").onclick = async () => {
        const ts = new Date(mb.querySelector("#rs-dt").value).getTime();
        if (!ts || isNaN(ts)) return notify("يرجى اختيار تاريخ وساعة صحيحة", "err");
        await fetch(`${API}/api/lms/materials/${encodeURIComponent(b.dataset.id)}/schedule`, {
          method: "POST", headers: authHeaders(), body: JSON.stringify({ publishAt: ts })
        });
        mClose(); await loadCourseContent(); renderView();
        notify(`🕒 تم تحديث موعد نشر "${b.dataset.title}"!`);
      };
    });

    container.querySelectorAll(".mat-del-btn").forEach((b) => b.onclick = async () => {
      const ok = await uiConfirm({
        title: "🗑️ Delete File",
        message: `Remove "${b.dataset.title}" permanently from this course?`,
        confirmText: "Delete File",
        danger: true
      });
      if (!ok) return;
      await fetch(`${API}/api/lms/materials/${encodeURIComponent(b.dataset.id)}`, { method: "DELETE", headers: authHeaders() });
      await loadCourseContent(); renderView();
      notify("🗑️ File deleted.");
    });

  } else if (activeSubTab === "announcements") {
    const sendBtn = document.getElementById("ann-send-btn");
    if (sendBtn) {
      sendBtn.onclick = async () => {
        const title = document.getElementById("ann-title").value.trim();
        const bodyTxt = document.getElementById("ann-body").value.trim();
        const priority = document.getElementById("ann-prio").value;
        if (!title || !bodyTxt) return notify("Please enter both a title and a message.", "err");
        sendBtn.disabled = true;
        sendBtn.textContent = "⏳ Sending to course students...";
        try {
          const res = await fetch(`${API}/api/lms/announcements`, {
            method: "POST",
            headers: authHeaders(),
            body: JSON.stringify({ courseId: selectedCourseId, doctorName: course.doctorName, title, body: bodyTxt, priority })
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Failed to post note");
          await loadCourseContent();
          renderView();
          notify("📢 Note published & notification sent to all students in " + course.courseCode);
        } catch (e) {
          notify("❌ " + e.message, "err");
          sendBtn.disabled = false;
          sendBtn.textContent = "📢 Publish Note & Send Notification";
        }
      };
    }
    container.querySelectorAll(".ann-del-btn").forEach((b) => {
      b.onclick = async () => {
        const ok = await uiConfirm({
          title: "🗑️ Delete Note",
          message: `Remove "${b.dataset.title}" from the course page?`,
          confirmText: "Delete",
          danger: true
        });
        if (!ok) return;
        await fetch(`${API}/api/lms/announcements/${encodeURIComponent(b.dataset.id)}`, { method: "DELETE", headers: authHeaders() });
        await loadCourseContent();
        renderView();
        notify("🗑️ Note deleted.");
      };
    });
  } else {
    const renderDraft = () => {
      const box = document.getElementById("qz-questions-box");
      if (!box) return;
      box.innerHTML = draftQuestions.map((q, idx) => `
        <div style="background:#ffffff;color:#0f172a;border:1.5px solid #cbd5e1;border-radius:11px;padding:14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:9px;">
            <b style="color:#0f172a;font-size:13.5px;">Question #${idx + 1} <span style="font-weight:600;color:#64748b;">(${q.type === "tf" ? "True / False" : "Multiple Choice"})</span></b>
            <div style="display:flex;gap:8px;align-items:center;">
              <label style="font-size:12px;font-weight:700;color:#334155;">Marks: <input type="number" min="0.5" step="0.5" value="${q.marks}" data-qidx="${idx}" class="dq-marks" style="width:62px;padding:4px 6px;border:1px solid #cbd5e1;border-radius:6px;background:#fff;color:#0f172a;font-weight:700;"></label>
              ${draftQuestions.length > 1 ? `<button type="button" data-qidx="${idx}" class="dq-remove" style="background:#fee2e2;color:#b91c1c;border:none;padding:4px 9px;border-radius:6px;cursor:pointer;font-weight:800;">✕</button>` : ""}
            </div>
          </div>
          <input type="text" value="${esc(q.text)}" data-qidx="${idx}" class="dq-text" placeholder="Type question text here..." style="width:100%;box-sizing:border-box;padding:9px 11px;border:1.5px solid #cbd5e1;border-radius:8px;margin-bottom:9px;font-weight:600;color:#0f172a;background:#fff;">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;">
            ${q.options.map((opt, oIdx) => `
              <div style="display:flex;align-items:center;gap:6px;background:${q.correctIndex === oIdx ? "#dcfce7" : "#f8fafc"};padding:7px 9px;border-radius:8px;border:1.5px solid ${q.correctIndex === oIdx ? "#16a34a" : "#cbd5e1"};">
                <input type="radio" name="dq_corr_${idx}" value="${oIdx}" ${q.correctIndex === oIdx ? "checked" : ""} data-qidx="${idx}" data-oidx="${oIdx}" class="dq-corr" title="Correct Answer">
                <input type="text" value="${esc(opt)}" ${q.type === "tf" ? "readonly" : ""} data-qidx="${idx}" data-oidx="${oIdx}" class="dq-opt" placeholder="Option ${oIdx + 1}" style="flex:1;border:none;background:transparent;outline:none;font-size:13px;color:#0f172a;font-weight:600;">
              </div>`).join("")}
          </div>
        </div>`).join("");
      box.querySelectorAll(".dq-text").forEach((el) => el.oninput = (e) => { draftQuestions[Number(e.target.dataset.qidx)].text = e.target.value; });
      box.querySelectorAll(".dq-marks").forEach((el) => el.oninput = (e) => { draftQuestions[Number(e.target.dataset.qidx)].marks = Number(e.target.value) || 1; });
      box.querySelectorAll(".dq-opt").forEach((el) => el.oninput = (e) => { draftQuestions[Number(e.target.dataset.qidx)].options[Number(e.target.dataset.oidx)] = e.target.value; });
      box.querySelectorAll(".dq-corr").forEach((el) => el.onchange = (e) => { draftQuestions[Number(e.target.dataset.qidx)].correctIndex = Number(e.target.dataset.oidx); renderDraft(); });
      box.querySelectorAll(".dq-remove").forEach((el) => el.onclick = (e) => { draftQuestions.splice(Number(e.target.dataset.qidx), 1); renderDraft(); });
    };
    renderDraft();

    document.getElementById("qz-ai-scan-btn").onclick = () => {
      openAiQuizScannerModal((extractedQs, suggestedTitle) => {
        const hasOnlyEmpty = draftQuestions.length === 1 && !draftQuestions[0].text.trim();
        draftQuestions = hasOnlyEmpty ? extractedQs : [...draftQuestions, ...extractedQs];
        const tInp = document.getElementById("qz-title");
        if (tInp && !tInp.value.trim() && suggestedTitle) tInp.value = suggestedTitle;
        renderDraft();
      });
    };

    document.getElementById("qz-add-mcq").onclick = () => { draftQuestions.push({ id: `q_${Date.now()}`, type: "mcq", text: "", options: ["", "", "", ""], correctIndex: 0, marks: 1 }); renderDraft(); };
    document.getElementById("qz-add-tf").onclick = () => { draftQuestions.push({ id: `q_${Date.now()}`, type: "tf", text: "", options: ["True", "False"], correctIndex: 0, marks: 1 }); renderDraft(); };

    const saveQuiz = async (isPublished) => {
      const title = document.getElementById("qz-title").value.trim();
      if (!title) return notify("Please enter a quiz title first.", "err");
      const cleanQs = draftQuestions.filter((q) => q.text.trim());
      if (!cleanQs.length) return notify("Enter or scan at least one question.", "err");
      const startVal = document.getElementById("qz-start").value;
      const endVal = document.getElementById("qz-end").value;

      const res = await fetch(`${API}/api/lms/quizzes`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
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
        })
      });
      const data = await res.json();
      if (!res.ok) return notify(data.error || "Failed to save quiz", "err");
      syncLocalGradebookCache(selectedCourseId, title, data.totalMarks, data.gradeColId);
      resetDraftQuestions();
      await loadCourseContent();
      renderView();
      notify(`✅ Quiz "${title}" published & synced to Gradebook!`);
    };

    document.getElementById("qz-save-draft").onclick = () => saveQuiz(false);
    document.getElementById("qz-save-pub").onclick = () => saveQuiz(true);

    container.querySelectorAll(".qz-toggle-pub").forEach((b) => b.onclick = async () => {
      await fetch(`${API}/api/lms/quizzes/${encodeURIComponent(b.dataset.id)}/publish`, { method: "POST", headers: authHeaders(), body: JSON.stringify({ isPublished: b.dataset.pub !== "1" }) });
      await loadCourseContent(); renderView();
      notify(b.dataset.pub !== "1" ? "🚀 Quiz published to students." : "Quiz moved to Draft.");
    });
    container.querySelectorAll(".qz-toggle-res").forEach((b) => b.onclick = async () => {
      await fetch(`${API}/api/lms/quizzes/${encodeURIComponent(b.dataset.id)}/publish`, { method: "POST", headers: authHeaders(), body: JSON.stringify({ resultsReleased: b.dataset.rel !== "1" }) });
      await loadCourseContent(); renderView();
      notify(b.dataset.rel !== "1" ? "📊 Scores released to students." : "Scores hidden from students.");
    });
    container.querySelectorAll(".qz-export").forEach((b) => b.onclick = () => {
      const q = quizzesCache.find((x) => x.id === b.dataset.id);
      if (q) exportQuizCsv(q);
    });
    container.querySelectorAll(".qz-del").forEach((b) => b.onclick = async () => {
      const ok = await uiConfirm({
        title: "🗑️ Delete Quiz",
        message: `Delete "${b.dataset.title}" and all student submissions permanently?`,
        confirmText: "Delete Quiz",
        danger: true
      });
      if (!ok) return;
      await fetch(`${API}/api/lms/quizzes/${encodeURIComponent(b.dataset.id)}`, { method: "DELETE", headers: authHeaders() });
      await loadCourseContent(); renderView();
      notify("🗑️ Quiz deleted.");
    });
  }
}

async function activateCourseContentView() {
  document.querySelectorAll(".nav-item").forEach((a) => a.classList.remove("active"));
  const myNav = document.querySelector('.nav-item[data-view="course-content"]');
  if (myNav) myNav.classList.add("active");

  document.querySelectorAll(".content-view").forEach((sec) => sec.classList.remove("active"));
  const mySec = document.getElementById("view-course-content");
  if (mySec) mySec.classList.add("active");

  const titleEl = document.getElementById("current-view-title");
  if (titleEl) titleEl.textContent = "Course Content & Quizzes";

  const root = document.getElementById("csai-course-content-root");
  if (root) root.innerHTML = `<div style="padding:40px;text-align:center;font-weight:700;color:#64748b;">⏳ Loading your courses & sections...</div>`;
  try {
    await loadCourses();
    await loadCourseContent();
    renderView();
  } catch (e) {
    if (root) root.innerHTML = `<div style="padding:40px;text-align:center;color:#dc2626;font-weight:700;">❌ ${esc(e.message)}</div>`;
  }
}

function mountNativeTab() {
  if (Boolean(document.getElementById("admin-app-view"))) return;
  const oldFab = document.getElementById("csai-doctor-lms-fab");
  if (oldFab) oldFab.remove();

  const navLink = document.querySelector('.nav-item[data-view="course-content"]');
  if (navLink && !navLink.dataset.lmsBound) {
    navLink.dataset.lmsBound = "1";
    navLink.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      activateCourseContentView();
    }, true);
  }

  document.querySelectorAll('.nav-item:not([data-view="course-content"])').forEach((other) => {
    if (other.dataset.lmsOtherBound) return;
    other.dataset.lmsOtherBound = "1";
    other.addEventListener("click", () => {
      const mySec = document.getElementById("view-course-content");
      if (mySec) mySec.classList.remove("active");
      const myNav = document.querySelector('.nav-item[data-view="course-content"]');
      if (myNav) myNav.classList.remove("active");
    });
  });
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountNativeTab);
else mountNativeTab();
