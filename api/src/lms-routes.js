import { requireTADelegation, hasAnyTADelegation, handleMyDelegationsRoute } from "./ta-delegation.js";
import { notifyCourseStudents } from "./push-engine.js";
const MUC_LAT = 29.8437400;
const MUC_LNG = 31.3613829;
const MUC_RADIUS_M = 450;

function haversineMeters(lat1, lng1, lat2, lng2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function makeId(prefix) {
  const arr = new Uint8Array(8);
  crypto.getRandomValues(arr);
  return prefix + "_" + Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}

function shuffleArr(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function parseJsonSafe(raw, fallback) {
  try { return raw ? JSON.parse(raw) : fallback; }
  catch { return fallback; }
}


// MUC_LMS_ISOLATION_V154: Verify doctor/TA owns or is assigned to target course before ANY write/delete
async function staffOwnsCourse(env, caller, courseId) {
  if (!isStaff(caller)) return false;
  if (caller.role === "admin" || caller.role === "coordinator") return true;
  const cid = String(courseId || "").trim();
  if (!cid) return false;
  const uid = String(caller.uid || "");
  const emailLow = String(caller.email || "").toLowerCase();
  const [cRow, dRow] = await Promise.all([
    env.DB.prepare("SELECT data FROM docs WHERE col = 'courses' AND id = ?").bind(cid).first(),
    uid ? env.DB.prepare("SELECT data FROM docs WHERE col = 'doctors' AND id = ?").bind(uid).first().catch(() => null) : Promise.resolve(null),
  ]);
  if (dRow && dRow.data) {
    const d = parseJsonSafe(dRow.data, {});
    if (Array.isArray(d.courses) && d.courses.map(String).includes(cid)) return true;
  }
  if (!cRow || !cRow.data) return false;
  const c = parseJsonSafe(cRow.data, {});
  if (String(c.doctorId || "") === uid || String(c.doctorEmail || "").toLowerCase() === emailLow) return true;
  if (Array.isArray(c.tas) && c.tas.some((t) => String(t.uid || t.id || "") === uid || String(t.email || "").toLowerCase() === emailLow)) return true;
  if (c.groupTAs && typeof c.groupTAs === "object" && Object.values(c.groupTAs).some((v) => String(v || "").toLowerCase() === emailLow || String(v || "") === uid)) return true;
  return false;
}

function isStaff(user) {
  return Boolean(user && !user.isAnonymous && ["admin", "coordinator", "doctor", "ta"].includes(user.role));
}

function extractSubAnswersAndMeta(rawJson) {
  const parsed = parseJsonSafe(rawJson, {});
  if (parsed && typeof parsed === "object" && parsed.__v2) {
    return { answers: parsed.answers || {}, meta: parsed.meta || {} };
  }
  return { answers: parsed || {}, meta: {} };
}

function makeGradeColId(title, fallbackId) {
  const slug = String(title || "").trim().toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_\u0600-\u06ff]/g, "");
  return "col_" + (slug || fallbackId);
}

async function syncQuizColumnToGradebook(env, courseId, quizTitle, totalMarks, quizId) {
  const existing = await env.DB.prepare("SELECT data FROM docs WHERE col = 'course_grades' AND id = ?").bind(courseId).first();
  const gDoc = existing ? parseJsonSafe(existing.data, {}) : {};
  const columns = Array.isArray(gDoc.columns) ? [...gDoc.columns] : [];
  const scores = gDoc.scores && typeof gDoc.scores === "object" ? { ...gDoc.scores } : {};
  const rules = Array.isArray(gDoc.rules) ? gDoc.rules : [];

  const titleClean = String(quizTitle || "Online Quiz").trim();
  const colId = makeGradeColId(titleClean, quizId);
  const existingCol = columns.find((c) => c.quizId === quizId || c.id === colId || String(c.title || "").toLowerCase() === titleClean.toLowerCase());

  let finalColId = colId;
  if (existingCol) {
    existingCol.title = titleClean;
    existingCol.max = Number(totalMarks) || 10;
    existingCol.quizId = quizId;
    finalColId = existingCol.id;
  } else {
    columns.push({ id: colId, title: titleClean, max: Number(totalMarks) || 10, quizId });
  }

  const nextDoc = { ...gDoc, columns, scores, rules, updatedAtMs: Date.now() };
  await env.DB.prepare(
    "INSERT INTO docs (col, id, data, updated_at) VALUES ('course_grades', ?, ?, ?) ON CONFLICT(col, id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at"
  ).bind(courseId, JSON.stringify(nextDoc), Date.now()).run();

  return finalColId;
}

async function syncStudentScoreToGradebook(env, courseId, quizTitle, totalMarks, quizId, studentId, score) {
  const colId = await syncQuizColumnToGradebook(env, courseId, quizTitle, totalMarks, quizId);
  const existing = await env.DB.prepare("SELECT data FROM docs WHERE col = 'course_grades' AND id = ?").bind(courseId).first();
  const gDoc = existing ? parseJsonSafe(existing.data, {}) : { columns: [], scores: {}, rules: [] };
  const scores = gDoc.scores && typeof gDoc.scores === "object" ? { ...gDoc.scores } : {};
  if (!scores[studentId] || typeof scores[studentId] !== "object") scores[studentId] = {};
  scores[studentId][colId] = Number(score);
  gDoc.scores = scores;
  gDoc.updatedAtMs = Date.now();

  await env.DB.prepare(
    "INSERT INTO docs (col, id, data, updated_at) VALUES ('course_grades', ?, ?, ?) ON CONFLICT(col, id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at"
  ).bind(courseId, JSON.stringify(gDoc), Date.now()).run();
}

async function ensureCourseSections(env, courseId) {
  const res = await env.DB.prepare(
    "SELECT * FROM course_sections WHERE course_id = ? ORDER BY sort_order ASC, created_at ASC"
  ).bind(courseId).all();
  if ((res.results || []).length > 0) return res.results;

  const now = Date.now();
  const defaults = [
    { id: `sec_${courseId}_general`, title: "General", type: "general", order: 1 },
    { id: `sec_${courseId}_lectures`, title: "Lectures", type: "lectures", order: 2 },
    { id: `sec_${courseId}_sheets`, title: "Sheets", type: "sheets", order: 3 },
    { id: `sec_${courseId}_assignments`, title: "Assignments", type: "assignments", order: 4 },
    { id: `sec_${courseId}_quizzes`, title: "Online Quizzes", type: "quizzes", order: 5 }
  ];
  await env.DB.batch(
    defaults.map((d) =>
      env.DB.prepare(
        "INSERT OR IGNORE INTO course_sections (id, course_id, title, section_type, sort_order, is_visible, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)"
      ).bind(d.id, courseId, d.title, d.type, d.order, now)
    )
  );
  const seeded = await env.DB.prepare(
    "SELECT * FROM course_sections WHERE course_id = ? ORDER BY sort_order ASC, created_at ASC"
  ).bind(courseId).all();
  return seeded.results || [];
}

function decodeBase64Chunk(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function getStorageConfig(env) {
  const row = await env.DB.prepare("SELECT data FROM docs WHERE col = 'lms_settings' AND id = 'storage'").first();
  const data = row ? parseJsonSafe(row.data, {}) : {};
  return {
    gdriveBridgeUrl: String(data.gdriveBridgeUrl || env.GDRIVE_BRIDGE_URL || "").trim(),
    hasGeminiKey: Boolean(env.GEMINI_API_KEY)
  };
}


// MUC_EXPORT_AND_LOGIN_GUARD_V1: Student Login Brute-Force + Doctor/TA Excel Export Cooldown & Daily Quota
let _expGuardReady = false;
async function ensureExportGuardTable(env) {
  if (_expGuardReady) return;
  try {
    await env.DB.prepare(
      "CREATE TABLE IF NOT EXISTS staff_export_guard (uid TEXT PRIMARY KEY, day_key TEXT NOT NULL, day_count INTEGER NOT NULL DEFAULT 0, last_export_at INTEGER NOT NULL DEFAULT 0)"
    ).run();
  } catch (_) {}
  _expGuardReady = true;
}

function _egClientIp(request) {
  return String(
    request.headers.get("cf-connecting-ip") ||
    (request.headers.get("x-forwarded-for") || "").split(",")[0] ||
    "unknown"
  ).trim().slice(0, 64);
}

async function _stuLoginThrottleCheck(env, keys, nowMs) {
  let maxLock = 0;
  for (const k of keys) {
    if (!k) continue;
    try {
      const row = await env.DB.prepare("SELECT locked_until FROM checkin_rate_limits WHERE key_id = ?").bind(k).first();
      if (row && Number(row.locked_until) > maxLock) maxLock = Number(row.locked_until);
    } catch {}
  }
  return maxLock > nowMs ? { locked: true, retryAfterSec: Math.ceil((maxLock - nowMs) / 1000) } : { locked: false, retryAfterSec: 0 };
}

async function _stuLoginRecordFail(env, keys, nowMs) {
  const MAX = 5, WIN = 5 * 60 * 1000, LOCK = 5 * 60 * 1000;
  let remaining = MAX;
  let locked = false;
  for (const k of keys) {
    if (!k) continue;
    try {
      const row = await env.DB.prepare("SELECT fail_count, first_fail_at FROM checkin_rate_limits WHERE key_id = ?").bind(k).first();
      let fails = 1;
      let firstAt = nowMs;
      if (row && (nowMs - Number(row.first_fail_at || 0)) <= WIN) {
        fails = Number(row.fail_count || 0) + 1;
        firstAt = Number(row.first_fail_at || nowMs);
      }
      if (fails >= MAX) {
        await env.DB.prepare("INSERT OR REPLACE INTO checkin_rate_limits (key_id, fail_count, first_fail_at, locked_until) VALUES (?, 0, ?, ?)").bind(k, nowMs, nowMs + LOCK).run();
        remaining = 0;
        locked = true;
      } else {
        await env.DB.prepare("INSERT OR REPLACE INTO checkin_rate_limits (key_id, fail_count, first_fail_at, locked_until) VALUES (?, ?, ?, 0)").bind(k, fails, firstAt).run();
        remaining = Math.min(remaining, MAX - fails);
      }
    } catch {}
  }
  return { remaining, locked };
}

async function _stuLoginClearFails(env, keys) {
  for (const k of keys) {
    if (!k) continue;
    try { await env.DB.prepare("DELETE FROM checkin_rate_limits WHERE key_id = ?").bind(k).run(); } catch {}
  }
}


// MUC_ENDURANCE_V10_LMS: Indexed Attendance Reader for /api/student/hub/ (Reads ~40 rows instead of 270,000!)
let _lmsAttIdxReady = false;
async function ensureLmsAttendanceIdx(env) {
  if (_lmsAttIdxReady) return;
  try {
    await env.DB.batch([
      env.DB.prepare("CREATE TABLE IF NOT EXISTS attendance_idx (id TEXT PRIMARY KEY, session_id TEXT NOT NULL, course_id TEXT NOT NULL, student_id TEXT NOT NULL, data TEXT NOT NULL, updated_at INTEGER NOT NULL)"),
      env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_att_student ON attendance_idx(student_id)"),
      env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_att_session ON attendance_idx(session_id)"),
      env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_att_course ON attendance_idx(course_id)")
    ]);
    const flag = await env.DB.prepare("SELECT id FROM docs WHERE col = 'lms_settings' AND id = 'att_idx_backfilled_v1'").first().catch(() => null);
    if (!flag) {
      await env.DB.prepare(
        "INSERT OR IGNORE INTO attendance_idx (id, session_id, course_id, student_id, data, updated_at) " +
        "SELECT id, COALESCE(json_extract(data, '$.sessionId'), ''), COALESCE(json_extract(data, '$.courseId'), ''), " +
        "COALESCE(json_extract(data, '$.studentId'), json_extract(data, '$.student_id'), ''), data, updated_at " +
        "FROM docs WHERE col = 'attendance_records'"
      ).run();
      await env.DB.prepare(
        "INSERT OR REPLACE INTO docs (col, id, data, updated_at) VALUES ('lms_settings', 'att_idx_backfilled_v1', ?, ?)"
      ).bind(JSON.stringify({ ok: true, at: Date.now() }), Date.now()).run();
    }
  } catch (_) {}
  _lmsAttIdxReady = true;
}

let _pubColReady = false;
async function ensurePublishAtColumn(env) { // MUC_SCHEDULED_RELEASE_V1
  if (_pubColReady) return;
  try {
    await env.DB.prepare("ALTER TABLE course_materials ADD COLUMN publish_at INTEGER DEFAULT 0").run();
  } catch (_) {}
  _pubColReady = true;
}

// MUC_END_TERM_D1_CACHE_V173: 60s Shared Snapshot Cache + In-Flight Request Coalescing (Cuts End-of-Term D1 Reads by ~90%)
let _sharedHubCache = null;
let _sharedHubCacheAt = 0;
let _sharedHubInflight = null;
const SHARED_HUB_TTL_MS = 60 * 1000;

export function invalidateSharedHubCache() {
  _sharedHubCache = null;
  _sharedHubCacheAt = 0;
}

async function getSharedHubSnapshot(env) {
  const now = Date.now();
  if (_sharedHubCache && (now - _sharedHubCacheAt) < SHARED_HUB_TTL_MS) {
    return _sharedHubCache;
  }
  if (_sharedHubInflight) return _sharedHubInflight;
  _sharedHubInflight = Promise.all([
    env.DB.prepare("SELECT id, data FROM docs WHERE col = 'courses'").all(),
    env.DB.prepare("SELECT id, data FROM docs WHERE col = 'attendance_sessions'").all(),
    env.DB.prepare("SELECT id, data FROM docs WHERE col = 'course_grades'").all(),
    env.DB.prepare("SELECT * FROM course_sections ORDER BY sort_order ASC, created_at ASC").all(),
    env.DB.prepare("SELECT * FROM course_materials ORDER BY lecture_number ASC, created_at DESC").all(),
    env.DB.prepare("SELECT * FROM quizzes WHERE is_published = 1 ORDER BY created_at DESC").all(),
    env.DB.prepare("SELECT * FROM course_announcements ORDER BY created_at DESC").all().catch(() => ({ results: [] })),
  ]).then(([coursesRes, sessionsRes, gradesRes, sectionsRes, materialsRes, quizzesRes, annsRes]) => {
    const snap = { coursesRes, sessionsRes, gradesRes, sectionsRes, materialsRes, quizzesRes, annsRes };
    _sharedHubCache = snap;
    _sharedHubCacheAt = Date.now();
    _sharedHubInflight = null;
    return snap;
  }).catch((err) => {
    _sharedHubInflight = null;
    throw err;
  });
  return _sharedHubInflight;
}

export async function handleLmsRoutes(request, env, path, getAuthUser, jsonRes, trackStaffActivity, ctx) {
  const res = await _handleLmsRoutesInner(request, env, path, getAuthUser, jsonRes, trackStaffActivity, ctx);
  if (res && request.method !== "GET" && path.startsWith("/api/lms/") && !/\/quizzes\/[^/]+\/(start|submit)$/.test(path)) {
    invalidateSharedHubCache();
  }
  return res;
}

async function _handleLmsRoutesInner(request, env, path, getAuthUser, jsonRes, trackStaffActivity, ctx) {
  await ensurePublishAtColumn(env);
  const bgPush = (p) => { if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(p); else Promise.resolve(p).catch(() => {}); };
  if (!path.startsWith("/api/student/hub/") && !path.startsWith("/api/lms/")) {
    return null;
  }


  // إدارة فك قفل الأجهزة (للأدمن والدكتور)
  
  // حارس تصدير الإكسيل والـ CSV (تقييد اللعب العشوائي: فترة تهدئة 60 ثانية + حد يومي 15 تصدير للدكتور/المعيد + تسجيل برقابة المشرف)
  const myDelegRes = await handleMyDelegationsRoute(request, env, path, getAuthUser, jsonRes);
  if (myDelegRes) return myDelegRes;

  if (path === "/api/lms/staff/export-guard" && request.method === "POST") {
    const caller = await getAuthUser(request, env);
    if (!isStaff(caller)) return jsonRes({ error: "Unauthorized" }, 403);
    const body = await request.json().catch(() => ({}));
    const exportType = String(body.type || "excel").slice(0, 60);
    const courseLabel = String(body.course || "").slice(0, 120);

    // المشرف العام (Super Admin) بدون قيود
    if (caller.role === "admin") {
      await trackStaffActivity(env, caller, "EXCEL_EXPORT", "exports", `تصدير (${exportType}) ${courseLabel}`, { reads: 1 }, request);
      return jsonRes({ ok: true, unlimited: true, remainingToday: 999, cooldownSec: 0 });
    }

    await ensureExportGuardTable(env);
    const COOLDOWN_MS = 60 * 1000;
    const MAX_DAILY = 15;
    const nowMs = Date.now();
    // Egypt UTC+2 day key
    const dayKey = new Date(nowMs + 2 * 3600 * 1000).toISOString().slice(0, 10);
    const uid = String(caller.uid || caller.email || "staff");

    const row = await env.DB.prepare("SELECT day_key, day_count, last_export_at FROM staff_export_guard WHERE uid = ?").bind(uid).first().catch(() => null);
    const sameDay = row && row.day_key === dayKey;
    const curCount = sameDay ? Number(row.day_count || 0) : 0;
    const lastAt = row ? Number(row.last_export_at || 0) : 0;

    if (lastAt > 0 && (nowMs - lastAt) < COOLDOWN_MS) {
      const waitSec = Math.ceil((COOLDOWN_MS - (nowMs - lastAt)) / 1000);
      return jsonRes({
        error: `يرجى الانتظار ${waitSec} ثانية قبل التصدير التالي لمنع تكرار الضغط واللعب في الشيتات.`,
        code: "EXPORT_COOLDOWN",
        waitSec,
        remainingToday: Math.max(0, MAX_DAILY - curCount)
      }, 429);
    }

    if (curCount >= MAX_DAILY) {
      await trackStaffActivity(env, caller, "EXPORT_LIMIT_HIT", "exports", `تجاوز الحد اليومي للتصدير (${MAX_DAILY}) — ${exportType}`, { reads: 1 }, request);
      return jsonRes({
        error: `وصلت للحد الأقصى المسموح للتصدير اليومي (${MAX_DAILY} شيت في اليوم). تتجدد الحصة تلقائياً غداً أو تواصل مع المشرف.`,
        code: "EXPORT_DAILY_LIMIT",
        remainingToday: 0
      }, 429);
    }

    const nextCount = curCount + 1;
    await env.DB.prepare(
      "INSERT INTO staff_export_guard (uid, day_key, day_count, last_export_at) VALUES (?, ?, ?, ?) ON CONFLICT(uid) DO UPDATE SET day_key = excluded.day_key, day_count = excluded.day_count, last_export_at = excluded.last_export_at"
    ).bind(uid, dayKey, nextCount, nowMs).run();

    await trackStaffActivity(
      env,
      caller,
      "EXCEL_EXPORT",
      "exports",
      `تصدير شيت (${exportType}) ${courseLabel} [${nextCount}/${MAX_DAILY} اليوم]`,
      { reads: 1 },
      request
    );

    return jsonRes({
      ok: true,
      countToday: nextCount,
      maxDaily: MAX_DAILY,
      remainingToday: MAX_DAILY - nextCount,
      cooldownSec: 60
    });
  }

  if (path === "/api/lms/device-locks" && request.method === "GET") {
    const caller = await getAuthUser(request, env);
    if (!isStaff(caller)) return jsonRes({ error: "Unauthorized" }, 403);
    const rows = await env.DB.prepare("SELECT student_id, device_id, device_name, bound_at FROM student_device_locks ORDER BY bound_at DESC").all();
    return jsonRes({ ok: true, locks: rows.results || [] });
  }
  if (path.match(/^\/api\/lms\/device-locks\/[^/]+$/) && request.method === "DELETE") {
    const caller = await getAuthUser(request, env);
    if (!caller || caller.isAnonymous || !["admin", "coordinator"].includes(caller.role)) {
      return jsonRes({ error: "Admin or Coordinator access required to unlock student devices" }, 403);
    }
    const sid = decodeURIComponent(path.split("/")[4]).trim();
    await env.DB.prepare("DELETE FROM student_device_locks WHERE student_id = ?").bind(sid).run();
    return jsonRes({ ok: true, unlockedStudentId: sid });
  }


  // إدارة ملاحظات وإشعارات الدكتور للمقرر
  if (path.startsWith("/api/lms/announcements/") && request.method === "GET") {
    const courseId = decodeURIComponent(path.slice("/api/lms/announcements/".length)).trim();
    const res = await env.DB.prepare(
      "SELECT * FROM course_announcements WHERE course_id = ? ORDER BY created_at DESC"
    ).bind(courseId).all();
    return jsonRes({ ok: true, announcements: res.results || [] });
  }

  if (path === "/api/lms/announcements" && request.method === "POST") {
    const caller = await getAuthUser(request, env);
    if (!isStaff(caller)) return jsonRes({ error: "Unauthorized" }, 403);
    const body = await request.json().catch(() => ({}));
    const courseId = String(body.courseId || "").trim();
    const title = String(body.title || "").trim();
    const msgBody = String(body.body || "").trim();
    const priority = ["normal", "important", "urgent"].includes(body.priority) ? body.priority : "normal";
    if (!courseId || !title || !msgBody) {
      return jsonRes({ error: "Course, title, and message body are required" }, 400);
    }
    if (!(await staffOwnsCourse(env, caller, courseId))) return jsonRes({ error: "Access denied: not your course" }, 403);

    let docName = String(body.doctorName || "").trim();
    if (!docName) {
      const cRow = await env.DB.prepare("SELECT data FROM docs WHERE col = 'courses' AND id = ?").bind(courseId).first();
      if (cRow) docName = parseJsonSafe(cRow.data, {}).doctorName || "";
    }
    const id = makeId("ann");
    await env.DB.prepare(
      "INSERT INTO course_announcements (id, course_id, doctor_id, doctor_name, title, body, priority, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    ).bind(id, courseId, String(caller.uid || caller.email), docName || caller.email || "Faculty", title, msgBody, priority, Date.now()).run();

    await trackStaffActivity(env, caller, "ANNOUNCEMENT_ADD", "course_announcements", `Sent note (${title}) to ${courseId}`, { writes: 1 }, request);
    bgPush(notifyCourseStudents(env, courseId, {
      title: `📢 ${title}`,
      body: msgBody,
      url: `/?go=announcement&courseId=${encodeURIComponent(courseId)}&annId=${encodeURIComponent(id)}`,
      tag: `ann-${id}`
    }));
    return jsonRes({ ok: true, id });
  }

  if (path.match(/^\/api\/lms\/announcements\/[^/]+$/) && request.method === "DELETE") {
    const caller = await getAuthUser(request, env);
    if (!isStaff(caller)) return jsonRes({ error: "Unauthorized" }, 403);
    const id = decodeURIComponent(path.split("/")[4]).trim();
    const annRow = await env.DB.prepare("SELECT course_id FROM course_announcements WHERE id = ?").bind(id).first();
    if (annRow && !(await staffOwnsCourse(env, caller, annRow.course_id))) return jsonRes({ error: "Access denied: not your course" }, 403);
    if (annRow) { const dChk = await requireTADelegation(env, annRow.course_id, caller, "announcements", ["edit"]); if (!dChk.allowed) return jsonRes({ error: dChk.error, code: "TA_DELEGATION_REQUIRED" }, 403); }
    await env.DB.prepare("DELETE FROM course_announcements WHERE id = ?").bind(id).run();
    return jsonRes({ ok: true });
  }


  // التحقق من اسم الطالب قبل تأكيد الدخول وقفل الجهاز (قراءة فقط بدون ربط الجهاز)
  if (path.startsWith("/api/lms/student-lookup/") && request.method === "GET") {
    const sid = decodeURIComponent(path.slice("/api/lms/student-lookup/".length)).trim();
    if (!sid) return jsonRes({ error: "الرقم الجامعي مطلوب" }, 400);

    const reqUrl = new URL(request.url);
    const reqDev = String(reqUrl.searchParams.get("deviceId") || "").trim();

    const [stRow, byStu, byDev] = await Promise.all([
      env.DB.prepare("SELECT id, data FROM docs WHERE col = 'students' AND id = ?").bind(sid).first(),
      env.DB.prepare("SELECT student_id, device_id FROM student_device_locks WHERE student_id = ?").bind(sid).first().catch(() => null),
      reqDev ? env.DB.prepare("SELECT student_id, device_id FROM student_device_locks WHERE device_id = ?").bind(reqDev).first().catch(() => null) : Promise.resolve(null)
    ]);

    if (!stRow) {
      return jsonRes({ error: "الرقم الجامعي غير مسجل في المنظومة. تأكد من الرقم أو تواصل مع شؤون الطلاب." }, 404);
    }
    if (byStu && reqDev && byStu.device_id !== reqDev) {
      return jsonRes({ error: "هذا الرقم الجامعي مربوط ومقفول بالفعل على موبايل آخر. تواصل مع إدارة الكلية أو الدكتور لفك القفل." }, 403);
    }
    if (byDev && byDev.student_id !== sid) {
      return jsonRes({ error: "هذا الجهاز مربوط بالفعل برقم جامعي آخر (" + byDev.student_id + ")." }, 403);
    }

    const stData = parseJsonSafe(stRow.data, {});
    return jsonRes({
      ok: true,
      alreadyBoundThisDevice: Boolean(byStu && reqDev && byStu.device_id === reqDev),
      student: {
        id: sid,
        name: stData.name || stData.fullName || sid,
        department: stData.department || "البرنامج العام — حاسبات وذكاء اصطناعي",
        academicYear: stData.academicYear || ""
      }
    });
  }

  // 0. إعدادات التخزين (Google Drive Bridge) وحالة AI
  if (path === "/api/lms/settings/storage" && request.method === "GET") {
    const caller = await getAuthUser(request, env);
    if (!isStaff(caller)) return jsonRes({ error: "Unauthorized" }, 403);
    const cfg = await getStorageConfig(env);
    return jsonRes({ ok: true, ...cfg });
  }

  if (path === "/api/lms/settings/storage" && request.method === "POST") {
    const caller = await getAuthUser(request, env);
    if (!caller || caller.isAnonymous || caller.role !== "admin") {
      return jsonRes({ error: "Admin only: College Cloud Storage is managed by Super Admin." }, 403);
    }
    const body = await request.json().catch(() => ({}));
    const url = String(body.gdriveBridgeUrl || "").trim();
    if (url && !/^https:\/\/script\.google\.com\/macros\/s\//i.test(url)) {
      return jsonRes({ error: "Please enter a valid Google Apps Script Web App URL (https://script.google.com/macros/s/...)." }, 400);
    }
    await env.DB.prepare(
      "INSERT INTO docs (col, id, data, updated_at) VALUES ('lms_settings', 'storage', ?, ?) ON CONFLICT(col, id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at"
    ).bind(JSON.stringify({ gdriveBridgeUrl: url, updatedBy: caller.email || caller.uid }), Date.now()).run();
    return jsonRes({ ok: true, gdriveBridgeUrl: url });
  }

  // 0.5 استخراج كويز كامل تلقائياً من صورة (AI Vision — Gemini 2.5 Flash)
  if (path === "/api/lms/quizzes/extract-image" && request.method === "POST") {
    const caller = await getAuthUser(request, env);
    if (!isStaff(caller)) return jsonRes({ error: "Unauthorized" }, 403);
    const body = await request.json().catch(() => ({}));
    const imageBase64 = String(body.imageBase64 || "").replace(/^data:[^;]+;base64,/, "").trim();
    const mimeType = String(body.mimeType || "image/jpeg").trim();
    const autoSolve = body.autoSolve !== false;
    if (!imageBase64) return jsonRes({ error: "Please upload or paste an image first." }, 400);

    const apiKey = String(body.tempApiKey || env.GEMINI_API_KEY || "").trim();
    if (!apiKey) {
      return jsonRes({
        error: "AI Vision key is not configured yet on the server. Paste a free Google AI Studio key below or configure GEMINI_API_KEY on Cloudflare Worker.",
        needsApiKey: true
      }, 422);
    }

    const promptText = [
      "You are an expert university exam digitizer for a Faculty of Computers & Artificial Intelligence.",
      "Extract EVERY quiz/exam question visible in this image (support English, Arabic, math formulas, and code snippets accurately).",
      "For each question:",
      "- type: 'tf' if True/False (options must be ['True', 'False'] or ['صح', 'خطأ'] matching the image language), otherwise 'mcq'.",
      "- options: array of clean option strings without leading letters like 'A)' or '1.'.",
      autoSolve
        ? "- correctIndex: 0-based index of the correct option. If an answer is already circled/highlighted/checked/marked in the image, use that; otherwise SOLVE the question accurately and set correctIndex to the right answer."
        : "- correctIndex: 0-based index of the marked/highlighted answer in the image (default 0 if unmarked).",
      "- marks: numeric points if shown on the image, otherwise 1.",
      "Return ONLY valid JSON matching this exact structure (no markdown fences):",
      '{"quizTitle":"Suggested Quiz Title","questions":[{"text":"...","type":"mcq","options":["...","...","...","..."],"correctIndex":0,"marks":1}]}'
    ].join("\n");

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const gRes = await fetch(geminiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{
          parts: [
            { text: promptText },
            { inline_data: { mime_type: mimeType, data: imageBase64 } }
          ]
        }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: "application/json"
        }
      })
    });

    const gData = await gRes.json().catch(() => ({}));
    if (!gRes.ok) {
      const msg = gData?.error?.message || "AI Vision request failed";
      return jsonRes({ error: `AI Vision Error: ${msg}` }, 502);
    }

    const rawText = gData?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const cleaned = rawText.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
    const parsed = parseJsonSafe(cleaned, null);
    if (!parsed || !Array.isArray(parsed.questions) || parsed.questions.length === 0) {
      return jsonRes({ error: "Could not detect any readable questions in this image. Try a clearer crop." }, 422);
    }

    const questions = parsed.questions.map((q, idx) => {
      const isTf = q.type === "tf" || (Array.isArray(q.options) && q.options.length === 2 && /true|false|صح|خطأ/i.test(q.options.join(" ")));
      const opts = isTf
        ? (Array.isArray(q.options) && q.options.length === 2 ? q.options.map(String) : ["True", "False"])
        : (Array.isArray(q.options) && q.options.length >= 2 ? q.options.map(String) : ["Option 1", "Option 2", "Option 3", "Option 4"]);
      const cIdx = Math.max(0, Math.min(opts.length - 1, Number(q.correctIndex) || 0));
      return {
        id: `ai_q_${Date.now()}_${idx}`,
        type: isTf ? "tf" : "mcq",
        text: String(q.text || "").trim(),
        options: opts,
        correctIndex: cIdx,
        marks: Math.max(0.5, Number(q.marks) || 1)
      };
    }).filter((q) => q.text);

    return jsonRes({
      ok: true,
      quizTitle: String(parsed.quizTitle || "").trim(),
      questions
    });
  }

  // A. تنزيل / عرض ملف مرفوع مباشرة من D1
  if (path.match(/^\/api\/lms\/files\/[^/]+$/) && request.method === "GET") {
    const fileId = decodeURIComponent(path.split("/")[4]);
    const meta = await env.DB.prepare("SELECT * FROM course_files WHERE id = ?").bind(fileId).first();
    if (!meta) return jsonRes({ error: "File not found" }, 404);

    const chunksRes = await env.DB.prepare(
      "SELECT data_b64 FROM course_file_chunks WHERE file_id = ? ORDER BY chunk_index ASC"
    ).bind(fileId).all();
    const rows = chunksRes.results || [];

    const stream = new ReadableStream({
      start(controller) {
        try {
          for (const r of rows) controller.enqueue(decodeBase64Chunk(r.data_b64));
          controller.close();
        } catch (err) { controller.error(err); }
      }
    });

    const safeName = String(meta.file_name || "file").replace(/["\r\n]/g, "_");
    const encodedName = encodeURIComponent(meta.file_name || "file");
    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": meta.mime_type || "application/octet-stream",
        "Content-Disposition": `inline; filename="${safeName}"; filename*=UTF-8''${encodedName}`,
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, max-age=86400"
      }
    });
  }

  // B. رفع ملف مباشر من جهاز الدكتور (حتى 50 MB في D1 أو عبر Google Drive Bridge)
  if (path === "/api/lms/files/init" && request.method === "POST") {
    const caller = await getAuthUser(request, env);
    if (!isStaff(caller)) return jsonRes({ error: "Unauthorized" }, 403);
    const body = await request.json().catch(() => ({}));
    const sizeBytes = Number(body.sizeBytes) || 0;
    if (sizeBytes > 35 * 1024 * 1024) {
      return jsonRes({ error: "\u0627\u0644\u062d\u062f \u0627\u0644\u0623\u0642\u0635\u0649 \u0644\u062d\u062c\u0645 \u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0648\u0627\u062d\u062f \u0647\u0648 35 \u0645\u064a\u062c\u0627 (35 MB)." }, 413);
    }
    const id = makeId("file");
    await env.DB.prepare(
      "INSERT INTO course_files (id, course_id, file_name, mime_type, size_bytes, created_at) VALUES (?, ?, ?, ?, ?, ?)"
    ).bind(
      id,
      String(body.courseId || ""),
      String(body.fileName || "document.pdf"),
      String(body.mimeType || "application/octet-stream"),
      sizeBytes,
      Date.now()
    ).run();
    return jsonRes({ ok: true, fileId: id });
  }

  if (path.match(/^\/api\/lms\/files\/[^/]+\/chunk$/) && request.method === "POST") {
    const caller = await getAuthUser(request, env);
    if (!isStaff(caller)) return jsonRes({ error: "Unauthorized" }, 403);
    const fileId = decodeURIComponent(path.split("/")[4]);
    const body = await request.json().catch(() => ({}));
    const idx = Number(body.chunkIndex);
    const dataB64 = String(body.dataB64 || "");
    if (!Number.isInteger(idx) || idx < 0 || !dataB64) {
      return jsonRes({ error: "Invalid chunk payload" }, 400);
    }
    await env.DB.prepare(
      "INSERT OR REPLACE INTO course_file_chunks (file_id, chunk_index, data_b64) VALUES (?, ?, ?)"
    ).bind(fileId, idx, dataB64).run();
    return jsonRes({ ok: true });
  }

  // B2. رفع مباشر إلى Google Drive (عن طريق Apps Script Bridge)
  if (path === "/api/lms/files/gdrive-upload" && request.method === "POST") {
    const caller = await getAuthUser(request, env);
    if (!isStaff(caller)) return jsonRes({ error: "Unauthorized" }, 403);
    if (caller.role === "ta" && !(await hasAnyTADelegation(env, caller, "materials", ["edit"]))) return jsonRes({ error: "\u0631\u0641\u0639 \u0627\u0644\u0645\u0644\u0641\u0627\u062a \u064a\u062a\u0637\u0644\u0628 \u062a\u0641\u0648\u064a\u0636\u0627\u064b \u0646\u0634\u0637\u0627\u064b \u0645\u0646 \u0623\u0633\u062a\u0627\u0630 \u0627\u0644\u0645\u0642\u0631\u0631.", code: "TA_DELEGATION_REQUIRED" }, 403);
    const cfg = await getStorageConfig(env);
    if (!cfg.gdriveBridgeUrl) return jsonRes({ error: "\u0644\u0645 \u064a\u062a\u0645 \u062a\u0647\u064a\u0626\u0629 \u062e\u0627\u062f\u0645 \u0627\u0644\u0633\u062d\u0627\u0628\u0629 \u0627\u0644\u0623\u0643\u0627\u062f\u064a\u0645\u064a\u0629 \u0628\u0639\u062f." }, 400);

    const rawBuf = await request.arrayBuffer();
    const gRes = await fetch(cfg.gdriveBridgeUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: rawBuf
    });
    const text = await gRes.text();
    const parsed = parseJsonSafe(text, null);
    if (!parsed || !parsed.ok || !parsed.url) {
      return jsonRes({ error: parsed?.error || "\u062a\u0639\u0630\u0631 \u062d\u0641\u0638 \u0627\u0644\u0645\u0644\u0641 \u0641\u064a \u0627\u0644\u0633\u062d\u0627\u0628\u0629 \u0627\u0644\u0623\u0643\u0627\u062f\u064a\u0645\u064a\u0629\u060c \u062d\u0627\u0648\u0644 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649." }, 502);
    }
    return jsonRes({ ok: true, url: parsed.url });
  }

  // C. إدارة الأقسام الرئيسية للمقرر (Sections) — يدعم POST و PATCH معاً لتجنب أي CORS
  if (path.startsWith("/api/lms/sections/") && request.method === "GET") {
    const courseId = decodeURIComponent(path.slice("/api/lms/sections/".length)).trim();
    const sections = await ensureCourseSections(env, courseId);
    return jsonRes({ ok: true, sections });
  }

  if (path === "/api/lms/sections" && request.method === "POST") {
    const caller = await getAuthUser(request, env);
    if (!isStaff(caller)) return jsonRes({ error: "Unauthorized" }, 403);
    const body = await request.json().catch(() => ({}));
    const courseId = String(body.courseId || "").trim();
    const title = String(body.title || "").trim();
    if (!courseId || !title) return jsonRes({ error: "Course and section title are required" }, 400);
    if (!(await staffOwnsCourse(env, caller, courseId))) return jsonRes({ error: "Access denied: not your course" }, 403);
    const secChk = await requireTADelegation(env, courseId, caller, "materials", ["edit"]);
    if (!secChk.allowed) return jsonRes({ error: secChk.error, code: "TA_DELEGATION_REQUIRED" }, 403);

    const existing = await ensureCourseSections(env, courseId);
    const maxOrder = existing.reduce((m, s) => Math.max(m, Number(s.sort_order) || 0), 0);
    const id = makeId("sec");
    const sectionType = body.sectionType === "quizzes" ? "quizzes" : "custom";

    await env.DB.prepare(
      "INSERT INTO course_sections (id, course_id, title, section_type, sort_order, is_visible, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)"
    ).bind(id, courseId, title, sectionType, maxOrder + 1, Date.now()).run();

    await trackStaffActivity(env, caller, "DATA_WRITE", "course_sections", `Added section (${title}) to ${courseId}`, { writes: 1 }, request);
    return jsonRes({ ok: true, id });
  }

  const secUpdateMatch = path.match(/^\/api\/lms\/sections\/([^/]+)(?:\/update)?$/);
  if (secUpdateMatch && (request.method === "PATCH" || (request.method === "POST" && path.endsWith("/update")))) {
    const caller = await getAuthUser(request, env);
    if (!isStaff(caller)) return jsonRes({ error: "Unauthorized" }, 403);
    const secId = decodeURIComponent(secUpdateMatch[1]);
    const body = await request.json().catch(() => ({}));
    const row = await env.DB.prepare("SELECT * FROM course_sections WHERE id = ?").bind(secId).first();
    if (!row) return jsonRes({ error: "Section not found" }, 404);

    const newTitle = body.title !== undefined ? String(body.title).trim() || row.title : row.title;
    const newVis = body.isVisible !== undefined ? (body.isVisible ? 1 : 0) : row.is_visible;
    const newOrder = body.sortOrder !== undefined ? Number(body.sortOrder) : row.sort_order;

    await env.DB.prepare(
      "UPDATE course_sections SET title = ?, is_visible = ?, sort_order = ? WHERE id = ?"
    ).bind(newTitle, newVis, newOrder, secId).run();
    return jsonRes({ ok: true, isVisible: Boolean(newVis), title: newTitle });
  }

  if (path === "/api/lms/sections/reorder" && request.method === "POST") {
    const caller = await getAuthUser(request, env);
    if (!isStaff(caller)) return jsonRes({ error: "Unauthorized" }, 403);
    const body = await request.json().catch(() => ({}));
    const ids = Array.isArray(body.orderedIds) ? body.orderedIds : [];
    if (ids.length) {
      await env.DB.batch(
        ids.map((id, i) => env.DB.prepare("UPDATE course_sections SET sort_order = ? WHERE id = ?").bind(i + 1, String(id)))
      );
    }
    return jsonRes({ ok: true });
  }

  if (path.match(/^\/api\/lms\/sections\/[^/]+$/) && request.method === "DELETE") {
    const caller = await getAuthUser(request, env);
    if (!isStaff(caller)) return jsonRes({ error: "Unauthorized" }, 403);
    const secId = decodeURIComponent(path.split("/")[4]);
    const sRow = await env.DB.prepare("SELECT course_id FROM course_sections WHERE id = ?").bind(secId).first();
    if (sRow && !(await staffOwnsCourse(env, caller, sRow.course_id))) return jsonRes({ error: "Access denied: not your course" }, 403);
    if (sRow) { const sdChk = await requireTADelegation(env, sRow.course_id, caller, "materials", ["edit"]); if (!sdChk.allowed) return jsonRes({ error: sdChk.error, code: "TA_DELEGATION_REQUIRED" }, 403); }
    const mats = await env.DB.prepare("SELECT id, file_id FROM course_materials WHERE section_id = ?").bind(secId).all();
    const stmts = [
      env.DB.prepare("DELETE FROM course_materials WHERE section_id = ?").bind(secId),
      env.DB.prepare("DELETE FROM course_sections WHERE id = ?").bind(secId)
    ];
    for (const m of mats.results || []) {
      if (m.file_id) {
        stmts.push(env.DB.prepare("DELETE FROM course_file_chunks WHERE file_id = ?").bind(m.file_id));
        stmts.push(env.DB.prepare("DELETE FROM course_files WHERE id = ?").bind(m.file_id));
      }
    }
    await env.DB.batch(stmts);
    return jsonRes({ ok: true });
  }

  // D. مقررات الدكتور
  if (path === "/api/lms/doctor/courses" && request.method === "GET") {
    const caller = await getAuthUser(request, env);
    if (!isStaff(caller)) return jsonRes({ error: "Unauthorized" }, 403);

    const [coursesRes, doctorsRes] = await Promise.all([
      env.DB.prepare("SELECT id, data FROM docs WHERE col = 'courses'").all(),
      env.DB.prepare("SELECT id, data FROM docs WHERE col = 'doctors'").all(),
    ]);

    const emailLow = String(caller.email || "").toLowerCase();
    const docEntry = (doctorsRes.results || [])
      .map((r) => ({ id: r.id, ...parseJsonSafe(r.data, {}) }))
      .find((d) => d.id === caller.uid || d.uid === caller.uid || String(d.email || "").toLowerCase() === emailLow);

    const allowedIds = new Set(Array.isArray(docEntry && docEntry.courses) ? docEntry.courses.map(String) : []);
    const allCourses = (coursesRes.results || []).map((r) => ({ id: r.id, ...parseJsonSafe(r.data, {}) }));
    const myCourses = caller.role === "admin"
      ? allCourses
      : allCourses.filter((c) =>
          allowedIds.has(String(c.id)) ||
          String(c.doctorId || "") === String(caller.uid || "") ||
          String(c.doctorEmail || "").toLowerCase() === emailLow ||
          (Array.isArray(c.tas) && c.tas.some((t) => String(t.uid || t.id || "") === String(caller.uid) || String(t.email || "").toLowerCase() === emailLow))
        );

    return jsonRes({
      ok: true,
      courses: myCourses.map((c) => ({
        id: String(c.id),
        courseCode: c.courseCode || String(c.id),
        courseName: c.courseName || c.name || String(c.id),
        doctorName: c.doctorName || (docEntry && docEntry.name) || caller.email
      }))
    });
  }

  // E. بوابة الطالب المجمّعة (Course Hub)
  if (path.startsWith("/api/student/hub/") && request.method === "GET") {
    const studentId = decodeURIComponent(path.slice("/api/student/hub/".length)).trim();
    if (!studentId) return jsonRes({ error: "Student ID is required" }, 400);

    // Fast-fail on unknown student ID (1 indexed row read instead of scanning shared tables!)
    const studentRow = await env.DB.prepare("SELECT id, data FROM docs WHERE col = 'students' AND id = ?").bind(studentId).first();
    if (!studentRow) {
      return jsonRes({ error: "Student ID not found in the registry. Please contact Student Affairs." }, 404);
    }

    const [shared, recordsRes, subsRes] = await Promise.all([
      getSharedHubSnapshot(env),
      ensureLmsAttendanceIdx(env).then(() => env.DB.prepare("SELECT id, data FROM attendance_idx WHERE student_id = ?").bind(studentId).all()),
      env.DB.prepare("SELECT * FROM quiz_submissions WHERE student_id = ?").bind(studentId).all(),
    ]);
    const { coursesRes, sessionsRes, gradesRes, sectionsRes, materialsRes, quizzesRes, annsRes } = shared;

    // قفل صارم على السيرفر: رقم جامعي واحد = جهاز واحد فقط، وجهاز واحد = رقم جامعي واحد فقط
    const reqUrl = new URL(request.url);
    const reqDeviceId = String(reqUrl.searchParams.get("deviceId") || request.headers.get("x-device-id") || "").trim();
    if (reqDeviceId) {
      const [byStudent, byDevice] = await Promise.all([
        env.DB.prepare("SELECT student_id, device_id FROM student_device_locks WHERE student_id = ?").bind(studentId).first(),
        env.DB.prepare("SELECT student_id, device_id FROM student_device_locks WHERE device_id = ?").bind(reqDeviceId).first()
      ]);
      if (byStudent && byStudent.device_id !== reqDeviceId) {
        return jsonRes({
          error: "هذا الرقم الجامعي مربوط ومقفول بالفعل على موبايل آخر. لا يمكن فتح الحساب من جهازين — تواصل مع إدارة الكلية أو الدكتور لفك القفل.",
          code: "STUDENT_BOUND_OTHER_DEVICE"
        }, 403);
      }
      if (byDevice && byDevice.student_id !== studentId) {
        return jsonRes({
          error: "هذا الموبايل مربوط بالفعل برقم جامعي آخر (" + byDevice.student_id + "). لا يمكن تسجيل دخول أكثر من طالب من نفس الجهاز.",
          code: "DEVICE_BOUND_OTHER_STUDENT"
        }, 403);
      }
      if (!byStudent && !byDevice) {
        const devName = String(reqUrl.searchParams.get("deviceName") || request.headers.get("User-Agent") || "").slice(0, 120);
        await env.DB.prepare(
          "INSERT OR IGNORE INTO student_device_locks (student_id, device_id, device_name, bound_at) VALUES (?, ?, ?, ?)"
        ).bind(studentId, reqDeviceId, devName, Date.now()).run();
      }
    }


    const stData = parseJsonSafe(studentRow.data, {});
    const enrolledSet = new Set([
      ...(Array.isArray(stData.enrolledCourses) ? stData.enrolledCourses : []),
      ...(Array.isArray(stData.courses) ? stData.courses : []),
      ...(Array.isArray(stData.courseIds) ? stData.courseIds : []),
    ].map((x) => String(x).trim()));

    const allCourses = (coursesRes.results || []).map((r) => ({ id: r.id, ...parseJsonSafe(r.data, {}) }));
    const studentCourses = allCourses.filter((c) => {
      if (enrolledSet.has(String(c.id)) || (c.courseCode && enrolledSet.has(String(c.courseCode)))) return true;
      if (Array.isArray(c.students) && c.students.map(String).includes(studentId)) return true;
      return false;
    });

    const allSessions = (sessionsRes.results || [])
      .map((r) => ({ id: r.id, ...parseJsonSafe(r.data, {}) }))
      .filter((s) => s.status !== "deleted");

    const studentRecords = (recordsRes.results || [])
      .map((r) => ({ id: r.id, ...parseJsonSafe(r.data, {}) }))
      .filter((rec) => String(rec.studentId || rec.student_id || "").trim() === studentId);

    const recordBySession = new Map();
    for (const rec of studentRecords) {
      if (rec.sessionId) recordBySession.set(rec.sessionId, rec);
    }

    const gradesByCourse = new Map((gradesRes.results || []).map((r) => [r.id, parseJsonSafe(r.data, {})]));
    const allSections = sectionsRes.results || [];
    const allMaterials = materialsRes.results || [];
    const allQuizzes = quizzesRes.results || [];
    const allAnnouncements = (annsRes && annsRes.results) || [];
    const subByQuiz = new Map((subsRes.results || []).map((s) => [s.quiz_id, s]));
    const nowMs = Date.now();
    const origin = new URL(request.url).origin;

    const coursesPayload = studentCourses.map((c) => {
      const cid = String(c.id);
      const cCode = String(c.courseCode || "");

      const cSessions = allSessions
        .filter((s) => String(s.courseId || "") === cid || (cCode && String(s.courseCode || "") === cCode))
        .sort((a, b) => {
          const ta = (a.startTime && a.startTime.seconds ? a.startTime.seconds * 1000 : 0);
          const tb = (b.startTime && b.startTime.seconds ? b.startTime.seconds * 1000 : 0);
          return tb - ta;
        });

      const history = cSessions.map((s) => {
        const rec = recordBySession.get(s.id);
        const present = Boolean(rec && String(rec.status || "Present").toLowerCase() !== "absent");
        const startMs = s.startTime && s.startTime.seconds ? s.startTime.seconds * 1000 : 0;
        return {
          sessionId: s.id,
          type: s.sessionType === "section" || s.hostRole === "ta" ? "section" : "lecture",
          number: s.lectureNumber || s.sectionNumber || 1,
          date: s.startedAtDate || (startMs ? new Date(startMs).toLocaleDateString("en-GB") : "—"),
          status: present ? "present" : "absent",
          isOpen: !(s.finalized || s.status === "closed"),
        };
      });

      const activeSession = history.find((h) => h.isOpen) || null;
      const attendedCount = history.filter((h) => h.status === "present").length;
      const totalSessions = history.length;
      const percentage = totalSessions > 0 ? Math.round((attendedCount / totalSessions) * 100) : 100;

      let cSections = allSections.filter((s) => String(s.course_id) === cid);
      if (cSections.length === 0) {
        cSections = [
          { id: `sec_${cid}_general`, title: "General", section_type: "general", sort_order: 1, is_visible: 1 },
          { id: `sec_${cid}_lectures`, title: "Lectures", section_type: "lectures", sort_order: 2, is_visible: 1 },
          { id: `sec_${cid}_sheets`, title: "Sheets", section_type: "sheets", sort_order: 3, is_visible: 1 },
          { id: `sec_${cid}_assignments`, title: "Assignments", section_type: "assignments", sort_order: 4, is_visible: 1 },
          { id: `sec_${cid}_quizzes`, title: "Online Quizzes", section_type: "quizzes", sort_order: 5, is_visible: 1 },
        ];
      }
      const visibleSections = cSections
        .filter((s) => s.is_visible !== 0)
        .map((s) => ({
          id: s.id,
          title: s.title,
          sectionType: s.section_type || "custom",
          sortOrder: s.sort_order || 0,
        }));

      const nowReleaseMs = Date.now();
      const materials = allMaterials
        .filter((m) => String(m.course_id) === cid && (!m.publish_at || Number(m.publish_at) <= nowReleaseMs))
        .map((m) => ({
          id: m.id,
          sectionId: m.section_id || "",
          title: m.title,
          description: m.description || "",
          fileUrl: m.file_id ? `/api/lms/files/${encodeURIComponent(m.file_id)}` : String(m.file_url || "").replace(/^https?:\/\/[^/]*workers\.dev(?=\/api\/)/i, ""),
          fileType: m.file_type || "pdf",
          lectureNumber: m.lecture_number || 0,
          createdAt: Number(m.publish_at) > 0 ? Number(m.publish_at) : m.created_at,
          updatedAt: Number(m.updated_at) || 0,
        }));

      const quizzes = allQuizzes
        .filter((q) => String(q.course_id) === cid)
        .map((q) => {
          const settings = parseJsonSafe(q.settings_json, {});
          const questions = parseJsonSafe(q.questions_json, []);
          const sub = subByQuiz.get(q.id);
          let status = "active";
          if (sub) status = "submitted";
          else if (q.starts_at && nowMs < q.starts_at) status = "upcoming";
          else if (q.ends_at && nowMs > q.ends_at) status = "ended";

          const canSeeScore = Boolean(settings.showScoreImmediately || settings.resultsReleased);
          const qCount = settings.questionBankCount > 0 ? Math.min(settings.questionBankCount, questions.length) : questions.length;
          return {
            id: q.id,
            title: q.title,
            description: q.description || "",
            questionsCount: qCount,
            totalMarks: q.total_marks,
            durationMinutes: q.duration_minutes,
            startsAt: q.starts_at || 0,
            endsAt: q.ends_at || 0,
            status,
            rules: {
              requiresCode: Boolean(settings.accessCode),
              oneQuestionMode: Boolean(settings.oneQuestionMode),
              preventBacktrack: Boolean(settings.preventBacktrack),
              secondsPerQuestion: Number(settings.secondsPerQuestion) || 0,
              requireFullscreen: Boolean(settings.requireFullscreen),
              maxTabSwitches: Number(settings.maxTabSwitches) || 0,
              preventCopy: settings.preventCopy !== false,
              showWatermark: settings.showWatermark !== false,
              deviceLock: settings.deviceLock !== false,
              requireGeofence: Boolean(settings.requireGeofence),
              requireAttendance: Boolean(settings.requireAttendance),
            },
            submission: sub
              ? {
                  submittedAt: sub.submitted_at,
                  score: canSeeScore ? sub.score : null,
                  totalMarks: sub.total_marks,
                  showScore: canSeeScore,
                  tabSwitches: sub.tab_switches || 0,
                }
              : null,
          };
        });

      // MUC_GRADES_PENDING_V1: Return every course column for THIS student only (graded, pending soon, or absent)
      const gradeItems = [];
      const gDoc = gradesByCourse.get(cid);
      if (gDoc && Array.isArray(gDoc.columns)) {
        const stScores = (gDoc.scores && gDoc.scores[studentId]) || {};
        const hiddenQuizIds = new Set(quizzes.filter((q) => q.submission && !q.submission.showScore).map((q) => q.id));
        for (const col of gDoc.columns) {
          if (!col || !col.id) continue;
          if (col.quizId && hiddenQuizIds.has(col.quizId)) {
            gradeItems.push({
              label: col.title || col.id,
              value: "",
              max: col.max ? Number(col.max) : null,
              status: "pending",
              quizId: col.quizId || "",
            });
            continue;
          }
          const rawVal = stScores[col.id];
          const strVal = rawVal !== undefined && rawVal !== null ? String(rawVal).trim() : "";
          if (strVal === "") {
            gradeItems.push({
              label: col.title || col.id,
              value: "",
              max: col.max ? Number(col.max) : null,
              status: "pending",
              quizId: col.quizId || "",
            });
          } else if (/^(absent|abs|غائب|غ)$/i.test(strVal)) {
            gradeItems.push({
              label: col.title || col.id,
              value: "Absent",
              max: col.max ? Number(col.max) : null,
              status: "absent",
              quizId: col.quizId || "",
            });
          } else {
            gradeItems.push({
              label: col.title || col.id,
              value: col.max ? `${strVal} / ${col.max}` : strVal,
              rawScore: strVal,
              max: col.max ? Number(col.max) : null,
              status: "graded",
              quizId: col.quizId || "",
            });
          }
        }
        const bonusNum = Number(stScores._bonus);
        if (Number.isFinite(bonusNum) && bonusNum !== 0) {
          gradeItems.push({
            label: bonusNum > 0 ? "بونص / Bonus" : "خصم / Deduction",
            value: bonusNum > 0 ? `+${bonusNum}` : String(bonusNum),
            status: bonusNum > 0 ? "bonus" : "absent",
            quizId: "",
          });
        }
      }

      const showQuizzesTab = visibleSections.some((s) => s.sectionType === "quizzes") || quizzes.length > 0;

      return {
        id: cid,
        courseCode: c.courseCode || cid,
        courseName: c.courseName || c.name || cid,
        doctorName: c.doctorName || "Faculty Member",
        department: c.department || "",
        academicYear: c.academicYear || "",
        lectureDay: c.lectureDay || c.weeklyLectureDay || c.weeklyDay || c.day || c.scheduleDay || "",
        lectureHall: c.lectureHall || c.hall || c.room || c.roomNumber || "",
        lectureTime: c.lectureTime || c.time || c.scheduleTime || "",
        schedule: c.schedule || null,
        sections: visibleSections,
        showQuizzesTab,
        attendance: {
          attendedCount,
          totalSessions,
          absentCount: totalSessions - attendedCount,
          percentage,
          activeSession,
          history,
        },
        announcements: allAnnouncements.filter((a) => String(a.course_id) === cid).map((a) => ({
          id: a.id,
          title: a.title,
          body: a.body,
          priority: a.priority || "normal",
          doctorName: a.doctor_name || c.doctorName || "",
          createdAt: a.created_at
        })),
        materials,
        quizzes,
        grades: { items: gradeItems },
      };
    });

    return jsonRes({
      ok: true,
      serverTimeMs: nowMs,
      student: {
        id: studentId,
        name: stData.name || stData.fullName || studentId,
        department: stData.department || "General Program — CSAI",
        academicYear: stData.academicYear || "",
      },
      courses: coursesPayload,
    });
  }

  // F. إدارة ملفات المحاضرات (Materials)
  if (path.startsWith("/api/lms/materials/") && request.method === "GET") {
    const courseId = decodeURIComponent(path.slice("/api/lms/materials/".length)).trim();
    const origin = new URL(request.url).origin;
    const res = await env.DB.prepare(
      "SELECT * FROM course_materials WHERE course_id = ? ORDER BY lecture_number ASC, created_at DESC"
    ).bind(courseId).all();
    const list = (res.results || []).map((m) => ({
      ...m,
      resolved_url: m.file_id ? `/api/lms/files/${encodeURIComponent(m.file_id)}` : String(m.file_url || "").replace(/^https?:\/\/[^/]*workers\.dev(?=\/api\/)/i, "")
    }));
    return jsonRes({ ok: true, materials: list });
  }

  if (path === "/api/lms/materials" && request.method === "POST") {
    const caller = await getAuthUser(request, env);
    if (!isStaff(caller)) return jsonRes({ error: "Unauthorized" }, 403);
    const body = await request.json().catch(() => ({}));
    const courseId = String(body.courseId || "").trim();
    const title = String(body.title || "").trim();
    const fileId = String(body.fileId || "").trim();
    const origin = new URL(request.url).origin;
    const fileUrl = fileId ? `/api/lms/files/${encodeURIComponent(fileId)}` : String(body.fileUrl || "").trim();
    const sectionId = String(body.sectionId || "").trim();
    if (!courseId || !title || !fileUrl) {
      return jsonRes({ error: "Course, title, and file or URL are required" }, 400);
    }
    if (!(await staffOwnsCourse(env, caller, courseId))) return jsonRes({ error: "Access denied: not your course" }, 403);
    const mChk = await requireTADelegation(env, courseId, caller, "materials", ["edit"]);
    if (!mChk.allowed) return jsonRes({ error: mChk.error, code: "TA_DELEGATION_REQUIRED" }, 403);

    const publishAt = Number(body.publishAt) > 0 ? Number(body.publishAt) : 0;
    const id = makeId("mat");
    await env.DB.prepare(
      "INSERT INTO course_materials (id, course_id, doctor_id, title, description, file_url, file_type, lecture_number, created_at, section_id, file_id, publish_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    ).bind(
      id,
      courseId,
      String(caller.uid || caller.email),
      title,
      String(body.description || "").trim(),
      fileUrl,
      String(body.fileType || "pdf"),
      Number(body.lectureNumber) || 0,
      Date.now(),
      sectionId,
      fileId,
      publishAt
    ).run();

    await trackStaffActivity(env, caller, "MATERIAL_ADD", "course_materials", `Uploaded (${title}) to ${courseId}`, { writes: 1 }, request);
    if (!publishAt || publishAt <= Date.now()) {
      bgPush(notifyCourseStudents(env, courseId, {
        title: "📄 ملف جديد في المقرر",
        body: `تم رفع: ${title}`,
        url: `/?go=material&courseId=${encodeURIComponent(courseId)}&matId=${encodeURIComponent(id)}`,
        tag: `mat-${id}`
      }));
    }
    return jsonRes({ ok: true, id, fileUrl });
  }

  // Edit uploaded material (title, description, section, or replace file/URL) -> marks updated_at for student badge!
  if (path.match(/^\/api\/lms\/materials\/[^/]+\/edit$/) && (request.method === "POST" || request.method === "PATCH")) {
    const caller = await getAuthUser(request, env);
    if (!isStaff(caller)) return jsonRes({ error: "Unauthorized" }, 403);
    const matId = decodeURIComponent(path.split("/")[4]).trim();
    const existing = await env.DB.prepare("SELECT * FROM course_materials WHERE id = ?").bind(matId).first();
    if (!existing) return jsonRes({ error: "Material not found" }, 404);
    if (!(await staffOwnsCourse(env, caller, existing.course_id))) {
      return jsonRes({ error: "Access denied: not your course" }, 403);
    }

    const body = await request.json().catch(() => ({}));
    const newTitle = String(body.title ?? existing.title).trim();
    if (!newTitle) return jsonRes({ error: "Title is required" }, 400);
    const newDesc = body.description !== undefined ? String(body.description).trim() : (existing.description || "");
    const newSecId = body.sectionId !== undefined ? String(body.sectionId).trim() : (existing.section_id || "");
    const origin = new URL(request.url).origin;

    let newFileId = existing.file_id || "";
    let newFileUrl = existing.file_url || "";
    let newFileType = existing.file_type || "pdf";
    const oldFileId = existing.file_id || "";

    if (body.fileId) {
      newFileId = String(body.fileId).trim();
      newFileUrl = `/api/lms/files/${encodeURIComponent(newFileId)}`;
      newFileType = String(body.fileType || newFileType);
    } else if (body.fileUrl && String(body.fileUrl).trim() !== existing.file_url) {
      newFileId = "";
      newFileUrl = String(body.fileUrl).trim();
      newFileType = String(body.fileType || newFileType);
    }

    await env.DB.prepare("ALTER TABLE course_materials ADD COLUMN updated_at INTEGER DEFAULT 0").run().catch(() => {});
    const nowMs = Date.now();
    await env.DB.prepare(
      "UPDATE course_materials SET title = ?, description = ?, section_id = ?, file_id = ?, file_url = ?, file_type = ?, updated_at = ? WHERE id = ?"
    ).bind(newTitle, newDesc, newSecId, newFileId, newFileUrl, newFileType, nowMs, matId).run();

    if (oldFileId && oldFileId !== newFileId) {
      await env.DB.batch([
        env.DB.prepare("DELETE FROM course_file_chunks WHERE file_id = ?").bind(oldFileId),
        env.DB.prepare("DELETE FROM course_files WHERE id = ?").bind(oldFileId),
      ]).catch(() => {});
    }

    await trackStaffActivity(env, caller, "MATERIAL_EDIT", "course_materials", `Updated (${newTitle})`, { writes: 1 }, request);
    return jsonRes({ ok: true, id: matId, title: newTitle, updatedAt: nowMs });
  }

  if (path.match(/^\/api\/lms\/materials\/[^/]+(\/schedule)?$/) && (request.method === "PATCH" || request.method === "POST")) {
    const caller = await getAuthUser(request, env);
    if (!isStaff(caller)) return jsonRes({ error: "Unauthorized" }, 403);
    const matId = decodeURIComponent(path.split("/")[4]).trim();
    const matRow = await env.DB.prepare("SELECT course_id FROM course_materials WHERE id = ?").bind(matId).first();
    if (!matRow) return jsonRes({ error: "Material not found" }, 404);
    if (!(await staffOwnsCourse(env, caller, matRow.course_id))) {
      return jsonRes({ error: "Access denied: not your course" }, 403);
    }
    const body = await request.json().catch(() => ({}));
    const publishAt = Number(body.publishAt) > 0 ? Number(body.publishAt) : 0;
    await env.DB.prepare("UPDATE course_materials SET publish_at = ? WHERE id = ?").bind(publishAt, matId).run();
    await trackStaffActivity(env, caller, "MATERIAL_SCHEDULE", "course_materials", `Updated schedule (${matId}) -> ${publishAt || "NOW"}`, { writes: 1 }, request);
    return jsonRes({ ok: true, id: matId, publishAt });
  }

  if (path.startsWith("/api/lms/materials/") && request.method === "DELETE") {
    const caller = await getAuthUser(request, env);
    if (!isStaff(caller)) return jsonRes({ error: "Unauthorized" }, 403);
    const id = decodeURIComponent(path.slice("/api/lms/materials/".length)).trim();
    const row = await env.DB.prepare("SELECT file_id, course_id FROM course_materials WHERE id = ?").bind(id).first();
    if (row && !(await staffOwnsCourse(env, caller, row.course_id))) return jsonRes({ error: "Access denied: not your course" }, 403);
    if (row) { const mdChk = await requireTADelegation(env, row.course_id, caller, "materials", ["edit"]); if (!mdChk.allowed) return jsonRes({ error: mdChk.error, code: "TA_DELEGATION_REQUIRED" }, 403); }
    const stmts = [env.DB.prepare("DELETE FROM course_materials WHERE id = ?").bind(id)];
    if (row && row.file_id) {
      stmts.push(env.DB.prepare("DELETE FROM course_file_chunks WHERE file_id = ?").bind(row.file_id));
      stmts.push(env.DB.prepare("DELETE FROM course_files WHERE id = ?").bind(row.file_id));
    }
    await env.DB.batch(stmts);
    await trackStaffActivity(env, caller, "MATERIAL_DELETE", "course_materials", `Deleted material (${id})`, { deletes: 1 }, request);
    return jsonRes({ ok: true });
  }

  // G. إدارة الكويزات + ربط تلقائي بالـ Gradebook
  if (path.startsWith("/api/lms/quizzes/manage/") && request.method === "GET") {
    const caller = await getAuthUser(request, env);
    if (!isStaff(caller)) return jsonRes({ error: "Unauthorized" }, 403);
    const courseId = decodeURIComponent(path.slice("/api/lms/quizzes/manage/".length)).trim();

    const [qRes, sRes] = await Promise.all([
      env.DB.prepare("SELECT * FROM quizzes WHERE course_id = ? ORDER BY created_at DESC").bind(courseId).all(),
      env.DB.prepare("SELECT * FROM quiz_submissions WHERE course_id = ? ORDER BY submitted_at DESC").bind(courseId).all(),
    ]);

    const subsByQuiz = new Map();
    for (const s of sRes.results || []) {
      if (!subsByQuiz.has(s.quiz_id)) subsByQuiz.set(s.quiz_id, []);
      const { meta } = extractSubAnswersAndMeta(s.answers_json);
      subsByQuiz.get(s.quiz_id).push({
        id: s.id,
        studentId: s.student_id,
        studentName: s.student_name,
        score: s.score,
        totalMarks: s.total_marks,
        tabSwitches: s.tab_switches,
        submittedAt: s.submitted_at,
        durationSeconds: meta.durationSeconds || 0,
        autoSubmitted: Boolean(meta.autoSubmitted),
        autoReason: meta.autoReason || "",
      });
    }

    const quizzes = (qRes.results || []).map((q) => ({
      id: q.id,
      courseId: q.course_id,
      title: q.title,
      description: q.description || "",
      questions: parseJsonSafe(q.questions_json, []),
      totalMarks: q.total_marks,
      durationMinutes: q.duration_minutes,
      startsAt: q.starts_at || 0,
      endsAt: q.ends_at || 0,
      isPublished: Boolean(q.is_published),
      settings: parseJsonSafe(q.settings_json, {}),
      createdAt: q.created_at,
      submissions: subsByQuiz.get(q.id) || [],
    }));

    return jsonRes({ ok: true, quizzes });
  }

  if (path === "/api/lms/quizzes" && request.method === "POST") {
    const caller = await getAuthUser(request, env);
    if (!isStaff(caller)) return jsonRes({ error: "Unauthorized" }, 403);
    const body = await request.json().catch(() => ({}));
    const courseId = String(body.courseId || "").trim();
    const title = String(body.title || "").trim();
    const questions = Array.isArray(body.questions) ? body.questions : [];
    if (!courseId || !title || questions.length === 0) {
      return jsonRes({ error: "Enter a quiz title and at least one question." }, 400);
    }
    if (!(await staffOwnsCourse(env, caller, courseId))) return jsonRes({ error: "Access denied: not your course" }, 403);

    const normalizedQuestions = questions.map((q, idx) => ({
      id: String(q.id || `q_${idx + 1}`),
      text: String(q.text || "").trim(),
      type: q.type === "tf" ? "tf" : "mcq",
      options: Array.isArray(q.options) ? q.options.map((o) => String(o)) : ["True", "False"],
      correctIndex: Number(q.correctIndex) || 0,
      marks: Math.max(0.5, Number(q.marks) || 1),
    }));

    const st = body.settings || {};
    const bankCount = Math.max(0, Number(st.questionBankCount) || 0);
    const effectiveQuestions = bankCount > 0 && bankCount < normalizedQuestions.length
      ? normalizedQuestions.slice(0, bankCount)
      : normalizedQuestions;
    const totalMarks = effectiveQuestions.reduce((acc, q) => acc + q.marks, 0);

    const id = body.id ? String(body.id) : makeId("quiz");
    const settings = {
      shuffleQuestions: st.shuffleQuestions !== false,
      shuffleOptions: st.shuffleOptions !== false,
      questionBankCount: bankCount,
      oneQuestionMode: Boolean(st.oneQuestionMode),
      preventBacktrack: Boolean(st.preventBacktrack),
      secondsPerQuestion: Math.max(0, Number(st.secondsPerQuestion) || 0),
      requireFullscreen: Boolean(st.requireFullscreen),
      maxTabSwitches: Math.max(0, Number(st.maxTabSwitches) || 0),
      preventCopy: st.preventCopy !== false,
      showWatermark: st.showWatermark !== false,
      deviceLock: st.deviceLock !== false,
      showScoreImmediately: Boolean(st.showScoreImmediately),
      resultsReleased: Boolean(st.resultsReleased),
      requireAttendance: Boolean(st.requireAttendance),
      requireGeofence: Boolean(st.requireGeofence),
      accessCode: String(st.accessCode || "").trim(),
    };

    await env.DB.prepare(`
      INSERT INTO quizzes (id, course_id, doctor_id, title, description, questions_json, total_marks, duration_minutes, starts_at, ends_at, is_published, settings_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        title = excluded.title,
        description = excluded.description,
        questions_json = excluded.questions_json,
        total_marks = excluded.total_marks,
        duration_minutes = excluded.duration_minutes,
        starts_at = excluded.starts_at,
        ends_at = excluded.ends_at,
        is_published = excluded.is_published,
        settings_json = excluded.settings_json
    `).bind(
      id,
      courseId,
      String(caller.uid || caller.email),
      title,
      String(body.description || "").trim(),
      JSON.stringify(normalizedQuestions),
      totalMarks,
      Math.max(1, Number(body.durationMinutes) || 15),
      Number(body.startsAt) || 0,
      Number(body.endsAt) || 0,
      body.isPublished ? 1 : 0,
      JSON.stringify(settings),
      Date.now()
    ).run();

    const gradeColId = await syncQuizColumnToGradebook(env, courseId, title, totalMarks, id);
    await trackStaffActivity(env, caller, "QUIZ_SAVE", "quizzes", `Saved quiz (${title}) + Gradebook col (${gradeColId})`, { writes: 2 }, request);
    if (body.isPublished) {
      bgPush(notifyCourseStudents(env, courseId, {
        title: "📝 اختبار إلكتروني جديد",
        body: `تم نشر اختبار: ${title}`,
        url: `/?go=quiz&courseId=${encodeURIComponent(courseId)}&quizId=${encodeURIComponent(id)}`,
        tag: `quiz-${id}`
      }));
    }
    return jsonRes({ ok: true, id, totalMarks, gradeColId });
  }

  if (path.match(/^\/api\/lms\/quizzes\/[^/]+\/publish$/) && request.method === "POST") {
    const caller = await getAuthUser(request, env);
    if (!isStaff(caller)) return jsonRes({ error: "Unauthorized" }, 403);
    const quizId = decodeURIComponent(path.split("/")[4]);
    const body = await request.json().catch(() => ({}));
    const row = await env.DB.prepare("SELECT course_id, settings_json FROM quizzes WHERE id = ?").bind(quizId).first();
    if (!row) return jsonRes({ error: "Quiz not found" }, 404);
    if (!(await staffOwnsCourse(env, caller, row.course_id))) {
      return jsonRes({ error: "Access denied: not your course" }, 403);
    }

    if (typeof body.isPublished === "boolean") {
      await env.DB.prepare("UPDATE quizzes SET is_published = ? WHERE id = ?").bind(body.isPublished ? 1 : 0, quizId).run();
    }
    if (typeof body.resultsReleased === "boolean") {
      const s = parseJsonSafe(row.settings_json, {});
      s.resultsReleased = body.resultsReleased;
      await env.DB.prepare("UPDATE quizzes SET settings_json = ? WHERE id = ?").bind(JSON.stringify(s), quizId).run();
    }
    if (body.isPublished === true) {
      const qInfo = await env.DB.prepare("SELECT course_id, title FROM quizzes WHERE id = ?").bind(quizId).first().catch(() => null);
      if (qInfo) bgPush(notifyCourseStudents(env, qInfo.course_id, { title: "📝 اختبار جديد متاح الآن", body: qInfo.title || "افتح بوابة الطالب لبدء الاختبار", url: `/?go=quiz&courseId=${encodeURIComponent(qInfo.course_id)}&quizId=${encodeURIComponent(quizId)}`, tag: `qpub-${quizId}` }));
    } else if (body.resultsReleased === true) {
      const qInfo = await env.DB.prepare("SELECT course_id, title FROM quizzes WHERE id = ?").bind(quizId).first().catch(() => null);
      if (qInfo) bgPush(notifyCourseStudents(env, qInfo.course_id, { title: "📊 ظهرت درجات الاختبار", body: `تم إعلان نتائج: ${qInfo.title || "الاختبار"}`, url: `/?go=grades&courseId=${encodeURIComponent(qInfo.course_id)}`, tag: `qres-${quizId}` }));
    }
    return jsonRes({ ok: true });
  }

  if (path.match(/^\/api\/lms\/quizzes\/[^/]+$/) && request.method === "DELETE") {
    const caller = await getAuthUser(request, env);
    if (!isStaff(caller)) return jsonRes({ error: "Unauthorized" }, 403);
    const quizId = decodeURIComponent(path.split("/")[4]);
    const qRow = await env.DB.prepare("SELECT course_id FROM quizzes WHERE id = ?").bind(quizId).first();
    if (qRow && !(await staffOwnsCourse(env, caller, qRow.course_id))) return jsonRes({ error: "Access denied: not your course" }, 403);
    if (qRow) { const qdChk = await requireTADelegation(env, qRow.course_id, caller, "quizzes", ["edit"]); if (!qdChk.allowed) return jsonRes({ error: qdChk.error, code: "TA_DELEGATION_REQUIRED" }, 403); }
    await env.DB.batch([
      env.DB.prepare("DELETE FROM quiz_attempts WHERE quiz_id = ?").bind(quizId),
      env.DB.prepare("DELETE FROM quiz_submissions WHERE quiz_id = ?").bind(quizId),
      env.DB.prepare("DELETE FROM quizzes WHERE id = ?").bind(quizId),
    ]);
    return jsonRes({ ok: true });
  }

  // H. بدء الكويز للطالب
  if (path.match(/^\/api\/lms\/quizzes\/[^/]+\/start$/) && request.method === "POST") {
    const quizId = decodeURIComponent(path.split("/")[4]);
    const body = await request.json().catch(() => ({}));
    const studentId = String(body.studentId || "").trim();
    const deviceId = String(body.deviceId || "").trim();
    if (!studentId) return jsonRes({ error: "Student ID is required" }, 400);

    const quiz = await env.DB.prepare("SELECT * FROM quizzes WHERE id = ?").bind(quizId).first();
    if (!quiz || !quiz.is_published) return jsonRes({ error: "This quiz is currently unavailable" }, 404);

    const nowMs = Date.now();
    if (quiz.starts_at && nowMs < quiz.starts_at) return jsonRes({ error: "This quiz has not opened yet" }, 403);
    if (quiz.ends_at && nowMs > quiz.ends_at) return jsonRes({ error: "This quiz has already closed" }, 403);

    const existingSub = await env.DB.prepare(
      "SELECT id FROM quiz_submissions WHERE quiz_id = ? AND student_id = ?"
    ).bind(quizId, studentId).first();
    if (existingSub) return jsonRes({ error: "You have already submitted this quiz" }, 409);

    const settings = parseJsonSafe(quiz.settings_json, {});
    if (settings.accessCode && String(body.accessCode || "").trim() !== String(settings.accessCode).trim()) {
      return jsonRes({ error: "Invalid quiz access code" }, 403);
    }

    if (settings.requireGeofence) {
      const exempt = await env.DB.prepare("SELECT student_id FROM geo_exemptions WHERE student_id = ?").bind(studentId).first();
      if (!exempt) {
        const lat = Number(body.lat), lng = Number(body.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
          return jsonRes({ error: "Instructor requires GPS verification inside May University campus" }, 403);
        }
        const dist = Math.round(haversineMeters(lat, lng, MUC_LAT, MUC_LNG));
        if (dist > MUC_RADIUS_M) {
          return jsonRes({ error: `Outside campus boundary (${dist}m) — on-campus only` }, 403);
        }
      }
    }

    if (settings.requireAttendance) {
      const recRes = await env.DB.prepare("SELECT data FROM docs WHERE col = 'attendance_records'").all();
      const cutoff = nowMs - 12 * 60 * 60 * 1000;
      const attendedToday = (recRes.results || []).some((r) => {
        const d = parseJsonSafe(r.data, {});
        if (String(d.studentId || "") !== studentId || String(d.courseId || "") !== String(quiz.course_id)) return false;
        const ts = (d.timestamp && d.timestamp.seconds ? d.timestamp.seconds * 1000 : 0) || Number(d.recordedAtMs) || 0;
        return ts === 0 || ts >= cutoff;
      });
      if (!attendedToday) return jsonRes({ error: "Instructor requires today's attendance check-in before starting" }, 403);
    }

    const allRawQuestions = parseJsonSafe(quiz.questions_json, []);
    const qById = new Map(allRawQuestions.map((q) => [q.id, q]));

    let attempt = await env.DB.prepare(
      "SELECT * FROM quiz_attempts WHERE quiz_id = ? AND student_id = ?"
    ).bind(quizId, studentId).first();

    let orderedSpec = null;
    let startedAtMs = nowMs;

    if (attempt) {
      if (settings.deviceLock !== false && attempt.device_id && deviceId && attempt.device_id !== deviceId) {
        return jsonRes({ error: "🔒 Attempt is locked to another device — cannot open on two devices" }, 403);
      }
      startedAtMs = attempt.started_at;
      orderedSpec = parseJsonSafe(attempt.question_order_json, null);
    } else {
      let pool = [...allRawQuestions];
      if (settings.shuffleQuestions !== false) pool = shuffleArr(pool);
      if (settings.questionBankCount > 0 && settings.questionBankCount < pool.length) pool = pool.slice(0, settings.questionBankCount);
      orderedSpec = pool.map((q) => {
        let optIndices = (q.options || []).map((_, idx) => idx);
        if (settings.shuffleOptions !== false && q.type !== "tf") optIndices = shuffleArr(optIndices);
        return { qid: q.id, optIndices };
      });
      await env.DB.prepare(
        "INSERT INTO quiz_attempts (id, quiz_id, student_id, device_id, question_order_json, started_at) VALUES (?, ?, ?, ?, ?, ?)"
      ).bind(makeId("qatt"), quizId, studentId, deviceId, JSON.stringify(orderedSpec), startedAtMs).run();
    }

    const totalDurationSec = Math.max(60, (Number(quiz.duration_minutes) || 15) * 60);
    let remainingSeconds = Math.max(0, totalDurationSec - Math.floor((nowMs - startedAtMs) / 1000));
    if (quiz.ends_at && quiz.ends_at > nowMs) {
      remainingSeconds = Math.min(remainingSeconds, Math.floor((quiz.ends_at - nowMs) / 1000));
    }

    const clientQuestions = (orderedSpec || []).map((spec) => {
      const q = qById.get(spec.qid);
      if (!q) return null;
      return { id: q.id, text: q.text, type: q.type, marks: q.marks, options: (spec.optIndices || []).map((idx) => ({ idx, text: q.options[idx] })) };
    }).filter(Boolean);

    return jsonRes({
      ok: true,
      serverTimeMs: nowMs,
      startedAtMs,
      remainingSeconds,
      quiz: {
        id: quiz.id,
        courseId: quiz.course_id,
        title: quiz.title,
        durationMinutes: quiz.duration_minutes,
        totalMarks: clientQuestions.reduce((a, q) => a + (Number(q.marks) || 1), 0),
        settings: {
          oneQuestionMode: Boolean(settings.oneQuestionMode),
          preventBacktrack: Boolean(settings.preventBacktrack),
          secondsPerQuestion: Number(settings.secondsPerQuestion) || 0,
          requireFullscreen: Boolean(settings.requireFullscreen),
          maxTabSwitches: Number(settings.maxTabSwitches) || 0,
          preventCopy: settings.preventCopy !== false,
          showWatermark: settings.showWatermark !== false,
          showScoreImmediately: Boolean(settings.showScoreImmediately),
        },
        questions: clientQuestions,
      },
    });
  }

  // I. تسليم وتصحيح الكويز + تسميع فوري في الـ Gradebook
  if (path.match(/^\/api\/lms\/quizzes\/[^/]+\/submit$/) && request.method === "POST") {
    const quizId = decodeURIComponent(path.split("/")[4]);
    const body = await request.json().catch(() => ({}));
    const studentId = String(body.studentId || "").trim();
    if (!studentId) return jsonRes({ error: "Student ID is required" }, 400);

    const quiz = await env.DB.prepare("SELECT * FROM quizzes WHERE id = ?").bind(quizId).first();
    if (!quiz) return jsonRes({ error: "Quiz not found" }, 404);

    const existingSub = await env.DB.prepare(
      "SELECT id FROM quiz_submissions WHERE quiz_id = ? AND student_id = ?"
    ).bind(quizId, studentId).first();
    if (existingSub) return jsonRes({ error: "Already submitted" }, 409);

    const attempt = await env.DB.prepare(
      "SELECT * FROM quiz_attempts WHERE quiz_id = ? AND student_id = ?"
    ).bind(quizId, studentId).first();

    const allQuestions = parseJsonSafe(quiz.questions_json, []);
    const qById = new Map(allQuestions.map((q) => [q.id, q]));
    const assignedSpec = attempt ? parseJsonSafe(attempt.question_order_json, null) : null;
    const gradedQuestions = assignedSpec ? assignedSpec.map((s) => qById.get(s.qid)).filter(Boolean) : allQuestions;

    const settings = parseJsonSafe(quiz.settings_json, {});
    const answers = body.answers && typeof body.answers === "object" ? body.answers : {};

    let score = 0, correctCount = 0, attemptTotalMarks = 0;
    for (const q of gradedQuestions) {
      const m = Number(q.marks) || 1;
      attemptTotalMarks += m;
      const chosen = answers[q.id];
      if (chosen !== undefined && chosen !== null && Number(chosen) === Number(q.correctIndex)) {
        score += m;
        correctCount++;
      }
    }

    const nowMs = Date.now();
    const durationSeconds = attempt ? Math.max(1, Math.round((nowMs - attempt.started_at) / 1000)) : 0;
    let studentName = String(body.studentName || "").trim();
    if (!studentName) {
      const sRow = await env.DB.prepare("SELECT data FROM docs WHERE col = 'students' AND id = ?").bind(studentId).first();
      if (sRow) studentName = parseJsonSafe(sRow.data, {}).name || studentId;
    }

    const storedPayload = {
      __v2: true,
      answers,
      meta: {
        durationSeconds,
        deviceId: String(body.deviceId || (attempt && attempt.device_id) || ""),
        autoSubmitted: Boolean(body.autoSubmitted),
        autoReason: String(body.autoReason || ""),
        violations: Array.isArray(body.violations) ? body.violations.slice(0, 30) : [],
      },
    };

    const finalTotal = attemptTotalMarks || quiz.total_marks;
    await env.DB.prepare(
      "INSERT INTO quiz_submissions (id, quiz_id, course_id, student_id, student_name, answers_json, score, total_marks, tab_switches, submitted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    ).bind(
      makeId("qsub"),
      quizId,
      quiz.course_id,
      studentId,
      studentName || studentId,
      JSON.stringify(storedPayload),
      score,
      finalTotal,
      Math.max(0, Number(body.tabSwitches) || 0),
      nowMs
    ).run();

    await syncStudentScoreToGradebook(env, quiz.course_id, quiz.title, finalTotal, quizId, studentId, score);

    const showScore = Boolean(settings.showScoreImmediately || settings.resultsReleased);
    return jsonRes({
      ok: true,
      showScore,
      score: showScore ? score : null,
      totalMarks: finalTotal,
      correctCount: showScore ? correctCount : null,
      totalQuestions: gradedQuestions.length,
    });
  }

  return null;
}
