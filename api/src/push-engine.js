// MUC CSAI Real Web Push Engine (RFC 8291 aes128gcm + RFC 8292 VAPID ES256 — Zero Dependencies)
// Isolated D1 tables: push_vapid_keys (never accessible via /api/docs/*) & push_subscriptions

const TE = new TextEncoder();
let _pushTablesReady = false;
let _vapidMemCache = null;

function u8ToB64Url(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function b64UrlToU8(str) {
  const s = String(str || "").replace(/-/g, "+").replace(/_/g, "/");
  const pad = s + "=".repeat((4 - (s.length % 4)) % 4);
  const bin = atob(pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function concatU8(...arrs) {
  let len = 0;
  for (const a of arrs) len += a.length;
  const out = new Uint8Array(len);
  let off = 0;
  for (const a of arrs) {
    out.set(a, off);
    off += a.length;
  }
  return out;
}

async function hmacSha256(keyBytes, dataBytes) {
  const k = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, dataBytes));
}

export async function ensurePushTables(env) {
  if (_pushTablesReady) return;
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS push_vapid_keys (id TEXT PRIMARY KEY, public_key TEXT NOT NULL, private_jwk TEXT NOT NULL, created_at INTEGER NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS push_subscriptions (endpoint TEXT PRIMARY KEY, student_id TEXT NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL, device_label TEXT DEFAULT '', updated_at INTEGER NOT NULL)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_push_sub_student ON push_subscriptions(student_id)")
  ]);
  _pushTablesReady = true;
}

export async function getOrCreateVapidKeys(env) {
  if (_vapidMemCache) return _vapidMemCache;
  await ensurePushTables(env);
  const row = await env.DB.prepare("SELECT public_key, private_jwk FROM push_vapid_keys WHERE id = 'default'").first();
  if (row && row.public_key && row.private_jwk) {
    const jwk = JSON.parse(row.private_jwk);
    const privateKey = await crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
    _vapidMemCache = { publicKey: row.public_key, privateKey };
    return _vapidMemCache;
  }

  const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const rawPub = new Uint8Array(await crypto.subtle.exportKey("raw", kp.publicKey));
  const privJwk = await crypto.subtle.exportKey("jwk", kp.privateKey);
  const publicKey = u8ToB64Url(rawPub);

  await env.DB.prepare(
    "INSERT OR IGNORE INTO push_vapid_keys (id, public_key, private_jwk, created_at) VALUES ('default', ?, ?, ?)"
  ).bind(publicKey, JSON.stringify(privJwk), Date.now()).run();

  const saved = await env.DB.prepare("SELECT public_key, private_jwk FROM push_vapid_keys WHERE id = 'default'").first();
  const finalJwk = JSON.parse(saved.private_jwk);
  const finalPriv = await crypto.subtle.importKey("jwk", finalJwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  _vapidMemCache = { publicKey: saved.public_key, privateKey: finalPriv };
  return _vapidMemCache;
}

async function buildVapidAuthHeader(endpoint, vapid) {
  const aud = new URL(endpoint).origin;
  const headerB64 = u8ToB64Url(TE.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const payloadB64 = u8ToB64Url(TE.encode(JSON.stringify({
    aud,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: "mailto:csai.support@muc.edu.eg"
  })));
  const signingInput = `${headerB64}.${payloadB64}`;
  const sigBuf = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, vapid.privateKey, TE.encode(signingInput));
  const jwt = `${signingInput}.${u8ToB64Url(new Uint8Array(sigBuf))}`;
  return `vapid t=${jwt}, k=${vapid.publicKey}`;
}

async function encryptWebPushPayload(plaintextStr, p256dhB64u, authB64u) {
  const uaPublicBytes = b64UrlToU8(p256dhB64u);
  const authSecret = b64UrlToU8(authB64u);
  if (uaPublicBytes.length !== 65 || authSecret.length < 16) {
    throw new Error("Invalid push subscription keys");
  }

  const uaPublicKey = await crypto.subtle.importKey("raw", uaPublicBytes, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const asKeyPair = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPublicBytes = new Uint8Array(await crypto.subtle.exportKey("raw", asKeyPair.publicKey));

  const ecdhBits = await crypto.subtle.deriveBits({ name: "ECDH", public: uaPublicKey }, asKeyPair.privateKey, 256);
  const ecdhSecret = new Uint8Array(ecdhBits);

  const salt = crypto.getRandomValues(new Uint8Array(16));

  const prkKey = await hmacSha256(authSecret, ecdhSecret);
  const keyInfo = concatU8(TE.encode("WebPush: info\0"), uaPublicBytes, asPublicBytes, new Uint8Array([1]));
  const ikm = await hmacSha256(prkKey, keyInfo);

  const prk = await hmacSha256(salt, ikm);
  const cek = (await hmacSha256(prk, concatU8(TE.encode("Content-Encoding: aes128gcm\0"), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmacSha256(prk, concatU8(TE.encode("Content-Encoding: nonce\0"), new Uint8Array([1])))).slice(0, 12);

  const padded = concatU8(TE.encode(plaintextStr), new Uint8Array([2]));
  const aesKey = await crypto.subtle.importKey("raw", cek, { name: "AES-GCM" }, false, ["encrypt"]);
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, aesKey, padded));

  const header = new Uint8Array(16 + 4 + 1 + asPublicBytes.length);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, 4096, false);
  header[20] = asPublicBytes.length;
  header.set(asPublicBytes, 21);

  return concatU8(header, ciphertext);
}

export async function sendWebPushToSub(env, sub, payloadObj) {
  try {
    const vapid = await getOrCreateVapidKeys(env);
    const authHeader = await buildVapidAuthHeader(sub.endpoint, vapid);
    const bodyBytes = await encryptWebPushPayload(JSON.stringify(payloadObj), sub.p256dh, sub.auth);

    const res = await fetch(sub.endpoint, {
      method: "POST",
      headers: {
        Authorization: authHeader,
        "Content-Encoding": "aes128gcm",
        "Content-Type": "application/octet-stream",
        TTL: "86400",
        Urgency: "high"
      },
      body: bodyBytes
    });

    if (res.status === 404 || res.status === 410) {
      await env.DB.prepare("DELETE FROM push_subscriptions WHERE endpoint = ?").bind(sub.endpoint).run().catch(() => {});
      return { ok: false, expired: true, status: res.status };
    }
    return { ok: res.ok, status: res.status };
  } catch (err) {
    return { ok: false, status: 0, error: String(err && err.message || err) };
  }
}

export async function notifyStudent(env, studentId, payloadObj) {
  await ensurePushTables(env);
  const rows = await env.DB.prepare("SELECT * FROM push_subscriptions WHERE student_id = ?").bind(String(studentId)).all();
  const subs = rows.results || [];
  if (!subs.length) return { sent: 0, failed: 0 };
  const results = await Promise.all(subs.map((s) => sendWebPushToSub(env, s, payloadObj)));
  return {
    sent: results.filter((r) => r.ok).length,
    failed: results.filter((r) => !r.ok).length,
    statuses: results.map((r) => r.status)
  };
}

export async function notifyCourseStudents(env, courseId, payloadObj) {
  try {
    await ensurePushTables(env);
    const subRows = await env.DB.prepare("SELECT * FROM push_subscriptions").all();
    const allSubs = subRows.results || [];
    if (!allSubs.length) return { sent: 0, total: 0 };

    const cid = String(courseId || "").trim();
    let courseName = payloadObj.courseName || "";
    if (!courseName && cid) {
      const cRow = await env.DB.prepare("SELECT data FROM docs WHERE col = 'courses' AND id = ?").bind(cid).first().catch(() => null);
      if (cRow && cRow.data) {
        try {
          const co = JSON.parse(cRow.data);
          courseName = co.courseName || co.name || co.courseCode || "";
        } catch {}
      }
    }

    const uniqueSids = [...new Set(allSubs.map((s) => String(s.student_id)))];
    const enrolledSet = new Set();
    for (let i = 0; i < uniqueSids.length; i += 40) {
      const batch = uniqueSids.slice(i, i + 40);
      const placeholders = batch.map(() => "?").join(",");
      const stRows = await env.DB.prepare(
        `SELECT id, data FROM docs WHERE col = 'students' AND id IN (${placeholders})`
      ).bind(...batch).all();
      for (const r of stRows.results || []) {
        try {
          const sd = JSON.parse(r.data || "{}");
          const enr = Array.isArray(sd.enrolledCourses) ? sd.enrolledCourses.map(String) : [];
          if (!cid || enr.includes(cid)) enrolledSet.add(String(r.id));
        } catch {}
      }
    }

    const targets = allSubs.filter((s) => enrolledSet.has(String(s.student_id)));
    if (!targets.length) return { sent: 0, total: 0 };

    const finalPayload = {
      title: courseName && !String(payloadObj.title || "").includes(courseName)
        ? `${payloadObj.title} — ${courseName}`
        : (payloadObj.title || "بوابة جامعة مايو"),
      body: String(payloadObj.body || "").slice(0, 180),
      url: payloadObj.url || "/",
      tag: payloadObj.tag || `muc-${cid || "general"}-${Date.now()}`,
      ts: Date.now()
    };

    let sent = 0;
    for (let i = 0; i < targets.length; i += 20) {
      const chunk = targets.slice(i, i + 20);
      const res = await Promise.all(chunk.map((s) => sendWebPushToSub(env, s, finalPayload)));
      sent += res.filter((r) => r.ok).length;
    }
    return { sent, total: targets.length };
  } catch {
    return { sent: 0, total: 0 };
  }
}

export async function handlePushRoutes(request, env, path, getAuthUser, jsonRes) {
  if (!path.startsWith("/api/push/")) return null;

  if (path === "/api/push/vapid-public-key" && request.method === "GET") {
    const vapid = await getOrCreateVapidKeys(env);
    return jsonRes({ ok: true, publicKey: vapid.publicKey });
  }

  if (path === "/api/push/subscribe" && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    const studentId = String(body.studentId || "").trim();
    const sub = body.subscription || {};
    const endpoint = String(sub.endpoint || "").trim();
    const p256dh = String(sub.keys && sub.keys.p256dh || "").trim();
    const auth = String(sub.keys && sub.keys.auth || "").trim();
    const deviceLabel = String(body.deviceLabel || request.headers.get("User-Agent") || "").slice(0, 120);

    if (!studentId || !endpoint.startsWith("https://") || !p256dh || !auth) {
      return jsonRes({ error: "بيانات اشتراك الإشعارات غير مكتملة." }, 400);
    }

    const stuExists = await env.DB.prepare("SELECT id FROM docs WHERE col = 'students' AND id = ?").bind(studentId).first();
    if (!stuExists) {
      return jsonRes({ error: "الرقم الجامعي غير مسجّل في قاعدة البيانات." }, 404);
    }

    await ensurePushTables(env);
    await env.DB.prepare(
      "INSERT OR REPLACE INTO push_subscriptions (endpoint, student_id, p256dh, auth, device_label, updated_at) VALUES (?, ?, ?, ?, ?, ?)"
    ).bind(endpoint, studentId, p256dh, auth, deviceLabel, Date.now()).run();

    return jsonRes({ ok: true, subscribed: true });
  }

  if (path === "/api/push/unsubscribe" && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    const endpoint = String(body.endpoint || "").trim();
    if (!endpoint) return jsonRes({ error: "Missing endpoint" }, 400);
    await ensurePushTables(env);
    await env.DB.prepare("DELETE FROM push_subscriptions WHERE endpoint = ?").bind(endpoint).run();
    return jsonRes({ ok: true, unsubscribed: true });
  }

  if (path.startsWith("/api/push/status/") && request.method === "GET") {
    const studentId = decodeURIComponent(path.slice("/api/push/status/".length)).trim();
    if (!studentId) return jsonRes({ ok: true, count: 0 });
    await ensurePushTables(env);
    const row = await env.DB.prepare("SELECT COUNT(*) as cnt FROM push_subscriptions WHERE student_id = ?").bind(studentId).first();
    return jsonRes({ ok: true, count: Number(row && row.cnt) || 0 });
  }

  if (path === "/api/push/test" && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    const studentId = String(body.studentId || "").trim();
    const endpoint = String(body.endpoint || "").trim();
    const caller = await getAuthUser(request, env).catch(() => null);
    const isStaffCaller = Boolean(caller && !caller.isAnonymous && ["admin", "coordinator", "doctor", "ta"].includes(caller.role));

    await ensurePushTables(env);
    if (isStaffCaller && body.courseId) {
      const r = await notifyCourseStudents(env, String(body.courseId), {
        title: body.title || "🔔 إشعار تجريبي — كلية الحاسبات (MUC)",
        body: body.body || "تم تفعيل نظام الإشعارات الفورية بنجاح على جهازك!",
        url: "/"
      });
      return jsonRes({ ok: true, ...r });
    }

    if (!studentId || (!isStaffCaller && !endpoint)) {
      return jsonRes({ error: "بيانات الاختبار غير مكتملة." }, 400);
    }

    const payload = {
      title: "🔔 إشعار فوري من بوابة جامعة مايو (MUC)",
      body: "ممتاز! الإشعارات الفورية تعمل بنجاح على جهازك — ستصلك المحاضرات والإعلانات والدرجات فوراً.",
      url: "/",
      tag: "muc-push-test-" + Date.now()
    };

    if (endpoint && !isStaffCaller) {
      const sub = await env.DB.prepare("SELECT * FROM push_subscriptions WHERE endpoint = ? AND student_id = ?").bind(endpoint, studentId).first();
      if (!sub) return jsonRes({ error: "هذا الجهاز غير مشترك في الإشعارات بعد." }, 404);
      const res = await sendWebPushToSub(env, sub, payload);
      return jsonRes({ ok: res.ok, sent: res.ok ? 1 : 0, status: res.status, error: res.error || "" });
    }

    const r = await notifyStudent(env, studentId, payload);
    return jsonRes({ ok: r.sent > 0, ...r });
  }

  return null;
}
