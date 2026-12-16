import { CONFIG } from "./config.js";
import { getStoredToken } from "./cf-auth.js";

const API = CONFIG.apiBaseUrl;
let coursesCache = [];
let selectedCourseId = "";
let activeSubTab = "sections"; // 'sections' | 'quizzes'
let sectionsCache = [];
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

function fmtTime(ms) {
  if (!ms) return "—";
  try { return new Date(ms).toLocaleString("en-US", { dateStyle: "short", timeStyle: "short" }); }
  catch { return ""; }
}

function fmtDur(sec) {
  if (!sec) return "—";
  return `${Math.floor(sec / 60)}m ${sec % 60}s`;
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

function arrayBufferToBase64(bytes) {
  let binary = "";
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

async function uploadFileToD1(courseId, file, onProgress) {
  if (file.size > 15 * 1024 * 1024) throw new Error("Max file size is 15 MB.");
  const initRes = await fetch(`${API}/api/lms/files/init`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      courseId,
      fileName: file.name,
      mimeType: file.type || "application/octet-stream",
      sizeBytes: file.size
    })
  });
  const initData = await initRes.json();
  if (!initRes.ok) throw new Error(initData.error || "Failed to start upload");
  const fileId = initData.fileId;

  const buf = new Uint8Array(await file.arrayBuffer());
  const chunkSize = 180 * 1024; // 180 KB binary (~240 KB base64)
  const totalChunks = Math.max(1, Math.ceil(buf.length / chunkSize));

  for (let i = 0; i < totalChunks; i++) {
    const slice = buf.subarray(i * chunkSize, (i + 1) * chunkSize);
    const dataB64 = arrayBufferToBase64(slice);
    const cRes = await fetch(`${API}/api/lms/files/${encodeURIComponent(fileId)}/chunk`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ chunkIndex: i, dataB64 })
    });
    if (!cRes.ok) throw new Error("Upload interrupted on chunk " + (i + 1));
    if (onProgress) onProgress(Math.round(((i + 1) / totalChunks) * 100));
  }
  return fileId;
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
  const res = await fetch(`${API}/api/lms/doctor/courses`, { headers: authHeaders() });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Unable to load courses");
  coursesCache = data.courses || [];
  if (!selectedCourseId || !coursesCache.some((c) => c.id === selectedCourseId)) {
    selectedCourseId = coursesCache[0] ? coursesCache[0].id : "";
  }
}

async function loadCourseContent() {
  if (!selectedCourseId) return;
  const [sRes, mRes, qRes] = await Promise.all([
    fetch(`${API}/api/lms/sections/${encodeURIComponent(selectedCourseId)}`, { headers: authHeaders() }),
    fetch(`${API}/api/lms/materials/${encodeURIComponent(selectedCourseId)}`, { headers: authHeaders() }),
    fetch(`${API}/api/lms/quizzes/manage/${encodeURIComponent(selectedCourseId)}`, { headers: authHeaders() }),
  ]);
  sectionsCache = (await sRes.json()).sections || [];
  materialsCache = (await mRes.json()).materials || [];
  quizzesCache = (await qRes.json()).quizzes || [];
}

function openAddItemModal(section) {
  let modal = document.getElementById("csai-add-item-modal");
  if (modal) modal.remove();

  modal = document.createElement("div");
  modal.id = "csai-add-item-modal";
  modal.style.cssText = "position:fixed;inset:0;z-index:99996;background:rgba(15,23,42,0.72);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:14px;";
  modal.innerHTML = `
    <div style="width:100%;max-width:500px;background:#fff;border-radius:14px;padding:22px;box-shadow:0 24px 60px rgba(0,0,0,0.35);">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <h3 style="margin:0;font-size:17px;color:#0f172a;">➕ Add Content to "${esc(section.title)}"</h3>
        <button id="aim-close" type="button" style="background:#f1f5f9;border:none;width:30px;height:30px;border-radius:50%;cursor:pointer;font-weight:800;">✕</button>
      </div>

      <div style="display:flex;gap:8px;margin-bottom:14px;">
        <button id="aim-mode-file" type="button" style="flex:1;padding:9px;border-radius:8px;border:2px solid #7f1d1d;background:#7f1d1d;color:#fff;font-weight:700;cursor:pointer;">📁 Upload from Device</button>
        <button id="aim-mode-link" type="button" style="flex:1;padding:9px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;color:#334155;font-weight:700;cursor:pointer;">🔗 External Link / Video</button>
      </div>

      <div style="display:grid;gap:11px;">
        <div>
          <label style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px;">Title *</label>
          <input id="aim-title" type="text" placeholder="e.g. Lecture 1 — Introduction to AI" style="width:100%;box-sizing:border-box;padding:10px;border:1px solid #cbd5e1;border-radius:8px;" />
        </div>

        <div id="aim-file-wrap">
          <label style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px;">Choose File from Computer / Phone (PDF, PPTX, DOCX, ZIP, Image — max 15 MB) *</label>
          <input id="aim-file-input" type="file" style="width:100%;box-sizing:border-box;padding:10px;border:2px dashed #94a3b8;border-radius:10px;background:#f8fafc;cursor:pointer;" />
          <div id="aim-progress-wrap" style="display:none;margin-top:8px;">
            <div style="font-size:12px;font-weight:700;color:#0284c7;margin-bottom:4px;" id="aim-progress-txt">Uploading 0%...</div>
            <div style="height:8px;background:#e2e8f0;border-radius:999px;overflow:hidden;"><div id="aim-progress-bar" style="height:100%;width:0%;background:#0284c7;transition:width .15s;"></div></div>
          </div>
        </div>

        <div id="aim-link-wrap" style="display:none;">
          <label style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px;">External URL (Google Drive, YouTube, GitHub, etc.) *</label>
          <input id="aim-url-input" type="url" placeholder="https://..." style="width:100%;box-sizing:border-box;padding:10px;border:1px solid #cbd5e1;border-radius:8px;" />
        </div>

        <div>
          <label style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px;">Notes / Due Date (optional)</label>
          <textarea id="aim-desc" rows="2" placeholder="Optional instructions for students..." style="width:100%;box-sizing:border-box;padding:9px;border:1px solid #cbd5e1;border-radius:8px;"></textarea>
        </div>

        <div id="aim-err" style="display:none;background:#fee2e2;color:#b91c1c;padding:8px 10px;border-radius:8px;font-size:12.5px;font-weight:700;"></div>

        <button id="aim-submit" type="button" style="background:#7f1d1d;color:#fff;border:none;padding:11px;border-radius:9px;font-weight:800;font-size:14px;cursor:pointer;">📤 Publish to Students</button>
      </div>
    </div>`;
  document.body.appendChild(modal);

  let mode = "file";
  const btnFile = document.getElementById("aim-mode-file");
  const btnLink = document.getElementById("aim-mode-link");
  const fileWrap = document.getElementById("aim-file-wrap");
  const linkWrap = document.getElementById("aim-link-wrap");
  const fileInp = document.getElementById("aim-file-input");
  const titleInp = document.getElementById("aim-title");
  const errBox = document.getElementById("aim-err");
  const submitBtn = document.getElementById("aim-submit");

  document.getElementById("aim-close").onclick = () => modal.remove();
  fileInp.onchange = () => {
    if (fileInp.files[0] && !titleInp.value.trim()) {
      titleInp.value = fileInp.files[0].name.replace(/\.[^.]+$/, "");
    }
  };
  btnFile.onclick = () => {
    mode = "file";
    fileWrap.style.display = "block"; linkWrap.style.display = "none";
    btnFile.style.background = "#7f1d1d"; btnFile.style.color = "#fff";
    btnLink.style.background = "#f8fafc"; btnLink.style.color = "#334155";
  };
  btnLink.onclick = () => {
    mode = "link";
    fileWrap.style.display = "none"; linkWrap.style.display = "block";
    btnLink.style.background = "#7f1d1d"; btnLink.style.color = "#fff";
    btnFile.style.background = "#f8fafc"; btnFile.style.color = "#334155";
  };

  submitBtn.onclick = async () => {
    const title = titleInp.value.trim();
    const description = document.getElementById("aim-desc").value.trim();
    errBox.style.display = "none";
    if (!title) { errBox.style.display = "block"; errBox.textContent = "Please enter a title."; return; }

    submitBtn.disabled = true;
    try {
      let fileId = "", fileUrl = "", fileType = "link";
      if (mode === "file") {
        const file = fileInp.files[0];
        if (!file) throw new Error("Please select a file from your device.");
        document.getElementById("aim-progress-wrap").style.display = "block";
        submitBtn.textContent = "⏳ Uploading file...";
        fileId = await uploadFileToD1(selectedCourseId, file, (pct) => {
          document.getElementById("aim-progress-txt").textContent = `Uploading ${pct}%...`;
          document.getElementById("aim-progress-bar").style.width = `${pct}%`;
        });
        fileType = detectFileType(file.name);
      } else {
        fileUrl = document.getElementById("aim-url-input").value.trim();
        if (!fileUrl) throw new Error("Please paste a valid URL.");
        fileType = /youtube\.com|youtu\.be/i.test(fileUrl) ? "video" : "link";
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
          fileType
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to publish item");
      modal.remove();
      await loadCourseContent();
      renderView();
    } catch (e) {
      errBox.style.display = "block";
      errBox.textContent = "❌ " + e.message;
      submitBtn.disabled = false;
      submitBtn.textContent = "📤 Publish to Students";
    }
  };
}

function renderView() {
  const container = document.getElementById("csai-course-content-root");
  if (!container) return;

  if (!coursesCache.length) {
    container.innerHTML = `<div class="card" style="padding:40px;text-align:center;color:#64748b;">No courses assigned to your account yet.</div>`;
    return;
  }

  const course = coursesCache.find((c) => c.id === selectedCourseId) || coursesCache[0];

  let tabHtml = "";
  if (activeSubTab === "sections") {
    const unlinkedMats = materialsCache.filter((m) => !m.section_id || !sectionsCache.some((s) => s.id === m.section_id));
    tabHtml = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:16px;">
        <div style="font-size:13px;color:#64748b;">Organize your course into main sections (Lectures, Sheets, Assignments, etc.), toggle visibility, or upload files directly from your device.</div>
        <button id="lms-add-section-btn" type="button" class="btn btn-primary" style="background:#7f1d1d;color:#fff;border:none;padding:9px 16px;border-radius:8px;font-weight:700;cursor:pointer;">+ Add Main Section</button>
      </div>

      <div style="display:grid;gap:14px;">
        ${sectionsCache.map((sec) => {
          const isQuizSec = sec.section_type === "quizzes";
          const secItems = materialsCache.filter((m) => m.section_id === sec.id);
          const visible = sec.is_visible !== 0;
          return `
            <div style="background:#fff;border:1px solid ${visible ? "#e2e8f0" : "#cbd5e1"};border-radius:12px;overflow:hidden;opacity:${visible ? "1" : "0.72"};">
              <div style="padding:13px 18px;background:#f8fafc;border-bottom:1px solid #e2e8f0;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
                <div style="display:flex;align-items:center;gap:10px;">
                  <span style="font-size:16px;font-weight:800;color:#0f172a;">${isQuizSec ? "📝" : "📂"} ${esc(sec.title)}</span>
                  <span style="font-size:11px;font-weight:700;padding:2px 9px;border-radius:999px;background:${visible ? "#dcfce7" : "#fee2e2"};color:${visible ? "#166534" : "#b91c1c"};">
                    ${visible ? "Visible to Students" : "Hidden"}
                  </span>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  ${isQuizSec
                    ? `<button type="button" class="sec-goto-quizzes" style="background:#0284c7;color:#fff;border:none;padding:6px 12px;border-radius:7px;font-size:12px;font-weight:700;cursor:pointer;">Manage Quizzes →</button>`
                    : `<button type="button" class="sec-add-item" data-secid="${esc(sec.id)}" style="background:#7f1d1d;color:#fff;border:none;padding:6px 12px;border-radius:7px;font-size:12px;font-weight:700;cursor:pointer;">+ Upload File / Content</button>`}
                  <button type="button" class="sec-toggle-vis" data-secid="${esc(sec.id)}" data-vis="${visible ? "1" : "0"}" style="background:#e2e8f0;color:#1e293b;border:none;padding:6px 11px;border-radius:7px;font-size:12px;font-weight:700;cursor:pointer;">${visible ? "🙈 Hide" : "👁️ Show"}</button>
                  <button type="button" class="sec-rename" data-secid="${esc(sec.id)}" data-title="${esc(sec.title)}" style="background:#e2e8f0;color:#1e293b;border:none;padding:6px 10px;border-radius:7px;font-size:12px;font-weight:700;cursor:pointer;">✏️ Rename</button>
                  <button type="button" class="sec-delete" data-secid="${esc(sec.id)}" data-title="${esc(sec.title)}" style="background:#fee2e2;color:#b91c1c;border:none;padding:6px 10px;border-radius:7px;font-size:12px;font-weight:700;cursor:pointer;">🗑️ Delete</button>
                </div>
              </div>
              <div style="padding:12px 18px;">
                ${isQuizSec
                  ? `<div style="font-size:13px;color:#475569;">This section automatically displays published <b>Online Quizzes (${quizzesCache.filter((q) => q.isPublished).length})</b> to students. Hide or delete this section to disable Online Quizzes on the course stream.</div>`
                  : secItems.length === 0
                    ? `<div style="font-size:13px;color:#94a3b8;padding:6px 0;">No files uploaded in this section yet. Click <b>+ Upload File / Content</b> to choose a file from your device.</div>`
                    : `<div style="display:grid;gap:8px;">${secItems.map((m) => `
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;border:1px solid #f1f5f9;border-radius:8px;background:#fff;">
                          <div>
                            <div style="font-weight:700;color:#0f172a;font-size:13.5px;">📄 ${esc(m.title)} <span style="font-size:11px;color:#64748b;text-transform:uppercase;">(${esc(m.file_type)})</span></div>
                            ${m.description ? `<div style="font-size:12px;color:#64748b;margin-top:2px;">${esc(m.description)}</div>` : ""}
                          </div>
                          <div style="display:flex;gap:6px;">
                            <a href="${esc(m.resolved_url || m.file_url)}" target="_blank" rel="noopener" style="background:#e0f2fe;color:#0369a1;padding:5px 10px;border-radius:6px;text-decoration:none;font-size:12px;font-weight:700;">Open ↗</a>
                            <button type="button" class="mat-del-btn" data-id="${esc(m.id)}" style="background:#fee2e2;color:#b91c1c;border:none;padding:5px 10px;border-radius:6px;font-size:12px;font-weight:700;cursor:pointer;">Delete</button>
                          </div>
                        </div>`).join("")}</div>`}
              </div>
            </div>`;
        }).join("")}

        ${unlinkedMats.length > 0 ? `
          <div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:14px 18px;">
            <div style="font-weight:800;margin-bottom:8px;">📁 Uncategorized Uploads</div>
            ${unlinkedMats.map((m) => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid #f1f5f9;">
                <a href="${esc(m.resolved_url || m.file_url)}" target="_blank" style="color:#0284c7;font-weight:700;text-decoration:none;">${esc(m.title)}</a>
                <button type="button" class="mat-del-btn" data-id="${esc(m.id)}" style="background:#fee2e2;color:#b91c1c;border:none;padding:4px 9px;border-radius:6px;font-size:12px;cursor:pointer;">Delete</button>
              </div>`).join("")}
          </div>` : ""}
      </div>`;
  } else {
    if (!draftQuestions.length) resetDraftQuestions();
    const toggle = (id, label, checked, sub = "") => `
      <label style="display:flex;align-items:flex-start;gap:8px;background:#fff;padding:8px 10px;border-radius:8px;border:1px solid #e2e8f0;cursor:pointer;font-size:12px;">
        <input id="${id}" type="checkbox" ${checked ? "checked" : ""} style="margin-top:2px;width:15px;height:15px;accent-color:#7f1d1d;">
        <span><b style="color:#0f172a;">${label}</b>${sub ? `<div style="color:#64748b;font-size:11px;">${sub}</div>` : ""}</span>
      </label>`;

    tabHtml = `
      <div style="background:#f0fdf4;border:1px solid #bbf7d0;color:#166534;padding:10px 14px;border-radius:10px;font-size:12.5px;font-weight:700;margin-bottom:16px;">
        ⚡ Auto-Gradebook Sync Active: Creating a quiz (e.g. <b>Quiz 1</b>) automatically adds its column to the <b>Gradebook</b> sheet, and every student submission updates their score automatically.
      </div>

      <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;padding:18px;margin-bottom:18px;">
        <h4 style="margin:0 0 12px;color:#0f172a;">📝 Create Online Quiz — ${esc(course.courseName)}</h4>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin-bottom:12px;">
          <input id="qz-title" type="text" placeholder="Quiz Title (e.g. Quiz 1)" style="padding:9px;border:1px solid #cbd5e1;border-radius:8px;">
          <input id="qz-dur" type="number" min="1" value="15" placeholder="Duration (minutes)" title="Duration in minutes" style="padding:9px;border:1px solid #cbd5e1;border-radius:8px;">
          <input id="qz-bank" type="number" min="0" value="0" placeholder="Random Subset (0 = All)" title="Random questions per student (0 = all)" style="padding:9px;border:1px solid #cbd5e1;border-radius:8px;">
          <input id="qz-code" type="text" placeholder="Optional Access Code" style="padding:9px;border:1px solid #cbd5e1;border-radius:8px;">
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin-bottom:12px;">
          <label style="font-size:12px;color:#475569;">Opens At (optional):<input id="qz-start" type="datetime-local" style="width:100%;box-sizing:border-box;padding:7px;border:1px solid #cbd5e1;border-radius:8px;margin-top:3px;"></label>
          <label style="font-size:12px;color:#475569;">Closes At (optional):<input id="qz-end" type="datetime-local" style="width:100%;box-sizing:border-box;padding:7px;border:1px solid #cbd5e1;border-radius:8px;margin-top:3px;"></label>
          <label style="font-size:12px;color:#475569;">Max Tab-Switch Violations (0=off):<input id="qz-maxtab" type="number" min="0" value="2" style="width:100%;box-sizing:border-box;padding:7px;border:1px solid #cbd5e1;border-radius:8px;margin-top:3px;"></label>
          <label style="font-size:12px;color:#475569;">Seconds per Question (0=off):<input id="qz-secq" type="number" min="0" value="0" style="width:100%;box-sizing:border-box;padding:7px;border:1px solid #cbd5e1;border-radius:8px;margin-top:3px;"></label>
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

        <div id="qz-questions-box" style="display:grid;gap:10px;margin-bottom:12px;"></div>

        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <div style="display:flex;gap:8px;">
            <button id="qz-add-mcq" type="button" style="background:#0284c7;color:#fff;border:none;padding:8px 14px;border-radius:8px;font-weight:700;cursor:pointer;">+ Multiple Choice (MCQ)</button>
            <button id="qz-add-tf" type="button" style="background:#7c3aed;color:#fff;border:none;padding:8px 14px;border-radius:8px;font-weight:700;cursor:pointer;">+ True / False</button>
          </div>
          <div style="display:flex;gap:8px;">
            <button id="qz-save-draft" type="button" style="background:#475569;color:#fff;border:none;padding:9px 15px;border-radius:8px;font-weight:700;cursor:pointer;">Save Draft</button>
            <button id="qz-save-pub" type="button" style="background:#16a34a;color:#fff;border:none;padding:9px 18px;border-radius:8px;font-weight:800;cursor:pointer;">🚀 Publish Quiz & Add Gradebook Column</button>
          </div>
        </div>
      </div>

      <div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:18px;">
        <h4 style="margin:0 0 12px;color:#0f172a;">📋 Published Quizzes & Proctoring Reports (${quizzesCache.length})</h4>
        ${quizzesCache.length === 0 ? `<div style="text-align:center;padding:24px;color:#94a3b8;">No quizzes created for this course yet.</div>` :
          `<div style="display:grid;gap:12px;">${quizzesCache.map((q) => `
            <div style="border:1px solid #cbd5e1;border-radius:10px;padding:14px;background:#f8fafc;">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
                <div>
                  <div style="font-size:15px;font-weight:800;color:#0f172a;">${esc(q.title)} ${q.isPublished ? '<span style="background:#dcfce7;color:#166534;padding:2px 8px;border-radius:999px;font-size:11px;">Published</span>' : '<span style="background:#e2e8f0;color:#475569;padding:2px 8px;border-radius:999px;font-size:11px;">Draft</span>'}</div>
                  <div style="font-size:12px;color:#475569;margin-top:3px;">Questions: <b>${q.questions.length}</b> • Max: <b>${q.totalMarks}</b> • Time: <b>${q.durationMinutes} min</b> • Submissions: <b style="color:#2563eb;">${q.submissions.length}</b></div>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="qz-toggle-pub" data-id="${esc(q.id)}" data-pub="${q.isPublished ? "1" : "0"}" style="background:#0f172a;color:#fff;border:none;padding:6px 10px;border-radius:7px;font-size:12px;font-weight:700;cursor:pointer;">${q.isPublished ? "Unpublish" : "Publish"}</button>
                  <button type="button" class="qz-toggle-res" data-id="${esc(q.id)}" data-rel="${q.settings?.resultsReleased ? "1" : "0"}" style="background:#0284c7;color:#fff;border:none;padding:6px 10px;border-radius:7px;font-size:12px;font-weight:700;cursor:pointer;">${q.settings?.resultsReleased ? "Hide Scores" : "Release Scores"}</button>
                  <button type="button" class="qz-export" data-id="${esc(q.id)}" style="background:#15803d;color:#fff;border:none;padding:6px 10px;border-radius:7px;font-size:12px;font-weight:700;cursor:pointer;">📥 Export CSV</button>
                  <button type="button" class="qz-del" data-id="${esc(q.id)}" style="background:#fee2e2;color:#b91c1c;border:none;padding:6px 10px;border-radius:7px;font-size:12px;font-weight:700;cursor:pointer;">Delete</button>
                </div>
              </div>
              ${q.submissions.length ? `
                <div style="margin-top:10px;overflow-x:auto;">
                  <table style="width:100%;border-collapse:collapse;font-size:12px;background:#fff;">
                    <thead><tr style="background:#e2e8f0;text-align:left;"><th style="padding:7px;">Student ID</th><th style="padding:7px;">Name</th><th style="padding:7px;">Grade (Synced)</th><th style="padding:7px;">Time</th><th style="padding:7px;">Violations</th><th style="padding:7px;">Status</th></tr></thead>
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
    <div style="background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:18px 20px;box-shadow:0 2px 10px rgba(15,23,42,0.04);">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:14px;">
        <div>
          <h3 style="margin:0;font-size:19px;color:#0f172a;">📚 Course Content & Online Quizzes Portal</h3>
          <div style="font-size:12.5px;color:#64748b;">Manage sections, upload files from your device, and publish proctored quizzes synced to the Gradebook.</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <label style="font-size:12.5px;font-weight:700;color:#334155;">Course:</label>
          <select id="lms-course-select" style="padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;font-weight:700;min-width:240px;">
            ${coursesCache.map((c) => `<option value="${esc(c.id)}" ${c.id === selectedCourseId ? "selected" : ""}>${esc(c.courseCode)} — ${esc(c.courseName)}</option>`).join("")}
          </select>
        </div>
      </div>

      <div style="display:flex;gap:8px;border-bottom:1px solid #e2e8f0;padding-bottom:12px;margin-bottom:16px;">
        <button type="button" class="lms-subtab" data-tab="sections" style="padding:8px 16px;border-radius:8px;border:none;font-weight:700;cursor:pointer;background:${activeSubTab === "sections" ? "#7f1d1d" : "#f1f5f9"};color:${activeSubTab === "sections" ? "#fff" : "#334155"};">📂 Sections & Uploaded Files</button>
        <button type="button" class="lms-subtab" data-tab="quizzes" style="padding:8px 16px;border-radius:8px;border:none;font-weight:700;cursor:pointer;background:${activeSubTab === "quizzes" ? "#7f1d1d" : "#f1f5f9"};color:${activeSubTab === "quizzes" ? "#fff" : "#334155"};">📝 Online Quizzes & Anti-Cheat (${quizzesCache.length})</button>
      </div>

      ${tabHtml}
    </div>`;

  // Bind common handlers
  document.getElementById("lms-course-select").onchange = async (e) => {
    selectedCourseId = e.target.value;
    await loadCourseContent();
    renderView();
  };
  container.querySelectorAll(".lms-subtab").forEach((b) => {
    b.onclick = () => { activeSubTab = b.dataset.tab; renderView(); };
  });

  if (activeSubTab === "sections") {
    document.getElementById("lms-add-section-btn").onclick = async () => {
      const title = prompt("Enter main section title (e.g. Lectures, Sheets, Midterm Results, Project Teams):");
      if (!title || !title.trim()) return;
      const res = await fetch(`${API}/api/lms/sections`, {
        method: "POST", headers: authHeaders(), body: JSON.stringify({ courseId: selectedCourseId, title: title.trim() })
      });
      if (!res.ok) return alert("Failed to add section.");
      await loadCourseContent(); renderView();
    };
    container.querySelectorAll(".sec-add-item").forEach((b) => b.onclick = () => {
      const sec = sectionsCache.find((s) => s.id === b.dataset.secid);
      if (sec) openAddItemModal(sec);
    });
    container.querySelectorAll(".sec-goto-quizzes").forEach((b) => b.onclick = () => { activeSubTab = "quizzes"; renderView(); });
    container.querySelectorAll(".sec-toggle-vis").forEach((b) => b.onclick = async () => {
      await fetch(`${API}/api/lms/sections/${encodeURIComponent(b.dataset.secid)}`, {
        method: "PATCH", headers: authHeaders(), body: JSON.stringify({ isVisible: b.dataset.vis !== "1" })
      });
      await loadCourseContent(); renderView();
    });
    container.querySelectorAll(".sec-rename").forEach((b) => b.onclick = async () => {
      const next = prompt("Rename section:", b.dataset.title);
      if (!next || !next.trim()) return;
      await fetch(`${API}/api/lms/sections/${encodeURIComponent(b.dataset.secid)}`, {
        method: "PATCH", headers: authHeaders(), body: JSON.stringify({ title: next.trim() })
      });
      await loadCourseContent(); renderView();
    });
    container.querySelectorAll(".sec-delete").forEach((b) => b.onclick = async () => {
      if (!confirm(`Delete section "${b.dataset.title}" and all files inside it?`)) return;
      await fetch(`${API}/api/lms/sections/${encodeURIComponent(b.dataset.secid)}`, { method: "DELETE", headers: authHeaders() });
      await loadCourseContent(); renderView();
    });
    container.querySelectorAll(".mat-del-btn").forEach((b) => b.onclick = async () => {
      if (!confirm("Delete this file permanently?")) return;
      await fetch(`${API}/api/lms/materials/${encodeURIComponent(b.dataset.id)}`, { method: "DELETE", headers: authHeaders() });
      await loadCourseContent(); renderView();
    });
  } else {
    const renderDraft = () => {
      const box = document.getElementById("qz-questions-box");
      if (!box) return;
      box.innerHTML = draftQuestions.map((q, idx) => `
        <div style="background:#fff;border:1px solid #cbd5e1;border-radius:10px;padding:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <b>Question #${idx + 1} (${q.type === "tf" ? "True / False" : "Multiple Choice"})</b>
            <div style="display:flex;gap:8px;align-items:center;">
              <label style="font-size:12px;">Marks: <input type="number" min="0.5" step="0.5" value="${q.marks}" data-qidx="${idx}" class="dq-marks" style="width:60px;padding:4px;border:1px solid #cbd5e1;border-radius:6px;"></label>
              ${draftQuestions.length > 1 ? `<button type="button" data-qidx="${idx}" class="dq-remove" style="background:#fee2e2;color:#b91c1c;border:none;padding:4px 8px;border-radius:6px;cursor:pointer;">✕</button>` : ""}
            </div>
          </div>
          <input type="text" value="${esc(q.text)}" data-qidx="${idx}" class="dq-text" placeholder="Type question text here..." style="width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;margin-bottom:8px;font-weight:600;">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;">
            ${q.options.map((opt, oIdx) => `
              <div style="display:flex;align-items:center;gap:6px;background:${q.correctIndex === oIdx ? "#dcfce7" : "#f8fafc"};padding:6px 8px;border-radius:8px;border:1px solid ${q.correctIndex === oIdx ? "#16a34a" : "#e2e8f0"};">
                <input type="radio" name="dq_corr_${idx}" value="${oIdx}" ${q.correctIndex === oIdx ? "checked" : ""} data-qidx="${idx}" data-oidx="${oIdx}" class="dq-corr" title="Mark correct answer">
                <input type="text" value="${esc(opt)}" ${q.type === "tf" ? "readonly" : ""} data-qidx="${idx}" data-oidx="${oIdx}" class="dq-opt" placeholder="Option ${oIdx + 1}" style="flex:1;border:none;background:transparent;outline:none;font-size:13px;">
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

    document.getElementById("qz-add-mcq").onclick = () => { draftQuestions.push({ id: `q_${Date.now()}`, type: "mcq", text: "", options: ["", "", "", ""], correctIndex: 0, marks: 1 }); renderDraft(); };
    document.getElementById("qz-add-tf").onclick = () => { draftQuestions.push({ id: `q_${Date.now()}`, type: "tf", text: "", options: ["True", "False"], correctIndex: 0, marks: 1 }); renderDraft(); };

    const saveQuiz = async (isPublished) => {
      const title = document.getElementById("qz-title").value.trim();
      if (!title) return alert("Enter a quiz title first.");
      const cleanQs = draftQuestions.filter((q) => q.text.trim());
      if (!cleanQs.length) return alert("Enter at least one question.");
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
      if (!res.ok) return alert(data.error || "Failed to save quiz");
      syncLocalGradebookCache(selectedCourseId, title, data.totalMarks, data.gradeColId);
      resetDraftQuestions();
      await loadCourseContent();
      renderView();
      alert(`✅ Quiz "${title}" saved & column automatically added to Gradebook!`);
    };

    document.getElementById("qz-save-draft").onclick = () => saveQuiz(false);
    document.getElementById("qz-save-pub").onclick = () => saveQuiz(true);

    container.querySelectorAll(".qz-toggle-pub").forEach((b) => b.onclick = async () => {
      await fetch(`${API}/api/lms/quizzes/${encodeURIComponent(b.dataset.id)}/publish`, { method: "POST", headers: authHeaders(), body: JSON.stringify({ isPublished: b.dataset.pub !== "1" }) });
      await loadCourseContent(); renderView();
    });
    container.querySelectorAll(".qz-toggle-res").forEach((b) => b.onclick = async () => {
      await fetch(`${API}/api/lms/quizzes/${encodeURIComponent(b.dataset.id)}/publish`, { method: "POST", headers: authHeaders(), body: JSON.stringify({ resultsReleased: b.dataset.rel !== "1" }) });
      await loadCourseContent(); renderView();
    });
    container.querySelectorAll(".qz-export").forEach((b) => b.onclick = () => {
      const q = quizzesCache.find((x) => x.id === b.dataset.id);
      if (q) exportQuizCsv(q);
    });
    container.querySelectorAll(".qz-del").forEach((b) => b.onclick = async () => {
      if (!confirm("Delete this quiz and all its submissions?")) return;
      await fetch(`${API}/api/lms/quizzes/${encodeURIComponent(b.dataset.id)}`, { method: "DELETE", headers: authHeaders() });
      await loadCourseContent(); renderView();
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
  if (location.pathname.includes("admin")) return;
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
