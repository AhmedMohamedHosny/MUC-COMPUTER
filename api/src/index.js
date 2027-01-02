import { requireTADelegation, hasAnyTADelegation } from "./ta-delegation.js";
import { handleGeoProbe, evaluateAntiFakeGps } from "./geo-shield.js";
import { handlePushRoutes, notifyCourseGradesUpdated, notifyCourseStudents } from "./push-engine.js";
import { handleLmsRoutes, invalidateSharedHubCache } from "./lms-routes.js";
function buildCorsHeaders(request) {
  const origin = request ? (request.headers.get("Origin") || "") : "";
  const allowed =
    origin === "https://muc-csai-portal.pages.dev" ||
    origin === "https://muc-csai-student.pages.dev" ||
    /^https:\/\/[a-z0-9-]+\.muc-csai-(portal|student)\.pages\.dev$/i.test(origin) ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
  return {
    "Access-Control-Allow-Origin": allowed ? origin : "https://muc-csai-portal.pages.dev",
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS, PATCH",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Device-Id",
  };
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "https://muc-csai-portal.pages.dev",
  "Vary": "Origin",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS, PATCH",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Device-Id",
};

const PIN_WINDOW_MS = 10000;
const PULSE_WINDOW_MS = 2500;
const SUPER_ADMIN_EMAILS = ["csai.dean.admin@muc.edu.eg", "admin@muc.edu.eg"];

const PULSES = [
  { id: "green_triangle", color: "#16A34A", shape: "triangle", labelAr: "مثلث أخضر", labelEn: "Green Triangle" },
  { id: "blue_circle", color: "#2563EB", shape: "circle", labelAr: "دائرة زرقاء", labelEn: "Blue Circle" },
  { id: "yellow_star", color: "#EAB308", shape: "star", labelAr: "نجمة صفراء", labelEn: "Yellow Star" },
  { id: "red_square", color: "#DC2626", shape: "square", labelAr: "مربع أحمر", labelEn: "Red Square" },
  { id: "purple_diamond", color: "#9333EA", shape: "diamond", labelAr: "معين بنفسجي", labelEn: "Purple Diamond" },
  { id: "pink_heart", color: "#EC4899", shape: "heart", labelAr: "قلب وردي", labelEn: "Pink Heart" },
  { id: "cyan_hexagon", color: "#06B6D4", shape: "hexagon", labelAr: "سداسي سماوي", labelEn: "Cyan Hexagon" },
  { id: "orange_moon", color: "#F97316", shape: "moon", labelAr: "هلال برتقالي", labelEn: "Orange Crescent" },
  { id: "teal_pentagon", color: "#0D9488", shape: "pentagon", labelAr: "خماسي فيروزي", labelEn: "Teal Pentagon" },
  { id: "slate_shield", color: "#64748B", shape: "shield", labelAr: "درع رمادي", labelEn: "Gray Shield" }
];

const enc = new TextEncoder();

function jsonRes(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...CORS_HEADERS },
  });
}

function toBase64Url(bytes) {
  let str = "";
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) str += String.fromCharCode(arr[i]);
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str) {
  const pad = str.length % 4 === 0 ? "" : "=".repeat(4 - (str.length % 4));
  const bin = atob(str.replace(/-/g, "+").replace(/_/g, "/") + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function toHex(buf) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function randomHex(len = 16) {
  const arr = new Uint8Array(len);
  crypto.getRandomValues(arr);
  return toHex(arr);
}

async function hashPassword(password, saltHex = null) {
  const salt = saltHex || randomHex(16);
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: enc.encode(salt), iterations: 100000, hash: "SHA-256" },
    key,
    256
  );
  return `${salt}:${toHex(bits)}`;
}

async function verifyPassword(password, storedHash) {
  const [salt, expected] = String(storedHash || "").split(":");
  if (!salt || !expected) return false;
  const computed = await hashPassword(password, salt);
  return computed === storedHash;
}

async function hmacSha256(secret, message) {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(message)));
}

async function signJwt(payload, secret, expiresInSec = 60 * 60 * 24 * 14) {
  const header = toBase64Url(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const nowSec = Math.floor(Date.now() / 1000);
  const body = toBase64Url(enc.encode(JSON.stringify({ ...payload, iat: nowSec, exp: nowSec + expiresInSec })));
  const sig = toBase64Url(await hmacSha256(secret, `${header}.${body}`));
  return `${header}.${body}.${sig}`;
}

async function verifyJwt(token, secret) {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expectedSig = toBase64Url(await hmacSha256(secret, `${header}.${body}`));
  if (sig !== expectedSig) return null;
  try {
    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(body)));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

async function getAuthUser(request, env) {
  const authHeader = request.headers.get("Authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) return null;
  if (!env.JWT_SECRET) return null;
  const secret = env.JWT_SECRET;
  return await verifyJwt(token, secret);
}

function makeTimestampObj(ms = Date.now()) {
  return { __type: "timestamp", seconds: Math.floor(ms / 1000), nanoseconds: (ms % 1000) * 1e6 };
}

function getNestedValue(obj, path) {
  if (!obj || !path) return undefined;
  return path.split(".").reduce((acc, k) => (acc && acc[k] !== undefined ? acc[k] : undefined), obj);
}

function applyTransform(currentVal, val, nowMs) {
  if (val && typeof val === "object" && !Array.isArray(val)) {
    if (val.__op === "serverTimestamp") return makeTimestampObj(nowMs);
    if (val.__op === "deleteField") return "__DELETE_FIELD__";
    if (val.__op === "increment") return (Number(currentVal) || 0) + (Number(val.delta) || 0);
    if (val.__op === "arrayUnion") {
      const base = Array.isArray(currentVal) ? [...currentVal] : [];
      for (const item of val.elements || []) {
        const serialized = JSON.stringify(item);
        if (!base.some((x) => JSON.stringify(x) === serialized)) base.push(item);
      }
      return base;
    }
    if (val.__op === "arrayRemove") {
      const base = Array.isArray(currentVal) ? [...currentVal] : [];
      const toRemove = new Set((val.elements || []).map((x) => JSON.stringify(x)));
      return base.filter((x) => !toRemove.has(JSON.stringify(x)));
    }
    if (val.__type === "timestamp") return val;

    const out = {};
    for (const [k, v] of Object.entries(val)) {
      const res = applyTransform(currentVal && typeof currentVal === "object" ? currentVal[k] : undefined, v, nowMs);
      if (res !== "__DELETE_FIELD__") out[k] = res;
    }
    return out;
  }
  return val;
}

function deepMergeDoc(target, patch, nowMs) {
  const result = target && typeof target === "object" && !Array.isArray(target) ? { ...target } : {};
  for (const [key, rawVal] of Object.entries(patch || {})) {
    if (key.includes(".")) {
      const parts = key.split(".");
      let curr = result;
      for (let i = 0; i < parts.length - 1; i++) {
        const p = parts[i];
        if (!curr[p] || typeof curr[p] !== "object" || Array.isArray(curr[p])) curr[p] = {};
        else curr[p] = { ...curr[p] };
        curr = curr[p];
      }
      const leaf = parts[parts.length - 1];
      const nextVal = applyTransform(curr[leaf], rawVal, nowMs);
      if (nextVal === "__DELETE_FIELD__") delete curr[leaf];
      else curr[leaf] = nextVal;
    } else if (
      rawVal &&
      typeof rawVal === "object" &&
      !Array.isArray(rawVal) &&
      !rawVal.__op &&
      !rawVal.__type
    ) {
      result[key] = deepMergeDoc(result[key], rawVal, nowMs);
    } else {
      const nextVal = applyTransform(result[key], rawVal, nowMs);
      if (nextVal === "__DELETE_FIELD__") delete result[key];
      else result[key] = nextVal;
    }
  }
  return result;
}

function normalizeComparable(v) {
  if (v && typeof v === "object" && v.__type === "timestamp") return v.seconds * 1000;
  return v;
}

function matchesFilter(docId, data, f) {
  const left = f.field === "__name__" ? docId : getNestedValue(data, f.field);
  const cLeft = normalizeComparable(left);
  const cRight = normalizeComparable(f.value);

  switch (f.op) {
    case "==": return cLeft === cRight;
    case "!=": return cLeft !== cRight;
    case ">": return cLeft > cRight;
    case ">=": return cLeft >= cRight;
    case "<": return cLeft < cRight;
    case "<=": return cLeft <= cRight;
    case "in": return Array.isArray(f.value) && f.value.includes(left);
    case "not-in": return Array.isArray(f.value) && !f.value.includes(left);
    case "array-contains": return Array.isArray(left) && left.includes(f.value);
    case "array-contains-any": return Array.isArray(left) && Array.isArray(f.value) && f.value.some((v) => left.includes(v));
    default: return true;
  }
}

function haversineMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function computePinForSlot(secret, slot) {
  const bytes = await hmacSha256(secret, `pin:${slot}`);
  const num = ((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0;
  return String(num % 1000000).padStart(6, "0");
}

async function computePulseForSlot(secret, slot) {
  const bytes = await hmacSha256(secret, `pulse:${slot}`);
  return PULSES[bytes[0] % PULSES.length];
}

const RL_MAX_FAILS = 3;
const RL_WINDOW_MS = 3 * 60 * 1000;
const RL_LOCK_MS = 5 * 60 * 1000;


// MUC_LOGIN_RL_V1: Brute-force protection (5 fails / 5 min -> 5 min lockout) + Staff Query Throttle
const LOGIN_RL_MAX = 5;
const LOGIN_RL_WIN_MS = 5 * 60 * 1000;
const LOGIN_RL_LOCK_MS = 5 * 60 * 1000;
const _staffQueryBuckets = new Map();

function getClientIp(request) {
  return String(
    request.headers.get("cf-connecting-ip") ||
    (request.headers.get("x-forwarded-for") || "").split(",")[0] ||
    "unknown"
  ).trim().slice(0, 64);
}

async function checkLoginThrottle(env, keys, nowMs) {
  let maxLock = 0;
  for (const k of keys) {
    if (!k) continue;
    try {
      const row = await env.DB.prepare("SELECT locked_until FROM checkin_rate_limits WHERE key_id = ?").bind(k).first();
      if (row && Number(row.locked_until) > maxLock) maxLock = Number(row.locked_until);
    } catch {}
  }
  if (maxLock > nowMs) {
    return { locked: true, retryAfterSec: Math.ceil((maxLock - nowMs) / 1000) };
  }
  return { locked: false, retryAfterSec: 0 };
}

async function recordLoginFailure(env, keys, nowMs) {
  let remaining = LOGIN_RL_MAX;
  let lockedSec = 0;
  for (const k of keys) {
    if (!k) continue;
    try {
      const row = await env.DB.prepare("SELECT fail_count, first_fail_at FROM checkin_rate_limits WHERE key_id = ?").bind(k).first();
      let fails = 1;
      let firstAt = nowMs;
      if (row && (nowMs - Number(row.first_fail_at || 0)) <= LOGIN_RL_WIN_MS) {
        fails = Number(row.fail_count || 0) + 1;
        firstAt = Number(row.first_fail_at || nowMs);
      }
      if (fails >= LOGIN_RL_MAX) {
        const lockTo = nowMs + LOGIN_RL_LOCK_MS;
        await env.DB.prepare("INSERT OR REPLACE INTO checkin_rate_limits (key_id, fail_count, first_fail_at, locked_until) VALUES (?, 0, ?, ?)").bind(k, nowMs, lockTo).run();
        remaining = 0;
        lockedSec = Math.ceil(LOGIN_RL_LOCK_MS / 1000);
      } else {
        await env.DB.prepare("INSERT OR REPLACE INTO checkin_rate_limits (key_id, fail_count, first_fail_at, locked_until) VALUES (?, ?, ?, 0)").bind(k, fails, firstAt).run();
        remaining = Math.min(remaining, LOGIN_RL_MAX - fails);
      }
    } catch {}
  }
  return { remaining, lockedSec };
}

async function clearLoginFailures(env, keys) {
  for (const k of keys) {
    if (!k) continue;
    try {
      await env.DB.prepare("DELETE FROM checkin_rate_limits WHERE key_id = ?").bind(k).run();
    } catch {}
  }
}

function checkStaffQueryBurst(user) {
  if (!user || user.role === "admin" || user.role === "coordinator") return false;
  const uid = String(user.uid || user.email || "staff");
  const now = Date.now();
  const prev = _staffQueryBuckets.get(uid) || { count: 0, start: now };
  if (now - prev.start > 60000) {
    _staffQueryBuckets.set(uid, { count: 1, start: now });
    return false;
  }
  prev.count += 1;
  _staffQueryBuckets.set(uid, prev);
  return prev.count > 75;
}

async function checkRateLimit(env, sid, dev, nowMs) {
  const keys = [];
  if (sid) keys.push("sid:" + sid);
  if (dev) keys.push("dev:" + dev);
  let maxLock = 0;
  for (const k of keys) {
    try {
      const row = await env.DB.prepare("SELECT locked_until FROM checkin_rate_limits WHERE key_id = ?").bind(k).first();
      if (row && Number(row.locked_until) > maxLock) maxLock = Number(row.locked_until);
    } catch {}
  }
  if (maxLock > nowMs) {
    return { locked: true, lockedUntilMs: maxLock, retryAfterSec: Math.ceil((maxLock - nowMs) / 1000) };
  }
  return { locked: false, lockedUntilMs: 0, retryAfterSec: 0 };
}

async function recordCheckinFail(env, sid, dev, nowMs) {
  const keys = [];
  if (sid) keys.push("sid:" + sid);
  if (dev) keys.push("dev:" + dev);
  let worstRemaining = RL_MAX_FAILS;
  let lockedUntilMs = 0;
  for (const k of keys) {
    try {
      const row = await env.DB.prepare("SELECT fail_count, first_fail_at, locked_until FROM checkin_rate_limits WHERE key_id = ?").bind(k).first();
      let fails = 1;
      let firstAt = nowMs;
      if (row && (nowMs - Number(row.first_fail_at || 0)) <= RL_WINDOW_MS) {
        fails = Number(row.fail_count || 0) + 1;
        firstAt = Number(row.first_fail_at || nowMs);
      }
      if (fails >= RL_MAX_FAILS) {
        const lockTo = nowMs + RL_LOCK_MS;
        await env.DB.prepare("INSERT OR REPLACE INTO checkin_rate_limits (key_id, fail_count, first_fail_at, locked_until) VALUES (?, 0, ?, ?)").bind(k, nowMs, lockTo).run();
        if (lockTo > lockedUntilMs) lockedUntilMs = lockTo;
        worstRemaining = 0;
      } else {
        await env.DB.prepare("INSERT OR REPLACE INTO checkin_rate_limits (key_id, fail_count, first_fail_at, locked_until) VALUES (?, ?, ?, 0)").bind(k, fails, firstAt).run();
        const rem = RL_MAX_FAILS - fails;
        if (rem < worstRemaining) worstRemaining = rem;
      }
    } catch {}
  }
  return { locked: lockedUntilMs > nowMs, lockedUntilMs, retryAfterSec: lockedUntilMs > nowMs ? Math.ceil((lockedUntilMs - nowMs) / 1000) : 0, remainingAttempts: worstRemaining };
}

async function clearCheckinFail(env, sid, dev) {
  const keys = [];
  if (sid) keys.push("sid:" + sid);
  if (dev) keys.push("dev:" + dev);
  for (const k of keys) {
    try { await env.DB.prepare("DELETE FROM checkin_rate_limits WHERE key_id = ?").bind(k).run(); } catch {}
  }
}

async function failCheckinResponse(env, jsonRes, sid, dev, baseMsg) {
  const r = await recordCheckinFail(env, sid, dev, Date.now());
  if (r.locked) {
    return jsonRes({
      error: "تم إيقاف محاولاتك مؤقتاً لمدة 5 دقائق بسبب تكرار الإدخال الخاطئ. حاول مرة أخرى بعد انتهاء المهلة.",
      lockedUntilMs: r.lockedUntilMs,
      retryAfterSec: r.retryAfterSec
    }, 429);
  }
  return jsonRes({
    error: baseMsg + " (متبقي " + r.remainingAttempts + " محاولة قبل الإيقاف المؤقت 5 دقائق)",
    remainingAttempts: r.remainingAttempts
  }, 400);
}



async function trackStaffActivity(env, user, action, col = "", details = "", delta = {}, request = null) {
  try {
    if (!user || user.isAnonymous) return;
    const nowMs = Date.now();
    const logins = Number(delta.logins) || 0;
    const reads = Number(delta.reads) || 0;
    const writes = Number(delta.writes) || 0;
    const deletes = Number(delta.deletes) || 0;
    const sessions = Number(delta.sessions) || 0;
    const country = (request && request.cf && request.cf.country) || "";

    await env.DB.prepare(`
      INSERT INTO staff_usage (uid, email, role, login_count, last_login_at, last_active_at, reads_count, writes_count, deletes_count, sessions_opened, last_ip_country)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(uid) DO UPDATE SET
        email = excluded.email,
        role = excluded.role,
        login_count = staff_usage.login_count + excluded.login_count,
        last_login_at = CASE WHEN excluded.last_login_at > 0 THEN excluded.last_login_at ELSE staff_usage.last_login_at END,
        last_active_at = excluded.last_active_at,
        reads_count = staff_usage.reads_count + excluded.reads_count,
        writes_count = staff_usage.writes_count + excluded.writes_count,
        deletes_count = staff_usage.deletes_count + excluded.deletes_count,
        sessions_opened = staff_usage.sessions_opened + excluded.sessions_opened,
        last_ip_country = CASE WHEN excluded.last_ip_country != '' THEN excluded.last_ip_country ELSE staff_usage.last_ip_country END
    `).bind(
      String(user.uid || user.email || "unknown"),
      String(user.email || ""),
      String(user.role || "doctor"),
      logins,
      logins > 0 ? nowMs : 0,
      nowMs,
      reads,
      writes,
      deletes,
      sessions,
      country
    ).run();

    if (action && action !== "POLL_READ") {
      await env.DB.prepare(
        "INSERT INTO staff_activity_logs (uid, email, role, action, collection, details, op_count, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
      ).bind(
        String(user.uid || ""),
        String(user.email || ""),
        String(user.role || "doctor"),
        String(action),
        String(col || ""),
        String(details || "").slice(0, 220),
        Math.max(1, reads + writes + deletes + logins + sessions),
        nowMs
      ).run();
    }
  } catch (e) {
    console.warn("Telemetry skipped:", e && e.message);
  }
}

// MUC_SECURITY_HARDENED_V2: Lock /api/docs/* strictly to authenticated Staff (admin/doctor/ta)

// =========================================================
// MUC_ENDURANCE_V10: Indexed Attendance Mirror Table (Zero Full-Table Scans)
// =========================================================
let _attIdxReady = false;
async function ensureAttendanceIdx(env) {
  if (_attIdxReady) return;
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
  } catch (e) {
    console.warn("ensureAttendanceIdx warning:", e && e.message);
  }
  _attIdxReady = true;
}

async function queryAttendanceIdxFast(env, filters, countOnly) {
  await ensureAttendanceIdx(env);
  const fList = Array.isArray(filters) ? filters : [];
  const colMap = { sessionId: "session_id", courseId: "course_id", studentId: "student_id", student_id: "student_id" };
  let sqlWhere = [];
  let binds = [];
  const remaining = [];

  for (const f of fList) {
    const dbCol = f && colMap[f.field];
    if (dbCol && f.op === "==" && f.value !== undefined && f.value !== null) {
      sqlWhere.push(`${dbCol} = ?`);
      binds.push(String(f.value));
    } else if (dbCol && f.op === "in" && Array.isArray(f.value) && f.value.length > 0 && f.value.length <= 50) {
      sqlWhere.push(`${dbCol} IN (${f.value.map(() => "?").join(",")})`);
      for (const v of f.value) binds.push(String(v));
    } else {
      remaining.push(f);
    }
  }

  if (sqlWhere.length === 0) return null; // fallback if no indexed filter present
  const whereClause = " WHERE " + sqlWhere.join(" AND ");

  if (countOnly && remaining.length === 0) {
    const cRow = await env.DB.prepare(`SELECT COUNT(*) AS cnt FROM attendance_idx${whereClause}`).bind(...binds).first();
    return { count: cRow ? Number(cRow.cnt || 0) : 0 };
  }

  const rows = await env.DB.prepare(`SELECT id, data FROM attendance_idx${whereClause}`).bind(...binds).all();
  const matched = [];
  for (const r of rows.results || []) {
    const parsed = JSON.parse(r.data);
    let ok = true;
    for (const f of remaining) {
      if (!matchesFilter(r.id, parsed, f)) { ok = false; break; }
    }
    if (ok) matched.push({ id: r.id, data: parsed });
  }
  return countOnly ? { count: matched.length } : { docs: matched };
}


// =========================================================
// MUC_ISOLATION_AND_OFFLINE_V154: Staff Course Isolation + Full Offline QR Attendance Engine
// =========================================================
async function getAllowedCourseIdsForStaff(env, user) {
  if (!user || user.isAnonymous) return new Set();
  if (user.role === "admin" || user.role === "coordinator") return "ALL";
  const uid = String(user.uid || "");
  const emailLow = String(user.email || "").toLowerCase();
  const [coursesRes, docRow] = await Promise.all([
    env.DB.prepare("SELECT id, data FROM docs WHERE col = 'courses'").all(),
    uid ? env.DB.prepare("SELECT data FROM docs WHERE col = 'doctors' AND id = ?").bind(uid).first().catch(() => null) : Promise.resolve(null),
  ]);
  const allowed = new Set();
  if (docRow && docRow.data) {
    try {
      const d = JSON.parse(docRow.data);
      if (Array.isArray(d.courses)) d.courses.forEach((c) => allowed.add(String(c)));
    } catch {}
  }
  for (const r of coursesRes.results || []) {
    try {
      const c = JSON.parse(r.data || "{}");
      const cid = String(r.id);
      const isDoc = String(c.doctorId || "") === uid || String(c.doctorEmail || "").toLowerCase() === emailLow;
      const isTa = Array.isArray(c.tas) && c.tas.some((t) => String(t.uid || t.id || "") === uid || String(t.email || "").toLowerCase() === emailLow);
      const isGroupTa = c.groupTAs && typeof c.groupTAs === "object" && Object.values(c.groupTAs).some((v) => String(v || "").toLowerCase() === emailLow || String(v || "") === uid);
      if (isDoc || isTa || isGroupTa) allowed.add(cid);
    } catch {}
  }
  return allowed;
}

async function assertWriteAllowed(env, user, op, allowedCourses) {
  if (!user || user.isAnonymous) return "Unauthorized";
  if (user.role === "admin" || user.role === "coordinator" || allowedCourses === "ALL") return null;

  const col = String(op.col || "");
  const id = String(op.id || "");
  const data = op.data || {};

  if (["lms_settings", "meta", "geo_exemptions"].includes(col)) {
    return `Admin only: cannot modify ${col}`;
  }
  if (col === "ta_permissions" || col.endsWith("/ta_permissions")) {
    if (user.role === "ta") return "Access denied: Teaching Assistants cannot create or modify delegations";
    const mPerm = col.match(/^courses\/([^/]+)\/ta_permissions$/);
    if (mPerm && !allowedCourses.has(mPerm[1])) return "Access denied: cannot manage delegations for another doctor's course";
    return null;
  }
  if (col === "student_warnings" || col.endsWith("/warnings")) {
    if (user.role === "ta") {
      const mWarn = col.match(/^courses\/([^/]+)\/warnings$/);
      const cid = (mWarn && mWarn[1]) || String(data.courseId || "");
      const chk = cid
        ? await requireTADelegation(env, cid, user, "warnings", ["issue", "edit"])
        : { allowed: await hasAnyTADelegation(env, user, "warnings", ["issue", "edit"]), error: "Active warnings delegation required" };
      if (!chk.allowed) return chk.error;
    }
    return null;
  }
  if (col === "doctors") {
    if (op.type === "delete") return "Admin only: cannot delete staff accounts";
    if (id === String(user.uid || "")) {
      if (data.role && data.role !== user.role) return "Cannot escalate role";
      return null;
    }
    const existing = await env.DB.prepare("SELECT data FROM docs WHERE col = 'doctors' AND id = ?").bind(id).first();
    if (existing) {
      const exObj = JSON.parse(existing.data || "{}");
      if (exObj.role && exObj.role !== "ta") return "Cannot modify another doctor or admin account";
    }
    if (data.role && data.role !== "ta") return "Doctors can only manage TA profiles";
    return null;
  }
  if (col === "students") {
    if (op.type === "delete") return "Admin only: cannot delete students";
    if (user.role === "ta") {
      const okStu = await hasAnyTADelegation(env, user, "students", ["edit"]);
      if (!okStu) return "Access denied: editing student records requires an active professor delegation";
    }
    return null;
  }
  if (col === "courses") {
    if (op.type === "delete") return "Admin only: cannot delete courses";
    if (user.role === "ta") return "Access denied: only the course professor or admin can modify course settings";
    if (allowedCourses.has(id)) return null;
    const existing = await env.DB.prepare("SELECT id FROM docs WHERE col = 'courses' AND id = ?").bind(id).first();
    if (!existing && user.role === "doctor" && String(data.doctorId || "") === String(user.uid || "")) {
      allowedCourses.add(id);
      return null;
    }
    return "Access denied: you can only modify your own assigned courses";
  }
  if (col === "course_grades") {
    if (!allowedCourses.has(id)) return "Access denied: cannot modify grades of another doctor's course";
    return null;
  }
  if (col === "attendance_sessions" || col === "attendance_records") {
    let targetCourseId = String(data.courseId || "");
    if (!targetCourseId) {
      const ex = await env.DB.prepare("SELECT data FROM docs WHERE col = ? AND id = ?").bind(col, id).first();
      if (ex && ex.data) {
        try { targetCourseId = String(JSON.parse(ex.data).courseId || ""); } catch {}
      }
    }
    if (targetCourseId && !allowedCourses.has(targetCourseId)) {
      return "Access denied: cannot modify attendance of another doctor's course";
    }
  }
  return null;
}

let _offAttReady = false;
async function ensureOfflineAttTables(env) {
  if (_offAttReady) return;
  try {
    await env.DB.batch([
      env.DB.prepare("CREATE TABLE IF NOT EXISTS offline_session_secrets (session_id TEXT PRIMARY KEY, course_id TEXT NOT NULL, course_name TEXT DEFAULT '', course_code TEXT DEFAULT '', lecture_number INTEGER NOT NULL DEFAULT 1, secret TEXT DEFAULT '', pin_history TEXT DEFAULT '[]', started_at INTEGER NOT NULL, created_at INTEGER NOT NULL)"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS offline_pending_tickets (id TEXT PRIMARY KEY, session_id TEXT DEFAULT '', course_id TEXT DEFAULT '', student_id TEXT NOT NULL, device_id TEXT NOT NULL, device_name TEXT DEFAULT '', token TEXT DEFAULT '', pin TEXT DEFAULT '', lec INTEGER NOT NULL DEFAULT 1, scanned_at INTEGER NOT NULL, lat REAL, lng REAL, created_at INTEGER NOT NULL)"),
      env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_off_tkt_sess ON offline_pending_tickets(session_id)"),
      env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_off_tkt_pin ON offline_pending_tickets(pin)")
    ]);
    await env.DB.prepare("ALTER TABLE offline_session_secrets ADD COLUMN pin_history TEXT DEFAULT '[]'").run().catch(() => {});
    await env.DB.prepare("ALTER TABLE offline_pending_tickets ADD COLUMN pin TEXT DEFAULT ''").run().catch(() => {});
  } catch (_) {}
  _offAttReady = true;
}

async function computeOfflineQrHex(secret, text) {
  const bytes = await hmacSha256(secret, text);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("").substring(0, 16);
}

async function verifyOfflineQrToken(secret, sessionId, lec, token, scannedAtMs) {
  const cleanTok = String(token || "").trim().toLowerCase();
  if (!secret || !cleanTok) return false;
  const baseSlot = Math.floor(Number(scannedAtMs || Date.now()) / 10000);
  for (let delta = -6; delta <= 6; delta++) {
    const expected = await computeOfflineQrHex(secret, `${sessionId}_${baseSlot + delta}_${lec}`);
    if (expected === cleanTok) return true;
  }
  return false;
}

function pinInSessionHistory(secRow, pin) {
  const cleanPin = String(pin || "").replace(/\D/g, "");
  if (cleanPin.length !== 6) return false;
  try {
    const arr = JSON.parse(secRow.pin_history || "[]");
    return Array.isArray(arr) && arr.map(String).includes(cleanPin);
  } catch {
    return false;
  }
}

async function findOfflineSessionForPin(env, pin, sessionIdHint = "") {
  const cleanPin = String(pin || "").replace(/\D/g, "");
  await ensureOfflineAttTables(env);

  if (sessionIdHint) {
    const byId = await env.DB.prepare("SELECT * FROM offline_session_secrets WHERE session_id = ?").bind(sessionIdHint).first();
    if (byId) return byId;
  }

  if (cleanPin.length === 6) {
    const pinDoc = await env.DB.prepare("SELECT data FROM docs WHERE col = 'attendance_pins' AND id = ?").bind(cleanPin).first();
    if (pinDoc && pinDoc.data) {
      try {
        const pd = JSON.parse(pinDoc.data);
        if (pd && pd.sessionId) {
          return {
            session_id: String(pd.sessionId),
            course_id: String(pd.courseId || ""),
            course_name: String(pd.courseName || ""),
            lecture_number: Number(pd.lectureNumber) || 1,
            secret: "",
            pin_history: JSON.stringify([cleanPin])
          };
        }
      } catch {}
    }

    const recentSecs = await env.DB.prepare("SELECT * FROM offline_session_secrets WHERE created_at >= ? ORDER BY created_at DESC LIMIT 80")
      .bind(Date.now() - 72 * 3600 * 1000).all();
    for (const row of recentSecs.results || []) {
      if (pinInSessionHistory(row, cleanPin)) return row;
    }

    const recentSessDocs = await env.DB.prepare("SELECT id, data FROM docs WHERE col = 'attendance_sessions' ORDER BY updated_at DESC LIMIT 60").all();
    for (const r of recentSessDocs.results || []) {
      try {
        const sd = JSON.parse(r.data || "{}");
        const hist = Array.isArray(sd.pinHistory) ? sd.pinHistory.map(String) : [];
        if (String(sd.activePinCode || "") === cleanPin || hist.includes(cleanPin)) {
          return {
            session_id: String(sd.sessionId || r.id),
            course_id: String(sd.courseId || ""),
            course_name: String(sd.courseName || ""),
            lecture_number: Number(sd.lectureNumber) || 1,
            secret: "",
            pin_history: JSON.stringify([...new Set([...hist, cleanPin])])
          };
        }
      } catch {}
    }
  }
  return null;
}

async function finalizeOfflineTicket(env, secRow, tkt) {
  const cleanPin = String(tkt.pin || "").replace(/\D/g, "");
  const byPin = pinInSessionHistory(secRow, cleanPin);
  const byTok = !byPin && secRow.secret && tkt.token
    ? await verifyOfflineQrToken(secRow.secret, secRow.session_id, tkt.lec || secRow.lecture_number || 1, tkt.token, tkt.scanned_at)
    : false;
  const byLegacyOffTok = !byPin && !byTok && String(tkt.token || "").startsWith("OFF_") && String(tkt.session_id || "") === String(secRow.session_id || "");

  if (!byPin && !byTok && !byLegacyOffTok) return { ok: false, reason: "INVALID_TOKEN" };

  const cleanSid = String(tkt.student_id || "").trim();
  const sessId = String(secRow.session_id || tkt.session_id || "").trim();
  const recId = `${sessId}_${cleanSid}`;
  const existingRec = await env.DB.prepare("SELECT id FROM docs WHERE col = 'attendance_records' AND id = ?").bind(recId).first();
  if (existingRec) {
    return { ok: true, alreadyRecorded: true, recordId: recId, sessionId: sessId, courseId: secRow.course_id || tkt.course_id || "", courseName: secRow.course_name || "" };
  }

  const stdRow = await env.DB.prepare("SELECT data FROM docs WHERE col = 'students' AND id = ?").bind(cleanSid).first();
  const stdData = stdRow ? JSON.parse(stdRow.data || "{}") : {};
  const recTime = Number(tkt.scanned_at) || Date.now();
  const recordObj = {
    studentId: cleanSid,
    studentName: stdData.name || cleanSid,
    courseId: secRow.course_id || tkt.course_id || "",
    courseName: secRow.course_name || "",
    sessionId: sessId,
    status: "Present",
    method: byPin ? "OFFLINE_PIN" : "OFFLINE_QR",
    deviceId: tkt.device_id || "",
    deviceName: tkt.device_name || "",
    recordedAt: makeTimestampObj(recTime),
  };

  await ensureAttendanceIdx(env);
  const recJson = JSON.stringify(recordObj);
  await env.DB.batch([
    env.DB.prepare("INSERT OR REPLACE INTO docs (col, id, data, updated_at) VALUES ('attendance_records', ?, ?, ?)").bind(recId, recJson, recTime),
    env.DB.prepare("INSERT OR REPLACE INTO attendance_idx (id, session_id, course_id, student_id, data, updated_at) VALUES (?, ?, ?, ?, ?, ?)").bind(recId, sessId, recordObj.courseId, cleanSid, recJson, recTime)
  ]);
  return { ok: true, recordId: recId, sessionId: sessId, courseId: recordObj.courseId, courseName: recordObj.courseName, recordedAtMs: recTime };
}

function canReadCol(user, col, isSingleGet) {
  return Boolean(user && !user.isAnonymous && ["admin", "coordinator", "doctor", "ta"].includes(user.role));
}

function canWriteCol(user, col) {
  return Boolean(user && !user.isAnonymous && ["admin", "coordinator", "doctor", "ta"].includes(user.role));
}

export default {
  async fetch(request, env, ctx) {
    const corsHeaders = buildCorsHeaders(request);
    const jsonRes = (data, status = 200) =>
      new Response(JSON.stringify(data), {
        status,
        headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders },
      });

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const url = new URL(request.url);
    const path = url.pathname;
    if (!env.JWT_SECRET) {
      return jsonRes({ error: "Server security misconfiguration: JWT_SECRET not set." }, 500);
    }
    const jwtSecret = env.JWT_SECRET;

    try {
      // 1. Health & Server Clock Sync
      if (path === "/api/health" || path === "/api/time") {
        return jsonRes({ ok: true, service: "muc-csai-api", serverTimeMs: Date.now() });
      }

      // 1.5 Forced OTA App Version Check (15s RAM Cache -> ~0 D1 reads) & Admin Push Trigger
      if (path === "/api/app/version" && request.method === "GET") {
        const now = Date.now();
        if (!globalThis.__mucAppVerCache || (now - globalThis.__mucAppVerCache.ts) > 15000) {
          const row = await env.DB.prepare("SELECT data FROM docs WHERE col = 'system_config' AND id = 'app_version'").first().catch(() => null);
          let parsed = { version: 1, note: "", forcedAt: 0 };
          if (row && row.data) { try { parsed = { ...parsed, ...JSON.parse(row.data) }; } catch {} }
          globalThis.__mucAppVerCache = { ts: now, val: parsed };
        }
        return new Response(JSON.stringify({ ok: true, ...globalThis.__mucAppVerCache.val }), {
          status: 200,
          headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...corsHeaders }
        });
      }

      if (path === "/api/admin/force-update" && request.method === "POST") {
        const caller = await getAuthUser(request, env);
        if (!caller || caller.isAnonymous || !["admin", "coordinator"].includes(caller.role)) {
          return jsonRes({ error: "Admin or Coordinator access required." }, 403);
        }
        const body = await request.json().catch(() => ({}));
        const now = Date.now();
        const prevRow = await env.DB.prepare("SELECT data FROM docs WHERE col = 'system_config' AND id = 'app_version'").first().catch(() => null);
        let prevVer = 1;
        if (prevRow && prevRow.data) { try { prevVer = Number(JSON.parse(prevRow.data).version) || 1; } catch {} }
        const nextVer = Math.max(prevVer + 1, Math.floor(now / 1000));
        const note = String(body.note || "").trim().slice(0, 140);
        const nextObj = { version: nextVer, note, forcedAt: now, forcedBy: caller.email || "admin" };
        await env.DB.prepare(
          "INSERT INTO docs (col, id, data, updated_at) VALUES ('system_config', 'app_version', ?, ?) " +
          "ON CONFLICT(col, id) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at"
        ).bind(JSON.stringify(nextObj), now).run();
        globalThis.__mucAppVerCache = { ts: now, val: nextObj };
        await trackStaffActivity(env, caller, "FORCE_APP_UPDATE", "system_config", "Forced student portal update v" + nextVer, { writes: 1 }, request);
        if (body.sendPush === true) {
          const pJob = notifyCourseStudents(env, "ALL", {
            title: String(body.pushTitle || "Portal Update Ready").slice(0, 90),
            body: note || "Tap to open and install the latest portal update.",
            url: "/?u=" + nextVer,
            tag: "muc-force-upd-" + nextVer
          });
          if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(pJob);
          else pJob.catch(() => {});
        }
        return jsonRes({ ok: true, ...nextObj });
      }

      // 2. One-Time Bootstrap (Seeds Admin + Geo-Exemption 25120905 ONLY if DB is empty)
      if (path === "/api/bootstrap" && request.method === "POST") {
        const countRow = await env.DB.prepare("SELECT COUNT(*) as cnt FROM auth_users").first();
        if (countRow && countRow.cnt > 0) {
          return jsonRes({ error: "System already bootstrapped." }, 403);
        }
        const nowMs = Date.now();
        const adminUid = "admin_" + randomHex(8);
        const adminEmail = "csai.dean.admin@muc.edu.eg";
        const adminPass = String(env.BOOTSTRAP_ADMIN_PASSWORD || "").trim();
        if (!adminPass || adminPass.length < 10) {
          return jsonRes({ error: "BOOTSTRAP_ADMIN_PASSWORD secret is not set on server." }, 500);
        }
        const passHash = await hashPassword(adminPass);

        await env.DB.batch([
          env.DB.prepare("INSERT INTO auth_users (uid, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)")
            .bind(adminUid, adminEmail, passHash, "admin", nowMs),
          env.DB.prepare("INSERT OR REPLACE INTO docs (col, id, data, updated_at) VALUES (?, ?, ?, ?)")
            .bind(
              "doctors",
              adminUid,
              JSON.stringify({
                uid: adminUid,
                email: adminEmail,
                name: "مسؤول منظومة كلية حاسبات وذكاء اصطناعي",
                role: "admin",
                department: "البرنامج العام — حاسبات وذكاء اصطناعي",
                createdAt: makeTimestampObj(nowMs),
              }),
              nowMs
            ),
          env.DB.prepare("INSERT OR REPLACE INTO geo_exemptions (student_id, reason, created_at) VALUES (?, ?, ?)")
            .bind("25120905", "Developer testing exemption", nowMs),
        ]);

        return jsonRes({
          ok: true,
          message: "CSAI System bootstrapped successfully!",
          adminEmail,
          geoExempted: ["25120905"],
        });
      }

      // 3. Auth Endpoints
      if (path === "/api/auth/login" && request.method === "POST") {
        const { email, password } = await request.json();
        const cleanEmail = String(email || "").trim().toLowerCase();
        const ip = getClientIp(request);
        const nowMs = Date.now();
        const rlKeys = [cleanEmail ? "staff_em:" + cleanEmail : "", "staff_ip:" + ip];
        const throttle = await checkLoginThrottle(env, rlKeys, nowMs);
        if (throttle.locked) {
          const m = Math.floor(throttle.retryAfterSec / 60);
          const s = throttle.retryAfterSec % 60;
          return jsonRes({
            error: "auth/too-many-requests",
            message: `تم إيقاف محاولات الدخول مؤقتاً لمدة ${m} دقيقة و ${s} ثانية بسبب تكرار كلمة المرور الخاطئة.`,
            retryAfterSec: throttle.retryAfterSec
          }, 429);
        }
        const row = await env.DB.prepare("SELECT * FROM auth_users WHERE LOWER(email) = ?").bind(cleanEmail).first();
        if (!row || !(await verifyPassword(String(password || ""), row.password_hash))) {
          const f = await recordLoginFailure(env, rlKeys, nowMs);
          if (f.lockedSec > 0) {
            return jsonRes({
              error: "auth/too-many-requests",
              message: "تم تجاوز الحد المسموح للمحاولات الخاطئة (5 محاولات). تم إيقاف الدخول لمدة 5 دقائق لحماية الحساب."
            }, 429);
          }
          return jsonRes({
            error: "auth/invalid-credential",
            message: `البريد الإلكتروني أو كلمة المرور غير صحيحة. (المحاولات المتبقية قبل الحظر المؤقت: ${f.remaining})`
          }, 401);
        }
        await clearLoginFailures(env, rlKeys);
        const docProf = await env.DB.prepare("SELECT data FROM docs WHERE col = 'doctors' AND id = ?").bind(row.uid).first().catch(() => null);
        if (docProf && docProf.data) {
          try {
            const pd = JSON.parse(docProf.data);
            if (pd && pd.disabled === true && !SUPER_ADMIN_EMAILS.includes(cleanEmail)) {
              return jsonRes({ error: "auth/user-disabled", message: "تم إيقاف هذا الحساب مؤقتاً من قبل إدارة الكلية. يرجى التواصل مع المشرف." }, 403);
            }
          } catch {}
        }
        const role = SUPER_ADMIN_EMAILS.includes(cleanEmail) ? "admin" : row.role;
        const userPayload = { uid: row.uid, email: row.email, role, isAnonymous: false };
        const token = await signJwt(userPayload, jwtSecret);
        await trackStaffActivity(env, userPayload, "LOGIN", "auth_users", "تسجيل دخول ناجح للبوابة", { logins: 1 }, request);
        return jsonRes({ token, user: userPayload });
      }

      if (path === "/api/auth/anon" && request.method === "POST") {
        return jsonRes({ error: "Anonymous sessions are disabled for security." }, 403);
      }

      if (path === "/api/auth/me" && request.method === "GET") {
        const user = await getAuthUser(request, env);
        if (!user) return jsonRes({ user: null }, 401);
        return jsonRes({ user });
      }

      if (path === "/api/auth/register" && request.method === "POST") {
        const caller = await getAuthUser(request, env);
        if (!caller || caller.isAnonymous || !["admin", "coordinator"].includes(caller.role)) {
          return jsonRes({ error: "auth/unauthorized", message: "صلاحية الإدارة مطلوبة لإنشاء حساب جديد." }, 403);
        }
        const { email, password, role = "doctor" } = await request.json();
        if (caller.role === "coordinator" && !["doctor", "ta"].includes(role)) {
          return jsonRes({ error: "auth/forbidden", message: "المنسق يمكنه إنشاء حسابات الدكاترة والمعيدين فقط." }, 403);
        }
        const cleanEmail = String(email || "").trim().toLowerCase();
        if (!cleanEmail || !password || String(password).length < 6) {
          return jsonRes({ error: "auth/weak-password", message: "كلمة المرور يجب أن تكون 6 أحرف على الأقل." }, 400);
        }
        const exists = await env.DB.prepare("SELECT uid FROM auth_users WHERE LOWER(email) = ?").bind(cleanEmail).first();
        if (exists) {
          return jsonRes({ error: "auth/email-already-in-use", message: "البريد الإلكتروني مستخدم بالفعل." }, 409);
        }
        const uid = "usr_" + randomHex(10);
        const passHash = await hashPassword(String(password));
        await env.DB.prepare("INSERT INTO auth_users (uid, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)")
          .bind(uid, cleanEmail, passHash, role, Date.now())
          .run();
        return jsonRes({ user: { uid, email: cleanEmail, role, isAnonymous: false } });
      }

      if (path === "/api/auth/change-password" && request.method === "POST") {
        const caller = await getAuthUser(request, env);
        if (!caller || caller.isAnonymous) return jsonRes({ error: "Unauthorized" }, 401);
        const { newPassword, currentPassword } = await request.json();
        if (!newPassword || String(newPassword).length < 6) {
          return jsonRes({ error: "auth/weak-password", message: "كلمة المرور الجديدة قصيرة جداً." }, 400);
        }
        if (currentPassword) {
          const row = await env.DB.prepare("SELECT password_hash FROM auth_users WHERE uid = ?").bind(caller.uid).first();
          if (!row || !(await verifyPassword(String(currentPassword), row.password_hash))) {
            return jsonRes({ error: "auth/wrong-password", message: "كلمة المرور الحالية غير صحيحة." }, 401);
          }
        }
        const newHash = await hashPassword(String(newPassword));
        await env.DB.prepare("UPDATE auth_users SET password_hash = ? WHERE uid = ?").bind(newHash, caller.uid).run();
        return jsonRes({ ok: true });
      }

      // 4.5 MUC_ADMIN_PRO_V170: Coordinator & Super-Admin Command Center APIs
      if (path === "/api/admin/overview" && request.method === "GET") {
        const caller = await getAuthUser(request, env);
        if (!caller || caller.isAnonymous || !["admin", "coordinator"].includes(caller.role)) {
          return jsonRes({ error: "Forbidden" }, 403);
        }
        const [coursesRes, docsRes, authRes, studsRes, locksRes, logsRes] = await Promise.all([
          env.DB.prepare("SELECT id, data FROM docs WHERE col = 'courses'").all(),
          env.DB.prepare("SELECT id, data FROM docs WHERE col = 'doctors'").all(),
          env.DB.prepare("SELECT uid, email, role, created_at FROM auth_users").all(),
          env.DB.prepare("SELECT id, data FROM docs WHERE col = 'students'").all(),
          env.DB.prepare("SELECT student_id, device_id, device_name, bound_at FROM student_device_locks ORDER BY bound_at DESC").all().catch(() => ({ results: [] })),
          env.DB.prepare("SELECT * FROM staff_activity_logs ORDER BY created_at DESC LIMIT 60").all().catch(() => ({ results: [] }))
        ]);

        const docMap = new Map();
        for (const r of docsRes.results || []) {
          try { docMap.set(r.id, { id: r.id, ...JSON.parse(r.data || "{}") }); } catch {}
        }
        const staff = [];
        for (const u of authRes.results || []) {
          const prof = docMap.get(u.uid) || {};
          const effRole = SUPER_ADMIN_EMAILS.includes(String(u.email || "").toLowerCase()) ? "admin" : (prof.role || u.role || "doctor");
          staff.push({
            uid: u.uid,
            email: u.email,
            name: prof.name || u.email,
            role: effRole,
            department: prof.department || "البرنامج العام — حاسبات وذكاء اصطناعي",
            disabled: Boolean(prof.disabled),
            courses: Array.isArray(prof.courses) ? prof.courses.map(String) : [],
            createdAt: u.created_at || 0
          });
        }

        const courses = (coursesRes.results || []).map((r) => {
          try {
            const c = JSON.parse(r.data || "{}");
            return {
              id: r.id,
              courseName: c.courseName || c.name || r.id,
              courseCode: c.courseCode || "",
              room: c.room || "",
              academicYear: String(c.academicYear || "1"),
              doctorId: c.doctorId || "",
              doctorName: c.doctorName || "",
              taIds: Array.isArray(c.taIds) ? c.taIds.map(String) : []
            };
          } catch { return null; }
        }).filter(Boolean);

        const students = (studsRes.results || []).map((r) => {
          try {
            const s = JSON.parse(r.data || "{}");
            return {
              id: r.id,
              studentId: String(s.studentId || r.id),
              name: s.name || s.studentId || r.id,
              academicYear: String(s.academicYear || "1"),
              enrolledCourses: Array.isArray(s.enrolledCourses) ? s.enrolledCourses.map(String) : []
            };
          } catch { return null; }
        }).filter(Boolean);

        return jsonRes({
          ok: true,
          callerRole: caller.role,
          staff,
          courses,
          students,
          locks: locksRes.results || [],
          auditLogs: logsRes.results || []
        });
      }

      if (path === "/api/admin/staff/create" && request.method === "POST") {
        const caller = await getAuthUser(request, env);
        if (!caller || caller.isAnonymous || !["admin", "coordinator"].includes(caller.role)) {
          return jsonRes({ error: "Forbidden" }, 403);
        }
        const body = await request.json().catch(() => ({}));
        const name = String(body.name || "").trim();
        const email = String(body.email || "").trim().toLowerCase();
        const password = String(body.password || "");
        const role = String(body.role || "doctor").trim();
        const courseIds = Array.isArray(body.courseIds) ? body.courseIds.map(String).filter(Boolean) : [];

        if (!name || !email || password.length < 6) {
          return jsonRes({ error: "يرجى إدخال الاسم والبريد الجامعي وكلمة مرور (6 أحرف على الأقل)." }, 400);
        }
        if (!["doctor", "ta", "coordinator"].includes(role)) {
          return jsonRes({ error: "صفة وظيفية غير صالحة." }, 400);
        }
        if (caller.role === "coordinator" && role === "coordinator") {
          return jsonRes({ error: "إنشاء حساب منسق جديد مقتصر على المشرف العام (Super Admin) فقط." }, 403);
        }

        const exists = await env.DB.prepare("SELECT uid FROM auth_users WHERE LOWER(email) = ?").bind(email).first();
        if (exists) return jsonRes({ error: "هذا البريد الإلكتروني مسجّل بالفعل." }, 409);

        const uid = "usr_" + randomHex(10);
        const nowMs = Date.now();
        const passHash = await hashPassword(password);
        const docObj = {
          uid,
          name,
          email,
          role,
          department: "البرنامج العام — حاسبات وذكاء اصطناعي",
          courses: courseIds,
          disabled: false,
          createdAt: makeTimestampObj(nowMs)
        };

        await env.DB.batch([
          env.DB.prepare("INSERT INTO auth_users (uid, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)").bind(uid, email, passHash, role, nowMs),
          env.DB.prepare("INSERT OR REPLACE INTO docs (col, id, data, updated_at) VALUES ('doctors', ?, ?, ?)").bind(uid, JSON.stringify(docObj), nowMs)
        ]);

        // Link assigned courses cleanly
        for (const cid of courseIds) {
          const cRow = await env.DB.prepare("SELECT data FROM docs WHERE col = 'courses' AND id = ?").bind(cid).first();
          if (!cRow) continue;
          const cObj = JSON.parse(cRow.data || "{}");
          if (role === "doctor") {
            cObj.doctorId = uid;
            cObj.doctorName = name;
            cObj.doctorEmail = email;
          } else if (role === "ta") {
            cObj.taIds = [...new Set([...(Array.isArray(cObj.taIds) ? cObj.taIds : []), uid])];
            cObj.taNames = { ...(cObj.taNames || {}), [uid]: name };
          }
          await env.DB.prepare("UPDATE docs SET data = ?, updated_at = ? WHERE col = 'courses' AND id = ?").bind(JSON.stringify(cObj), nowMs, cid).run();
        }

        await trackStaffActivity(env, caller, "STAFF_CREATE", "doctors", `إنشاء حساب ${role}: ${name} (${email})`, { writes: 2 + courseIds.length }, request);
        return jsonRes({ ok: true, uid, email, name, role });
      }

      if (path === "/api/admin/staff/reset-password" && request.method === "POST") {
        const caller = await getAuthUser(request, env);
        if (!caller || caller.isAnonymous || !["admin", "coordinator"].includes(caller.role)) {
          return jsonRes({ error: "Forbidden" }, 403);
        }
        const body = await request.json().catch(() => ({}));
        const uid = String(body.uid || "").trim();
        const newPassword = String(body.newPassword || "");
        if (!uid || newPassword.length < 6) {
          return jsonRes({ error: "كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل." }, 400);
        }
        const target = await env.DB.prepare("SELECT uid, email, role FROM auth_users WHERE uid = ?").bind(uid).first();
        if (!target) return jsonRes({ error: "الحساب غير موجود." }, 404);
        const tRole = SUPER_ADMIN_EMAILS.includes(String(target.email || "").toLowerCase()) ? "admin" : target.role;
        if (caller.role === "coordinator" && ["admin", "coordinator"].includes(tRole)) {
          return jsonRes({ error: "لا يمكن للمنسق تغيير كلمة مرور المشرف العام أو منسق آخر." }, 403);
        }
        const newHash = await hashPassword(newPassword);
        await env.DB.prepare("UPDATE auth_users SET password_hash = ? WHERE uid = ?").bind(newHash, uid).run();
        await trackStaffActivity(env, caller, "STAFF_PWD_RESET", "auth_users", `تغيير كلمة مرور (${target.email})`, { writes: 1 }, request);
        return jsonRes({ ok: true, uid, email: target.email });
      }

      if (path === "/api/admin/staff/toggle-status" && request.method === "POST") {
        const caller = await getAuthUser(request, env);
        if (!caller || caller.isAnonymous || !["admin", "coordinator"].includes(caller.role)) {
          return jsonRes({ error: "Forbidden" }, 403);
        }
        const body = await request.json().catch(() => ({}));
        const uid = String(body.uid || "").trim();
        const disabled = Boolean(body.disabled);
        const target = await env.DB.prepare("SELECT uid, email, role FROM auth_users WHERE uid = ?").bind(uid).first();
        if (!target) return jsonRes({ error: "الحساب غير موجود." }, 404);
        const tRole = SUPER_ADMIN_EMAILS.includes(String(target.email || "").toLowerCase()) ? "admin" : target.role;
        if (tRole === "admin" || (caller.role === "coordinator" && tRole === "coordinator")) {
          return jsonRes({ error: "لا يمكن إيقاف حساب المشرف العام أو منسق آخر." }, 403);
        }
        const dRow = await env.DB.prepare("SELECT data FROM docs WHERE col = 'doctors' AND id = ?").bind(uid).first();
        const dObj = dRow ? JSON.parse(dRow.data || "{}") : { uid, email: target.email, role: target.role, name: target.email };
        dObj.disabled = disabled;
        await env.DB.prepare("INSERT OR REPLACE INTO docs (col, id, data, updated_at) VALUES ('doctors', ?, ?, ?)").bind(uid, JSON.stringify(dObj), Date.now()).run();
        await trackStaffActivity(env, caller, disabled ? "STAFF_SUSPEND" : "STAFF_ACTIVATE", "doctors", `${disabled ? "إيقاف مؤقت" : "إعادة تفعيل"} حساب (${target.email})`, { writes: 1 }, request);
        return jsonRes({ ok: true, uid, disabled });
      }

      if (path === "/api/admin/staff/assign-courses" && request.method === "POST") {
        const caller = await getAuthUser(request, env);
        if (!caller || caller.isAnonymous || !["admin", "coordinator"].includes(caller.role)) {
          return jsonRes({ error: "Forbidden" }, 403);
        }
        const body = await request.json().catch(() => ({}));
        const uid = String(body.uid || "").trim();
        const courseIds = Array.isArray(body.courseIds) ? [...new Set(body.courseIds.map(String).filter(Boolean))] : [];
        const dRow = await env.DB.prepare("SELECT data FROM docs WHERE col = 'doctors' AND id = ?").bind(uid).first();
        const uRow = await env.DB.prepare("SELECT uid, email, role FROM auth_users WHERE uid = ?").bind(uid).first();
        if (!uRow) return jsonRes({ error: "الحساب غير موجود." }, 404);
        const dObj = dRow ? JSON.parse(dRow.data || "{}") : { uid, email: uRow.email, name: uRow.email, role: uRow.role };
        const role = dObj.role || uRow.role || "doctor";
        const nowMs = Date.now();
        dObj.courses = courseIds;
        await env.DB.prepare("INSERT OR REPLACE INTO docs (col, id, data, updated_at) VALUES ('doctors', ?, ?, ?)").bind(uid, JSON.stringify(dObj), nowMs).run();

        const allC = await env.DB.prepare("SELECT id, data FROM docs WHERE col = 'courses'").all();
        const selectedSet = new Set(courseIds);
        for (const r of allC.results || []) {
          let cObj;
          try { cObj = JSON.parse(r.data || "{}"); } catch { continue; }
          let changed = false;
          if (role === "doctor") {
            if (selectedSet.has(r.id) && String(cObj.doctorId || "") !== uid) {
              cObj.doctorId = uid; cObj.doctorName = dObj.name || uRow.email; cObj.doctorEmail = uRow.email; changed = true;
            } else if (!selectedSet.has(r.id) && String(cObj.doctorId || "") === uid) {
              cObj.doctorId = ""; cObj.doctorName = ""; cObj.doctorEmail = ""; changed = true;
            }
          } else if (role === "ta") {
            const curTAs = Array.isArray(cObj.taIds) ? cObj.taIds.map(String) : [];
            const has = curTAs.includes(uid);
            if (selectedSet.has(r.id) && !has) {
              cObj.taIds = [...curTAs, uid];
              cObj.taNames = { ...(cObj.taNames || {}), [uid]: dObj.name || uRow.email };
              changed = true;
            } else if (!selectedSet.has(r.id) && has) {
              cObj.taIds = curTAs.filter((x) => x !== uid);
              changed = true;
            }
          }
          if (changed) {
            await env.DB.prepare("UPDATE docs SET data = ?, updated_at = ? WHERE col = 'courses' AND id = ?").bind(JSON.stringify(cObj), nowMs, r.id).run();
          }
        }
        await trackStaffActivity(env, caller, "STAFF_ASSIGN", "courses", `تحديث مقررات (${dObj.name || uRow.email}) -> ${courseIds.length} مقرر`, { writes: courseIds.length + 1 }, request);
        return jsonRes({ ok: true, uid, courseIds });
      }

      if (path === "/api/admin/students/bulk-delete" && request.method === "POST") {
        const caller = await getAuthUser(request, env);
        if (!caller || caller.isAnonymous || !["admin", "coordinator"].includes(caller.role)) {
          return jsonRes({ error: "Forbidden" }, 403);
        }
        const body = await request.json().catch(() => ({}));
        const ids = Array.isArray(body.studentIds) ? [...new Set(body.studentIds.map((x) => String(x || "").trim()).filter(Boolean))] : [];
        if (ids.length === 0) return jsonRes({ error: "لم يتم تحديد أي طلاب." }, 400);
        if (ids.length > 250) return jsonRes({ error: "الحد الأقصى للحذف الجماعي في المرة الواحدة هو 250 طالب." }, 400);
        const stmts = [];
        for (const sid of ids) {
          stmts.push(env.DB.prepare("DELETE FROM docs WHERE col = 'students' AND id = ?").bind(sid));
          stmts.push(env.DB.prepare("DELETE FROM student_device_locks WHERE student_id = ?").bind(sid));
        }
        for (let i = 0; i < stmts.length; i += 80) {
          await env.DB.batch(stmts.slice(i, i + 80));
        }
        await trackStaffActivity(env, caller, "STUDENTS_BULK_DEL", "students", `حذف جماعي لعدد (${ids.length}) طالب`, { writes: ids.length }, request);
        return jsonRes({ ok: true, deletedCount: ids.length });
      }

      if (path === "/api/admin/devices/bulk-unlock" && request.method === "POST") {
        const caller = await getAuthUser(request, env);
        if (!caller || caller.isAnonymous || !["admin", "coordinator"].includes(caller.role)) {
          return jsonRes({ error: "Forbidden" }, 403);
        }
        const body = await request.json().catch(() => ({}));
        let ids = Array.isArray(body.studentIds) ? [...new Set(body.studentIds.map((x) => String(x || "").trim()).filter(Boolean))] : [];
        const academicYear = String(body.academicYear || "").trim();
        if (academicYear && ids.length === 0) {
          const sRes = await env.DB.prepare("SELECT id, data FROM docs WHERE col = 'students'").all();
          for (const r of sRes.results || []) {
            try {
              const s = JSON.parse(r.data || "{}");
              if (String(s.academicYear || "1") === academicYear) ids.push(String(s.studentId || r.id));
            } catch {}
          }
        }
        if (ids.length === 0) return jsonRes({ error: "لم يتم العثور على طلاب لفك ربط أجهزتهم." }, 400);
        const stmts = ids.map((sid) => env.DB.prepare("DELETE FROM student_device_locks WHERE student_id = ?").bind(sid));
        for (let i = 0; i < stmts.length; i += 80) {
          await env.DB.batch(stmts.slice(i, i + 80));
        }
        await trackStaffActivity(env, caller, "DEVICES_BULK_UNLOCK", "student_device_locks", `فك قفل أجهزة جماعي (${ids.length} طالب${academicYear ? " — الفرقة " + academicYear : ""})`, { writes: ids.length }, request);
        return jsonRes({ ok: true, unlockedCount: ids.length });
      }

      if (path === "/api/admin/courses/clone" && request.method === "POST") {
        const caller = await getAuthUser(request, env);
        if (!caller || caller.isAnonymous || !["admin", "coordinator"].includes(caller.role)) {
          return jsonRes({ error: "Forbidden" }, 403);
        }
        const body = await request.json().catch(() => ({}));
        const sourceId = String(body.sourceCourseId || "").trim();
        const newName = String(body.newName || "").trim();
        const newCode = String(body.newCode || "").trim();
        if (!sourceId || !newName || !newCode) return jsonRes({ error: "يرجى تحديد المقرر المصدر والاسم والكود الجديد." }, 400);

        const srcRow = await env.DB.prepare("SELECT data FROM docs WHERE col = 'courses' AND id = ?").bind(sourceId).first();
        if (!srcRow) return jsonRes({ error: "المقرر المصدر غير موجود." }, 404);
        const src = JSON.parse(srcRow.data || "{}");
        const newId = "crs_" + randomHex(8);
        const nowMs = Date.now();
        const cloned = {
          ...src,
          id: newId,
          courseName: newName,
          courseCode: newCode,
          createdAt: makeTimestampObj(nowMs)
        };
        await env.DB.prepare("INSERT INTO docs (col, id, data, updated_at) VALUES ('courses', ?, ?, ?)").bind(newId, JSON.stringify(cloned), nowMs).run();

        // Clone LMS sections structure (without old student quizzes/attempts)
        const secs = await env.DB.prepare("SELECT * FROM course_sections WHERE course_id = ? ORDER BY sort_order ASC").bind(sourceId).all().catch(() => ({ results: [] }));
        for (const s of secs.results || []) {
          await env.DB.prepare("INSERT INTO course_sections (id, course_id, title, section_type, sort_order, is_visible, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
            .bind("sec_" + randomHex(6), newId, s.title, s.section_type || "custom", Number(s.sort_order) || 0, Number(s.is_visible) !== 0 ? 1 : 0, nowMs)
            .run().catch(() => {});
        }
        await trackStaffActivity(env, caller, "COURSE_CLONE", "courses", `استنساخ مقرر (${src.courseCode || sourceId}) -> ${newCode} (${newName})`, { writes: 2 }, request);
        return jsonRes({ ok: true, id: newId, courseName: newName, courseCode: newCode });
      }

      if (path === "/api/admin/courses/reset-attendance" && request.method === "POST") {
        const caller = await getAuthUser(request, env);
        if (!caller || caller.isAnonymous || !["admin", "coordinator"].includes(caller.role)) {
          return jsonRes({ error: "Forbidden" }, 403);
        }
        const body = await request.json().catch(() => ({}));
        const courseId = String(body.courseId || "").trim();
        const confirmCode = String(body.confirmCode || "").trim().toUpperCase();
        const cRow = await env.DB.prepare("SELECT data FROM docs WHERE col = 'courses' AND id = ?").bind(courseId).first();
        if (!cRow) return jsonRes({ error: "المقرر غير موجود." }, 404);
        const cObj = JSON.parse(cRow.data || "{}");
        const expected = String(cObj.courseCode || courseId).trim().toUpperCase();
        if (confirmCode !== expected) {
          return jsonRes({ error: `كود التأكيد غير مطابق! اكتب (${expected}) لتأكيد تصفير حضور المقرر.` }, 400);
        }

        const [sessRows, recRows] = await Promise.all([
          env.DB.prepare("SELECT id, data FROM docs WHERE col = 'attendance_sessions'").all(),
          env.DB.prepare("SELECT id, data FROM docs WHERE col = 'attendance_records'").all()
        ]);
        const delStmts = [];
        let sessDel = 0, recDel = 0;
        for (const r of sessRows.results || []) {
          try {
            const s = JSON.parse(r.data || "{}");
            if (String(s.courseId || "") === courseId) {
              delStmts.push(env.DB.prepare("DELETE FROM docs WHERE col = 'attendance_sessions' AND id = ?").bind(r.id));
              delStmts.push(env.DB.prepare("DELETE FROM session_secrets WHERE session_id = ?").bind(r.id));
              delStmts.push(env.DB.prepare("DELETE FROM offline_session_secrets WHERE session_id = ?").bind(r.id));
              sessDel++;
            }
          } catch {}
        }
        for (const r of recRows.results || []) {
          try {
            const rec = JSON.parse(r.data || "{}");
            if (String(rec.courseId || "") === courseId) {
              delStmts.push(env.DB.prepare("DELETE FROM docs WHERE col = 'attendance_records' AND id = ?").bind(r.id));
              recDel++;
            }
          } catch {}
        }
        delStmts.push(env.DB.prepare("DELETE FROM attendance_idx WHERE course_id = ?").bind(courseId));
        delStmts.push(env.DB.prepare("DELETE FROM offline_pending_tickets WHERE course_id = ?").bind(courseId));

        for (let i = 0; i < delStmts.length; i += 80) {
          await env.DB.batch(delStmts.slice(i, i + 80));
        }
        await trackStaffActivity(env, caller, "COURSE_ATT_RESET", "attendance_sessions", `تصفير حضور المقرر (${expected}): ${sessDel} جلسة و ${recDel} سجل`, { writes: sessDel + recDel }, request);
        return jsonRes({ ok: true, sessionsDeleted: sessDel, recordsDeleted: recDel });
      }

      // 4. Geo-Exemption Management (Admin Only)
      if (path === "/api/admin/geo-exemptions") {
        const caller = await getAuthUser(request, env);
        if (!caller || caller.isAnonymous || !["admin", "coordinator"].includes(caller.role)) return jsonRes({ error: "Forbidden" }, 403);

        if (request.method === "GET") {
          const rows = await env.DB.prepare("SELECT student_id, reason, created_at FROM geo_exemptions ORDER BY created_at DESC").all();
          return jsonRes({ exemptions: rows.results || [] });
        }
        if (request.method === "POST") {
          const { studentId, reason = "" } = await request.json();
          const cleanId = String(studentId || "").trim();
          if (!cleanId) return jsonRes({ error: "Missing studentId" }, 400);
          await env.DB.prepare("INSERT OR REPLACE INTO geo_exemptions (student_id, reason, created_at) VALUES (?, ?, ?)")
            .bind(cleanId, String(reason), Date.now())
            .run();
          return jsonRes({ ok: true, studentId: cleanId });
        }
      }

      if (path.startsWith("/api/admin/geo-exemptions/") && request.method === "DELETE") {
        const caller = await getAuthUser(request, env);
        if (!caller || caller.isAnonymous || !["admin", "coordinator"].includes(caller.role)) return jsonRes({ error: "Forbidden" }, 403);
        const sid = decodeURIComponent(path.replace("/api/admin/geo-exemptions/", "")).trim();
        await env.DB.prepare("DELETE FROM geo_exemptions WHERE student_id = ?").bind(sid).run();
        return jsonRes({ ok: true });
      }

      // 5. Anti-Cheat Session Controls (Server-side 6s PIN + 2.5s Visual Pulse + Geo Toggle)
      if (path === "/api/session/init" && request.method === "POST") {
        const caller = await getAuthUser(request, env);
        if (!caller || caller.isAnonymous) return jsonRes({ error: "Unauthorized" }, 401);
        const { sessionId, courseId, geoEnforced = true } = await request.json();
        if (!sessionId || !courseId) return jsonRes({ error: "Missing sessionId/courseId" }, 400);

        const pinSecret = randomHex(24);
        await env.DB.prepare(
          "INSERT OR REPLACE INTO session_secrets (session_id, course_id, pin_secret, geo_enforced, created_at) VALUES (?, ?, ?, ?, ?)"
        )
          .bind(String(sessionId), String(courseId), pinSecret, geoEnforced ? 1 : 0, Date.now())
          .run();
        invalidateSharedHubCache();
        await trackStaffActivity(env, caller, "SESSION_OPEN", "attendance_sessions", `بدء جلسة (${sessionId}) للمقرر (${courseId})`, { writes: 1, sessions: 1 }, request);
        return jsonRes({ ok: true, sessionId, geoEnforced: Boolean(geoEnforced) });
      }

      if (path === "/api/session/toggle-geo" && request.method === "POST") {
        const caller = await getAuthUser(request, env);
        if (!caller || caller.isAnonymous) return jsonRes({ error: "Unauthorized" }, 401);
        const { sessionId, geoEnforced } = await request.json();
        await env.DB.prepare("UPDATE session_secrets SET geo_enforced = ? WHERE session_id = ?")
          .bind(geoEnforced ? 1 : 0, String(sessionId))
          .run();
        return jsonRes({ ok: true, geoEnforced: Boolean(geoEnforced) });
      }

      if (path === "/api/session/update-timing" && request.method === "POST") {
        const caller = await getAuthUser(request, env);
        if (!caller || caller.isAnonymous || !["admin", "doctor", "ta"].includes(caller.role)) {
          return jsonRes({ error: "Forbidden" }, 403);
        }
        const body = await request.json().catch(() => ({}));
        const sessionId = String(body.sessionId || "").trim();
        if (!sessionId) return jsonRes({ error: "Missing sessionId" }, 400);

        const pinSec = Number(body.pinWindowSec);
        const pulseSec = Number(body.pulseWindowSec);
        const row = await env.DB.prepare("SELECT * FROM session_secrets WHERE session_id = ?").bind(sessionId).first();

        const nextPinMs = Number.isFinite(pinSec)
          ? Math.max(5000, Math.min(120000, Math.round(pinSec * 1000)))
          : (Number(row?.pin_window_ms) || PIN_WINDOW_MS);
        const nextPulseMs = Number.isFinite(pulseSec)
          ? Math.max(2000, Math.min(60000, Math.round(pulseSec * 1000)))
          : (Number(row?.pulse_window_ms) || PULSE_WINDOW_MS);

        if (row) {
          await env.DB.prepare("UPDATE session_secrets SET pin_window_ms = ?, pulse_window_ms = ? WHERE session_id = ?")
            .bind(nextPinMs, nextPulseMs, sessionId).run();
        } else {
          const rand = new Uint8Array(16);
          crypto.getRandomValues(rand);
          const secret = Array.from(rand, (b) => b.toString(16).padStart(2, "0")).join("");
          await env.DB.prepare(
            "INSERT INTO session_secrets (session_id, course_id, pin_secret, geo_enforced, pin_window_ms, pulse_window_ms, created_at) VALUES (?, ?, ?, 1, ?, ?, ?)"
          ).bind(sessionId, "", secret, nextPinMs, nextPulseMs, Date.now()).run();
        }
        return jsonRes({ ok: true, sessionId, pinWindowMs: nextPinMs, pulseWindowMs: nextPulseMs });
      }

      if (path.startsWith("/api/session/live-code/") && request.method === "GET") {
        const caller = await getAuthUser(request, env);
        if (!caller || caller.isAnonymous || !["admin", "doctor", "ta"].includes(caller.role)) {
          return jsonRes({ error: "Forbidden" }, 403);
        }
        const u = new URL(request.url);
        const sessionId = decodeURIComponent(path.replace("/api/session/live-code/", "")).trim();
        let secRow = await env.DB.prepare("SELECT * FROM session_secrets WHERE session_id = ?").bind(sessionId).first();

        const reqPinSec = Number(u.searchParams.get("pinSec"));
        const reqPulseSec = Number(u.searchParams.get("pulseSec"));
        const initPinMs = Number.isFinite(reqPinSec) && reqPinSec >= 5 ? Math.min(120000, Math.round(reqPinSec * 1000)) : PIN_WINDOW_MS;
        const initPulseMs = Number.isFinite(reqPulseSec) && reqPulseSec >= 2 ? Math.min(60000, Math.round(reqPulseSec * 1000)) : PULSE_WINDOW_MS;

        if (!secRow) {
          const rand = new Uint8Array(16);
          crypto.getRandomValues(rand);
          const pinSecret = Array.from(rand, (b) => b.toString(16).padStart(2, "0")).join("");
          const sessRow = await env.DB.prepare("SELECT data FROM docs WHERE col = 'attendance_sessions' AND id = ?").bind(sessionId).first();
          const courseId = sessRow ? (JSON.parse(sessRow.data || "{}").courseId || "") : "";
          const nowInit = Date.now();
          await env.DB.prepare(
            "INSERT INTO session_secrets (session_id, course_id, pin_secret, geo_enforced, pin_window_ms, pulse_window_ms, created_at) VALUES (?, ?, ?, 1, ?, ?, ?)"
          ).bind(sessionId, courseId, pinSecret, initPinMs, initPulseMs, nowInit).run();
          secRow = { session_id: sessionId, course_id: courseId, pin_secret: pinSecret, geo_enforced: 1, pin_window_ms: initPinMs, pulse_window_ms: initPulseMs, created_at: nowInit };
        }

        const nowMs = Date.now();
        const pinWin = Number(secRow.pin_window_ms) || PIN_WINDOW_MS;
        const pulseWin = Number(secRow.pulse_window_ms) || PULSE_WINDOW_MS;
        const curPinSlot = Math.floor(nowMs / pinWin);
        const curPulseSlot = Math.floor(nowMs / pulseWin);
        const pin = await computePinForSlot(secRow.pin_secret, curPinSlot);
        const pulse = await computePulseForSlot(secRow.pin_secret, curPulseSlot);

        return jsonRes({
          ok: true,
          sessionId,
          pin,
          pulse,
          pinSecret: secRow.pin_secret,
          geoEnforced: Number(secRow.geo_enforced) === 1,
          pinWindowMs: pinWin,
          pulseWindowMs: pulseWin,
          pinExpiresInMs: pinWin - (nowMs % pinWin),
          pulseExpiresInMs: pulseWin - (nowMs % pulseWin),
          serverTimeMs: nowMs
        });
      }

      // 5.9 Pre-check Geofence & Cooldown Status for Student Attendance Screen
      if (path === "/api/attendance/geo-status" && request.method === "GET") {
        const u = new URL(request.url);
        const sid = String(u.searchParams.get("studentId") || "").trim();
        const dev = String(u.searchParams.get("deviceId") || "").trim();
        const sessParam = String(u.searchParams.get("sessionId") || "").trim();
        const courseParam = String(u.searchParams.get("courseId") || "").trim();
        const nowMs = Date.now();

        let isExempt = false;
        let enrolledSet = new Set();
        if (sid) {
          const [exRow, stRow] = await Promise.all([
            env.DB.prepare("SELECT student_id FROM geo_exemptions WHERE student_id = ?").bind(sid).first(),
            env.DB.prepare("SELECT data FROM docs WHERE col = 'students' AND id = ?").bind(sid).first()
          ]);
          const stData = stRow ? JSON.parse(stRow.data || "{}") : {};
          isExempt = Boolean(exRow || stData.geoExempt === true);
          for (const arr of [stData.enrolledCourses, stData.courses, stData.courseIds]) {
            if (Array.isArray(arr)) arr.forEach((x) => enrolledSet.add(String(x).trim()));
          }
        }

        let geoEnforced = true;
        let activeSessionId = "";
        let pinWindowMs = PIN_WINDOW_MS;
        let pulseWindowMs = PULSE_WINDOW_MS;
        if (sessParam) {
          const sr = await env.DB.prepare("SELECT session_id, geo_enforced, pin_window_ms, pulse_window_ms FROM session_secrets WHERE session_id = ?").bind(sessParam).first();
          if (sr) {
            geoEnforced = Number(sr.geo_enforced) === 1;
            activeSessionId = sr.session_id;
            if (sr.pin_window_ms) pinWindowMs = Number(sr.pin_window_ms);
            if (sr.pulse_window_ms) pulseWindowMs = Number(sr.pulse_window_ms);
          }
        } else {
          const [secRes, sessRes] = await Promise.all([
            env.DB.prepare("SELECT session_id, geo_enforced, pin_window_ms, pulse_window_ms, created_at FROM session_secrets WHERE created_at >= ? ORDER BY created_at DESC").bind(nowMs - 4 * 3600 * 1000).all(),
            env.DB.prepare("SELECT id, data FROM docs WHERE col = 'attendance_sessions'").all()
          ]);
          const openMap = new Map();
          for (const r of sessRes.results || []) {
            try {
              const d = JSON.parse(r.data || "{}");
              if (!d.finalized && d.status !== "closed" && d.status !== "deleted") openMap.set(r.id, d);
            } catch {}
          }
          for (const sr of secRes.results || []) {
            const sd = openMap.get(sr.session_id);
            if (!sd) continue;
            const cid = String(sd.courseId || "");
            const cCode = String(sd.courseCode || "");
            if (courseParam && cid !== courseParam && cCode !== courseParam) continue;
            if (!courseParam && enrolledSet.size > 0 && !enrolledSet.has(cid) && (!cCode || !enrolledSet.has(cCode))) continue;
            geoEnforced = Number(sr.geo_enforced) === 1;
            activeSessionId = sr.session_id;
            if (sr.pin_window_ms) pinWindowMs = Number(sr.pin_window_ms);
            if (sr.pulse_window_ms) pulseWindowMs = Number(sr.pulse_window_ms);
            break;
          }
        }

        const rl = await checkRateLimit(env, sid, dev, nowMs);
        return jsonRes({
          ok: true,
          geoEnforced,
          isExempt,
          activeSessionId,
          pinWindowMs,
          pulseWindowMs,
          lockedUntilMs: rl.lockedUntilMs,
          retryAfterSec: rl.retryAfterSec
        });
      }

      if (path === "/api/attendance/geo-probe" && request.method === "POST") {
        return await handleGeoProbe(request, env, jsonRes);
      }

      if (path === "/api/attendance/checkin" && request.method === "POST") {
        const body = await request.json();
        const rlSid = String(body.studentId || "").trim();
        const rlDev = String(body.deviceId || "").trim();
        
        if (rlSid && rlDev) {
          const [lockStu, lockDev] = await Promise.all([
            env.DB.prepare("SELECT student_id, device_id FROM student_device_locks WHERE student_id = ?").bind(rlSid).first(),
            env.DB.prepare("SELECT student_id, device_id FROM student_device_locks WHERE device_id = ?").bind(rlDev).first()
          ]);
          if (lockStu && lockStu.device_id !== rlDev) {
            return jsonRes({ error: "هذا الرقم الجامعي مقفول على جهاز آخر ولا يمكن تسجيل الحضور منه على هذا الموبايل." }, 403);
          }
          if (lockDev && lockDev.student_id !== rlSid) {
            return jsonRes({ error: "هذا الجهاز مربوط برقم جامعي آخر (" + lockDev.student_id + ") ولا يمكن تسجيل حضور طالب آخر منه." }, 403);
          }
          if (!lockStu && !lockDev) {
            const devUa = String(body.deviceName || request.headers.get("User-Agent") || "").slice(0, 120);
            await env.DB.prepare(
              "INSERT OR IGNORE INTO student_device_locks (student_id, device_id, device_name, bound_at) VALUES (?, ?, ?, ?)"
            ).bind(rlSid, rlDev, devUa, Date.now()).run().catch(() => {});
          }
        }

        const rlState = await checkRateLimit(env, rlSid, rlDev, Date.now());
        if (rlState.locked) {
          const mins = Math.floor(rlState.retryAfterSec / 60);
          const secs = rlState.retryAfterSec % 60;
          return jsonRes({
            error: "تم إيقاف محاولاتك مؤقتاً لمدة " + mins + " دقيقة و " + secs + " ثانية بسبب تكرار الإدخال الخاطئ.",
            lockedUntilMs: rlState.lockedUntilMs,
            retryAfterSec: rlState.retryAfterSec
          }, 429);
        }
        const {
          sessionId,
          studentId,
          pin,
          pulseId,
          lat,
          lng,
          accuracy,
          deviceId,
          deviceName,
          geoTelemetry,
          method = "PIN_GEO",
        } = body;

        const cleanSid = String(studentId || "").trim();
        const cleanPin = String(pin || "").trim();
        if (!cleanSid || (!sessionId && !cleanPin)) {
          return jsonRes({ error: "بيانات التسجيل غير مكتملة." }, 400);
        }

        // Resolve session by sessionId or active PIN match
        let targetSessionId = sessionId ? String(sessionId).trim() : "";
        let secRow = null;
        const nowMs = Date.now();
        const curPinSlot = Math.floor(nowMs / PIN_WINDOW_MS);
        const curPulseSlot = Math.floor(nowMs / PULSE_WINDOW_MS);

        if (targetSessionId) {
          secRow = await env.DB.prepare("SELECT * FROM session_secrets WHERE session_id = ?").bind(targetSessionId).first();
        } else if (cleanPin) {
          // Find active sessions in last 3 hours and match rotating PIN
          const recentSecrets = await env.DB.prepare("SELECT * FROM session_secrets WHERE created_at >= ?")
            .bind(nowMs - 3 * 3600 * 1000)
            .all();
          for (const row of recentSecrets.results || []) {
            const p0 = await computePinForSlot(row.pin_secret, curPinSlot);
            const p1 = await computePinForSlot(row.pin_secret, curPinSlot - 1);
            if (cleanPin === p0 || cleanPin === p1) {
              secRow = row;
              targetSessionId = row.session_id;
              break;
            }
          }
        }

        if (!secRow || !targetSessionId) {
          return await failCheckinResponse(env, jsonRes, rlSid, rlDev, "الكود غير صحيح أو انتهت صلاحيته (يتجدد كل 10 ثوانٍ).");
        }

        // Verify Session is still active
        const sessDocRow = await env.DB.prepare("SELECT data FROM docs WHERE col = 'attendance_sessions' AND id = ?")
          .bind(targetSessionId)
          .first();
        if (!sessDocRow) return jsonRes({ error: "الجلسة غير موجودة." }, 404);
        const sessData = JSON.parse(sessDocRow.data);
        if (sessData.status === "closed" || sessData.finalized) {
          return jsonRes({ error: "عذراً، تم إغلاق تسجيل الحضور لهذه المحاضرة." }, 400);
        }

        // Verify 6-second PIN (current + 1 grace window)
        const secPinWin = Number(secRow.pin_window_ms) || PIN_WINDOW_MS;
        const secPinSlot = Math.floor(nowMs / secPinWin);
        const validPin0 = await computePinForSlot(secRow.pin_secret, secPinSlot);
        const validPin1 = await computePinForSlot(secRow.pin_secret, secPinSlot - 1);
        if (cleanPin !== validPin0 && cleanPin !== validPin1) {
          return jsonRes({ error: "انتهت صلاحية الـ PIN (6 ثواني) — أدخل الكود الظاهر الآن على الشاشة." }, 400);
        }

        // Visual Pulse removed (v17.10): Direct PIN/QR + 7-Layer Anti-Fake-GPS verification

        // Verify Student Exists & Enrolled
        const stdRow = await env.DB.prepare("SELECT data FROM docs WHERE col = 'students' AND id = ?").bind(cleanSid).first();
        if (!stdRow) return jsonRes({ error: `الرقم الجامعي (${cleanSid}) غير مقيد في الكلية.` }, 404);
        const stdData = JSON.parse(stdRow.data);
        const enrolled = Array.isArray(stdData.enrolledCourses) ? stdData.enrolledCourses : [];
        if (sessData.courseId && !enrolled.includes(sessData.courseId)) {
          return jsonRes({ error: "أنت غير مقيد في هذا المقرر الدراسي." }, 403);
        }

        // 7-Layer World-Class Anti-Fake-GPS Shield (v17.10)
        const exemptRow = await env.DB.prepare("SELECT student_id FROM geo_exemptions WHERE student_id = ?").bind(cleanSid).first();
        const isExempt = Boolean(exemptRow || stdData.geoExempt === true);
        let suspiciousFlag = false;
        let suspiciousReasons = [];
        let distanceMeters = null;
        let geoRiskScore = 0;

        if (!isExempt && secRow.geo_enforced === 1) {
          const geoVerdict = await evaluateAntiFakeGps(env, request, {
            studentId: cleanSid,
            lat,
            lng,
            accuracy,
            geoTelemetry
          });
          distanceMeters = geoVerdict.distanceMeters;
          geoRiskScore = geoVerdict.riskScore || 0;
          if (!geoVerdict.allowed) {
            return jsonRes({
              error: geoVerdict.error,
              code: geoVerdict.code || "GEO_REJECTED",
              distanceMeters: geoVerdict.distanceMeters,
              riskScore: geoRiskScore
            }, geoVerdict.status || 403);
          }
          suspiciousFlag = Boolean(geoVerdict.suspicious);
          suspiciousReasons = geoVerdict.reasons || [];
        }

        // Save Attendance Record (idempotent per session + student)
        const recId = `${targetSessionId}_${cleanSid}`;
        const existingRec = await env.DB.prepare("SELECT id FROM docs WHERE col = 'attendance_records' AND id = ?").bind(recId).first();
        if (existingRec) {
          return jsonRes({ ok: true, alreadyRecorded: true, message: "تم تسجيل حضورك مسبقاً في هذه المحاضرة." });
        }

        const recordObj = {
          studentId: cleanSid,
          studentName: stdData.name || cleanSid,
          courseId: sessData.courseId || "",
          courseName: sessData.courseName || "",
          sessionId: targetSessionId,
          status: "Present",
          method,
          deviceId: deviceId || "",
          deviceName: deviceName || "",
          distanceMeters,
          geoExemptUsed: isExempt,
          suspiciousFlag,
          suspiciousReasons,
          recordedAt: makeTimestampObj(nowMs),
        };

        await ensureAttendanceIdx(env);
        const recJson = JSON.stringify(recordObj);
        await env.DB.batch([
          env.DB.prepare("INSERT INTO docs (col, id, data, updated_at) VALUES ('attendance_records', ?, ?, ?)")
            .bind(recId, recJson, nowMs),
          env.DB.prepare("INSERT OR REPLACE INTO attendance_idx (id, session_id, course_id, student_id, data, updated_at) VALUES (?, ?, ?, ?, ?, ?)")
            .bind(recId, targetSessionId, String(sessData.courseId || ""), cleanSid, recJson, nowMs)
        ]);

        if (suspiciousFlag) {
          const alertId = `alert_${targetSessionId}_${cleanSid}`;
          await env.DB.prepare("INSERT OR REPLACE INTO docs (col, id, data, updated_at) VALUES ('attendance_alerts', ?, ?, ?)")
            .bind(
              alertId,
              JSON.stringify({
                sessionId: targetSessionId,
                courseId: sessData.courseId || "",
                studentId: cleanSid,
                studentName: stdData.name || cleanSid,
                type: "SUSPICIOUS_GPS",
                message: suspiciousReasons.join(" | "),
                createdAt: makeTimestampObj(nowMs),
              }),
              nowMs
            )
            .run();
        }

        return jsonRes({
          ok: true,
          recordId: recId,
          sessionId: targetSessionId,
          courseId: String(sessData.courseId || ""),
          courseName: String(sessData.courseName || ""),
          recordedAtMs: nowMs,
          studentName: stdData.name || cleanSid,
          suspiciousFlag,
          distanceMeters,
        });
      }

      

      // 6.0 Fast Check: Does a 6-digit PIN belong to an Offline Projector Session (no shape required)?
      if (path.startsWith("/api/attendance/check-offline-pin/") && request.method === "GET") {
        const pin = decodeURIComponent(path.slice("/api/attendance/check-offline-pin/".length)).replace(/\D/g, "");
        if (pin.length !== 6) return jsonRes({ ok: true, isOfflinePin: false });
        const secRow = await findOfflineSessionForPin(env, pin, "");
        if (secRow) {
          return jsonRes({
            ok: true,
            isOfflinePin: true,
            sessionId: secRow.session_id,
            courseId: secRow.course_id || "",
            courseName: secRow.course_name || ""
          });
        }
        return jsonRes({ ok: true, isOfflinePin: false });
      }

      // 6.1 Register Doctor's Offline Session (PIN History + Secret) & Auto-Settle Pending Student Tickets
      if (path === "/api/attendance/offline-session/register" && request.method === "POST") {
        const caller = await getAuthUser(request, env);
        if (!caller || caller.isAnonymous || !["admin", "doctor", "ta"].includes(caller.role)) {
          return jsonRes({ error: "Forbidden" }, 403);
        }
        const body = await request.json().catch(() => ({}));
        const sessionId = String(body.sessionId || "").trim();
        const courseId = String(body.courseId || "").trim();
        const secret = String(body.secret || "").trim();
        const pinHistory = Array.isArray(body.pinHistory)
          ? [...new Set(body.pinHistory.map((p) => String(p || "").replace(/\D/g, "")).filter((p) => p.length === 6))]
          : [];
        const lectureNumber = Math.max(1, Number(body.lectureNumber) || 1);
        const startedAt = Number(body.startedAt) || Date.now();
        if (!sessionId || !courseId || (!secret && pinHistory.length === 0)) {
          return jsonRes({ error: "Missing sessionId, courseId, or PIN/secret data" }, 400);
        }

        const allowed = await getAllowedCourseIdsForStaff(env, caller);
        if (allowed !== "ALL" && !allowed.has(courseId)) {
          return jsonRes({ error: "Access denied: course not assigned to your account." }, 403);
        }

        await ensureOfflineAttTables(env);
        const existingSec = await env.DB.prepare("SELECT secret, pin_history FROM offline_session_secrets WHERE session_id = ?").bind(sessionId).first().catch(() => null);
        const prevPins = existingSec && existingSec.pin_history ? (() => { try { return JSON.parse(existingSec.pin_history); } catch { return []; } })() : [];
        const mergedPins = [...new Set([...prevPins, ...pinHistory])];
        const finalSecret = secret || (existingSec && existingSec.secret) || "";
        const nowMs = Date.now();

        await env.DB.prepare(
          "INSERT OR REPLACE INTO offline_session_secrets (session_id, course_id, course_name, course_code, lecture_number, secret, pin_history, started_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
        ).bind(sessionId, courseId, String(body.courseName || ""), String(body.courseCode || ""), lectureNumber, finalSecret, JSON.stringify(mergedPins), startedAt, nowMs).run();

        const secRow = {
          session_id: sessionId,
          course_id: courseId,
          course_name: String(body.courseName || ""),
          lecture_number: lectureNumber,
          secret: finalSecret,
          pin_history: JSON.stringify(mergedPins)
        };

        const allPending = await env.DB.prepare("SELECT * FROM offline_pending_tickets WHERE session_id = ? OR (pin != '' AND scanned_at >= ?)").bind(sessionId, startedAt - 12 * 3600 * 1000).all();
        let settled = 0;
        for (const tkt of allPending.results || []) {
          const sameSess = tkt.session_id && tkt.session_id === sessionId;
          const matchPin = tkt.pin && mergedPins.includes(String(tkt.pin));
          if (!sameSess && !matchPin) continue;
          const r = await finalizeOfflineTicket(env, secRow, tkt);
          if (r.ok) {
            settled++;
            await env.DB.prepare("DELETE FROM offline_pending_tickets WHERE id = ?").bind(tkt.id).run();
          } else if (sameSess) {
            await env.DB.prepare("DELETE FROM offline_pending_tickets WHERE id = ?").bind(tkt.id).run();
          }
        }
        return jsonRes({ ok: true, sessionId, pinsCount: mergedPins.length, settledTickets: settled });
      }

      // 6.2 Redeem Student Offline Attendance Ticket (Supports 6-digit PIN AND QR Token, Online OR Offline Doctor!)
      if (path === "/api/attendance/offline-redeem" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const studentId = String(body.studentId || "").trim();
        const deviceId = String(body.deviceId || "").trim();
        const deviceName = String(body.deviceName || request.headers.get("User-Agent") || "").slice(0, 120);
        const sessionId = String(body.sessionId || "").trim();
        const courseId = String(body.courseId || "").trim();
        const token = String(body.token || "").trim();
        const pin = String(body.pin || "").replace(/\D/g, "").trim();
        const lec = Math.max(1, Number(body.lec) || 1);
        const scannedAt = Number(body.scannedAt) || Date.now();

        if (!studentId || (!token && pin.length !== 6)) {
          return jsonRes({ error: "بيانات تذكرة الحضور الأوفلاين غير مكتملة." }, 400);
        }

        // MUC_OFFLINE_STUDENT_CHECK_V172: Verify student exists & is enrolled BEFORE touching locks or pending tickets
        const stdExistsRow = await env.DB.prepare("SELECT data FROM docs WHERE col = 'students' AND id = ?").bind(studentId).first();
        if (!stdExistsRow) {
          return jsonRes({ error: "Student ID not found in university records." }, 404);
        }
        if (courseId) {
          try {
            const stObj = JSON.parse(stdExistsRow.data || "{}");
            const enr = Array.isArray(stObj.enrolledCourses) ? stObj.enrolledCourses.map(String) : [];
            if (enr.length > 0 && !enr.includes(courseId)) {
              return jsonRes({ error: "Student is not enrolled in this course." }, 403);
            }
          } catch {}
        }

        if (deviceId) {
          const [lockStu, lockDev] = await Promise.all([
            env.DB.prepare("SELECT student_id, device_id FROM student_device_locks WHERE student_id = ?").bind(studentId).first(),
            env.DB.prepare("SELECT student_id, device_id FROM student_device_locks WHERE device_id = ?").bind(deviceId).first()
          ]);
          if (lockStu && lockStu.device_id !== deviceId) {
            return jsonRes({ error: "هذا الرقم الجامعي مقفول على جهاز آخر ولا يمكن اعتماد الحضور الأوفلاين من هذا الموبايل." }, 403);
          }
          if (lockDev && lockDev.student_id !== studentId) {
            return jsonRes({ error: "هذا الجهاز مربوط برقم جامعي آخر (" + lockDev.student_id + ")." }, 403);
          }
          if (!lockStu && !lockDev) {
            await env.DB.prepare("INSERT OR IGNORE INTO student_device_locks (student_id, device_id, device_name, bound_at) VALUES (?, ?, ?, ?)").bind(studentId, deviceId, deviceName, Date.now()).run().catch(() => {});
          }
        }

        await ensureOfflineAttTables(env);
        let secRow = await findOfflineSessionForPin(env, pin, sessionId);

        if (!secRow && sessionId) {
          const sDoc = await env.DB.prepare("SELECT data FROM docs WHERE col = 'attendance_sessions' AND id = ?").bind(sessionId).first();
          if (sDoc && sDoc.data) {
            try {
              const sd = JSON.parse(sDoc.data);
              secRow = {
                session_id: sessionId,
                course_id: String(sd.courseId || courseId || ""),
                course_name: String(sd.courseName || ""),
                lecture_number: Number(sd.lectureNumber) || lec,
                secret: "",
                pin_history: JSON.stringify(Array.isArray(sd.pinHistory) ? sd.pinHistory.map(String) : (pin ? [pin] : []))
              };
            } catch {}
          }
        }

        if (!secRow && pin.length === 6) {
          const onlineSecs = await env.DB.prepare("SELECT * FROM session_secrets WHERE created_at >= ?").bind(Date.now() - 6 * 3600 * 1000).all();
          for (const os of onlineSecs.results || []) {
            const pWin = Number(os.pin_window_ms) || PIN_WINDOW_MS;
            const slot = Math.floor(scannedAt / pWin);
            for (let d = -3; d <= 3; d++) {
              const expPin = await computePinForSlot(os.pin_secret, slot + d);
              if (expPin === pin) {
                const sessDoc = await env.DB.prepare("SELECT data FROM docs WHERE col = 'attendance_sessions' AND id = ?").bind(os.session_id).first();
                const sData = sessDoc ? JSON.parse(sessDoc.data || "{}") : {};
                secRow = { session_id: os.session_id, course_id: os.course_id || sData.courseId || "", course_name: sData.courseName || "", lecture_number: 1, secret: "", pin_history: JSON.stringify([pin]) };
                break;
              }
            }
            if (secRow) break;
          }
        }

        if (secRow) {
          const res = await finalizeOfflineTicket(env, secRow, {
            session_id: secRow.session_id,
            course_id: courseId || secRow.course_id,
            student_id: studentId,
            device_id: deviceId,
            device_name: deviceName,
            token,
            pin,
            lec,
            scanned_at: scannedAt
          });
          if (!res.ok) {
            return jsonRes({ error: "رمز الحضور الأوفلاين غير صالح أو منتهي الصلاحية." }, 400);
          }
          return jsonRes({
            ok: true,
            status: "recorded",
            alreadyRecorded: Boolean(res.alreadyRecorded),
            recordId: res.recordId,
            sessionId: res.sessionId,
            courseId: res.courseId || courseId,
            courseName: res.courseName || secRow.course_name || "",
            recordedAtMs: res.recordedAtMs || scannedAt,
            message: res.alreadyRecorded ? "تم تسجيل حضورك مسبقاً في هذه المحاضرة." : "تم رفع واعتماد حضورك بنجاح!"
          });
        }

        const tktId = `${sessionId || ("pin_" + pin)}_${studentId}`;
        await env.DB.prepare(
          "INSERT OR REPLACE INTO offline_pending_tickets (id, session_id, course_id, student_id, device_id, device_name, token, pin, lec, scanned_at, lat, lng, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
        ).bind(tktId, sessionId, courseId, studentId, deviceId, deviceName, token, pin, lec, scannedAt, Number(body.lat) || null, Number(body.lng) || null, Date.now()).run();

        return jsonRes({
          ok: true,
          status: "queued_for_doctor",
          sessionId: sessionId || ("pin_" + pin),
          courseId,
          recordedAtMs: scannedAt,
          message: "تم رفع تذكرتك للسيرفر بنجاح! ستتحول إلى «حضر ✓» تلقائياً فور اتصال جهاز الدكتور بالإنترنت."
        });
      }

      // 6.5 Admin Staff & Cloudflare D1 Live Monitor
      if (path === "/api/admin/monitor" && request.method === "GET") {
        const caller = await getAuthUser(request, env);
        if (!caller || caller.isAnonymous || !["admin", "coordinator"].includes(caller.role)) {
          return jsonRes({ error: "Forbidden" }, 403);
        }

        const [usageRes, logsRes, colCountsRes, staffDocsRes, sessDocsRes, recDocsRes, authUsersRes] = await Promise.all([
          env.DB.prepare("SELECT * FROM staff_usage ORDER BY last_active_at DESC").all(),
          env.DB.prepare("SELECT * FROM staff_activity_logs ORDER BY created_at DESC LIMIT 80").all(),
          env.DB.prepare("SELECT col, COUNT(*) as cnt FROM docs GROUP BY col").all(),
          env.DB.prepare("SELECT id, data FROM docs WHERE col = 'doctors'").all(),
          env.DB.prepare("SELECT id, data FROM docs WHERE col = 'attendance_sessions'").all(),
          env.DB.prepare("SELECT id, data FROM docs WHERE col = 'attendance_records'").all(),
          env.DB.prepare("SELECT uid, email, role, created_at FROM auth_users").all(),
        ]);

        const sessionAttendedMap = new Map();
        const sessionSuspiciousMap = new Map();
        for (const r of recDocsRes.results || []) {
          try {
            const d = JSON.parse(r.data);
            const sid = d.sessionId || "";
            if (!sid) continue;
            const st = String(d.status || "Present").toLowerCase();
            if (st !== "absent") {
              sessionAttendedMap.set(sid, (sessionAttendedMap.get(sid) || 0) + 1);
            }
            if (d.suspiciousFlag) {
              sessionSuspiciousMap.set(sid, (sessionSuspiciousMap.get(sid) || 0) + 1);
            }
          } catch {}
        }

        const sessions = [];
        for (const r of sessDocsRes.results || []) {
          try {
            const d = JSON.parse(r.data);
            if (d.status === "deleted") continue;
            const actualCount = sessionAttendedMap.get(r.id) || 0;
            const attendedCount = Math.max(actualCount, Number(d.presentCount) || 0);
            const startMs = d.startTime && d.startTime.seconds ? d.startTime.seconds * 1000 : 0;
            sessions.push({
              id: r.id,
              courseId: d.courseId || "",
              courseName: d.courseName || d.courseCode || d.courseId || "—",
              courseCode: d.courseCode || "",
              doctorId: d.doctorId || "",
              doctorName: d.doctorName || d.hostName || "—",
              hostRole: d.hostRole || (d.sessionType === "section" ? "ta" : "doctor"),
              sessionType: d.sessionType || (d.hostRole === "ta" ? "section" : "lecture"),
              lectureNumber: d.lectureNumber || d.sectionNumber || 1,
              status: d.finalized || d.status === "closed" ? "closed" : "active",
              startedAtDate: d.startedAtDate || "",
              startMs,
              attendedCount,
              totalEnrolled: Number(d.totalEnrolled) || 0,
              suspiciousCount: sessionSuspiciousMap.get(r.id) || 0,
            });
          } catch {}
        }
        sessions.sort((a, b) => (b.startMs || 0) - (a.startMs || 0));

        const staffByUid = new Map();
        const staffByEmail = new Map();
        const upsertStaff = (uid, email, patch) => {
          const cleanEmail = String(email || "").trim().toLowerCase();
          let obj = (uid && staffByUid.get(uid)) || (cleanEmail && staffByEmail.get(cleanEmail));
          if (!obj) {
            obj = {
              uid: uid || cleanEmail || ("s_" + Math.random().toString(36).slice(2, 8)),
              email: cleanEmail,
              name: patch.name || cleanEmail || "عضو هيئة تدريس",
              role: patch.role || "doctor",
              loginCount: 0,
              lastLoginAt: 0,
              lastActiveAt: 0,
              readsCount: 0,
              writesCount: 0,
              deletesCount: 0,
              sessionsCount: 0,
              activeSessionsCount: 0,
              totalStudentsAttended: 0,
              lastIpCountry: "",
            };
          }
          Object.assign(obj, patch);
          if (obj.uid) staffByUid.set(obj.uid, obj);
          if (obj.email) staffByEmail.set(obj.email, obj);
          return obj;
        };

        for (const u of authUsersRes.results || []) {
          upsertStaff(u.uid, u.email, { uid: u.uid, email: String(u.email || "").toLowerCase(), role: u.role || "doctor" });
        }
        for (const r of staffDocsRes.results || []) {
          try {
            const d = JSON.parse(r.data);
            upsertStaff(d.uid || r.id, d.email, {
              name: d.name || d.fullName || d.email || r.id,
              role: d.role || "doctor",
              email: String(d.email || "").toLowerCase(),
            });
          } catch {}
        }
        for (const u of usageRes.results || []) {
          upsertStaff(u.uid, u.email, {
            loginCount: Number(u.login_count) || 0,
            lastLoginAt: Number(u.last_login_at) || 0,
            lastActiveAt: Number(u.last_active_at) || 0,
            readsCount: Number(u.reads_count) || 0,
            writesCount: Number(u.writes_count) || 0,
            deletesCount: Number(u.deletes_count) || 0,
            lastIpCountry: u.last_ip_country || "",
          });
        }

        const staffList = Array.from(new Set(staffByUid.values()));
        for (const s of sessions) {
          const owner =
            (s.doctorId && staffByUid.get(s.doctorId)) ||
            staffList.find((st) => st.name && s.doctorName && st.name.trim() === s.doctorName.trim());
          if (owner) {
            owner.sessionsCount += 1;
            if (s.status === "active") owner.activeSessionsCount += 1;
            owner.totalStudentsAttended += s.attendedCount;
          }
        }
        staffList.sort((a, b) => (b.lastActiveAt || 0) - (a.lastActiveAt || 0) || b.sessionsCount - a.sessionsCount);

        const collections = (colCountsRes.results || []).map((c) => ({ col: c.col, count: Number(c.cnt) || 0 }));
        const totalDocs = collections.reduce((acc, x) => acc + x.count, 0);
        const totalReads = staffList.reduce((acc, x) => acc + x.readsCount, 0);
        const totalWrites = staffList.reduce((acc, x) => acc + x.writesCount, 0);
        const totalDeletes = staffList.reduce((acc, x) => acc + x.deletesCount, 0);

        return jsonRes({
          ok: true,
          serverTimeMs: Date.now(),
          quotas: { dailyReadsLimit: 5000000, dailyWritesLimit: 100000, dailyRequestsLimit: 100000 },
          totals: {
            totalStaff: staffList.filter((s) => s.role !== "admin").length,
            loggedInStaff: staffList.filter((s) => s.role !== "admin" && s.loginCount > 0).length,
            totalSessions: sessions.length,
            activeSessionsNow: sessions.filter((s) => s.status === "active").length,
            totalAttended: sessions.reduce((acc, s) => acc + s.attendedCount, 0),
            totalDocs,
            totalReads,
            totalWrites,
            totalDeletes,
          },
          staff: staffList,
          sessions: sessions.slice(0, 120),
          collections,
          recentLogs: logsRes.results || [],
        });
      }

      // 6.8 LMS Routes (Student Course Hub + Lecture Materials + Online Quizzes)
      const pushResponse = await handlePushRoutes(request, env, path, getAuthUser, jsonRes, ctx);
      if (pushResponse) return pushResponse;

      const lmsResponse = await handleLmsRoutes(request, env, path, getAuthUser, jsonRes, trackStaffActivity, ctx);
      if (lmsResponse) return lmsResponse;

      // 7. Generic Firestore-Compatible Document Engine (for Seamless Migration)
      if (path === "/api/docs/get" && request.method === "POST") {
        const user = await getAuthUser(request, env);
        const { col, id } = await request.json();
        if (!canReadCol(user, col, true)) return jsonRes({ error: "Missing or insufficient permissions." }, 403);
        const row = await env.DB.prepare("SELECT id, data FROM docs WHERE col = ? AND id = ?").bind(String(col), String(id)).first();
        // MUC_ENDURANCE_V10: Skip D1 write logging on read polls to protect daily write quota
        if (!row) return jsonRes({ exists: false, id: String(id), data: null });
        return jsonRes({ exists: true, id: row.id, data: JSON.parse(row.data) });
      }

      if (path === "/api/docs/query" && request.method === "POST") {
        const user = await getAuthUser(request, env);
        const { col, filters = [], countOnly = false } = await request.json();
        if (!canReadCol(user, col, false)) return jsonRes({ error: "Missing or insufficient permissions." }, 403);
        if (checkStaffQueryBurst(user)) {
          return jsonRes({ error: "تم تجاوز معدل الاستعلامات المسموح (حماية للسيرفر). يرجى الانتظار دقيقة ثم المحاولة." }, 429);
        }

        if (countOnly && filters.length === 0) {
          const cRow = await env.DB.prepare("SELECT COUNT(*) as cnt FROM docs WHERE col = ?").bind(String(col)).first();
          return jsonRes({ count: cRow ? cRow.cnt : 0 });
        }

        if (String(col) === "attendance_records" && Array.isArray(filters) && filters.length > 0) {
          const fastRes = await queryAttendanceIdxFast(env, filters, countOnly);
          if (fastRes) return jsonRes(fastRes);
        }

        const rows = await env.DB.prepare("SELECT id, data FROM docs WHERE col = ?").bind(String(col)).all();
        const matched = [];
        for (const r of rows.results || []) {
          const parsed = JSON.parse(r.data);
          let ok = true;
          for (const f of filters) {
            if (!matchesFilter(r.id, parsed, f)) {
              ok = false;
              break;
            }
          }
          if (ok) matched.push({ id: r.id, data: parsed });
        }

        if (countOnly) return jsonRes({ count: matched.length });
        return jsonRes({ docs: matched });
      }

      if (path === "/api/docs/write" && request.method === "POST") {
        const user = await getAuthUser(request, env);
        const { ops = [] } = await request.json();
        if (!Array.isArray(ops) || ops.length === 0) return jsonRes({ ok: true, count: 0 });

        const nowMs = Date.now();
        const stmts = [];
        const allowedCourses = await getAllowedCourseIdsForStaff(env, user);

        for (const op of ops) {
          const col = String(op.col || "");
          const id = String(op.id || randomHex(10));
          if (!canWriteCol(user, col)) return jsonRes({ error: `Permission denied for ${col}` }, 403);
          const denyReason = await assertWriteAllowed(env, user, op, allowedCourses);
          if (denyReason) return jsonRes({ error: denyReason }, 403);

          if (col === "attendance_records") await ensureAttendanceIdx(env);
          if (op.type === "delete") {
            stmts.push(env.DB.prepare("DELETE FROM docs WHERE col = ? AND id = ?").bind(col, id));
            if (col === "attendance_records") {
              stmts.push(env.DB.prepare("DELETE FROM attendance_idx WHERE id = ?").bind(id));
            }
          } else if (op.type === "set" && !op.merge) {
            const cleanData = deepMergeDoc({}, op.data || {}, nowMs);
            const cleanJson = JSON.stringify(cleanData);
            stmts.push(
              env.DB.prepare("INSERT OR REPLACE INTO docs (col, id, data, updated_at) VALUES (?, ?, ?, ?)")
                .bind(col, id, cleanJson, nowMs)
            );
            if (col === "attendance_records") {
              stmts.push(
                env.DB.prepare("INSERT OR REPLACE INTO attendance_idx (id, session_id, course_id, student_id, data, updated_at) VALUES (?, ?, ?, ?, ?, ?)")
                  .bind(id, String(cleanData.sessionId || ""), String(cleanData.courseId || ""), String(cleanData.studentId || cleanData.student_id || ""), cleanJson, nowMs)
              );
            }
          } else {
            const existing = await env.DB.prepare("SELECT data FROM docs WHERE col = ? AND id = ?").bind(col, id).first();
            const baseObj = existing ? JSON.parse(existing.data) : {};
            const merged = deepMergeDoc(baseObj, op.data || {}, nowMs);
            const mergedJson = JSON.stringify(merged);
            stmts.push(
              env.DB.prepare("INSERT OR REPLACE INTO docs (col, id, data, updated_at) VALUES (?, ?, ?, ?)")
                .bind(col, id, mergedJson, nowMs)
            );
            if (col === "attendance_records") {
              stmts.push(
                env.DB.prepare("INSERT OR REPLACE INTO attendance_idx (id, session_id, course_id, student_id, data, updated_at) VALUES (?, ?, ?, ?, ?, ?)")
                  .bind(id, String(merged.sessionId || ""), String(merged.courseId || ""), String(merged.studentId || merged.student_id || ""), mergedJson, nowMs)
              );
            }
          }
        }

        // Execute in chunks of 80 statements (safe D1 batch limit)
        for (let i = 0; i < stmts.length; i += 80) {
          await env.DB.batch(stmts.slice(i, i + 80));
        }
        if (ops.some((o) => ["courses", "attendance_sessions", "course_grades"].includes(String(o.col || "")))) {
          invalidateSharedHubCache();
        }
        for (const op of ops) {
          if (String(op.col || "") === "course_grades" && op.type !== "delete" && op.id) {
            notifyCourseGradesUpdated(env, String(op.id), ctx);
          }
        }

        if (user && !user.isAnonymous) {
          let wCnt = 0, dCnt = 0, sOpen = 0;
          const colsSet = new Set();
          let specialAction = "DATA_WRITE";
          let specialDetail = "";
          for (const op of ops) {
            colsSet.add(op.col);
            if (op.type === "delete") dCnt++; else wCnt++;
            if (op.col === "attendance_sessions" && op.data) {
              if (op.type === "set" && !op.merge && op.data.status !== "closed") {
                sOpen++;
                specialAction = "SESSION_OPEN";
                specialDetail = `فتح ${op.data.sessionType === "section" ? "سكشن" : "محاضرة"} #${op.data.lectureNumber || ""} — ${op.data.courseName || op.data.courseCode || ""}`;
              } else if (op.data.status === "closed" || op.data.finalized) {
                specialAction = "SESSION_CLOSE";
                specialDetail = `إغلاق جلسة (${op.id})`;
              }
            }
          }
          const colsStr = Array.from(colsSet).join(", ");
          if (!specialDetail) specialDetail = `تحديث ${wCnt} وحذف ${dCnt} في (${colsStr})`;
          await trackStaffActivity(env, user, specialAction, colsStr, specialDetail, { writes: wCnt, deletes: dCnt, sessions: sOpen }, request);
        }
        return jsonRes({ ok: true, count: ops.length });
      }

      return jsonRes({ error: "Not found" }, 404);
    } catch (err) {
      return jsonRes({ error: err.message || "Internal server error" }, 500);
    }
  },
};
