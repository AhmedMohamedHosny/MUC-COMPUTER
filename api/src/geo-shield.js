// MUC CSAI 7-Layer World-Class Anti-Fake-GPS Shield (v17.10)
let _geoAuditReady = false;

function haversineM(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function countDecimals(num) {
  const s = String(num || "");
  const dot = s.indexOf(".");
  if (dot < 0) return 0;
  return s.slice(dot + 1).replace(/0+$/, "").length;
}

export async function ensureGeoAuditTable(env) {
  if (_geoAuditReady) return;
  await env.DB.prepare(
    "CREATE TABLE IF NOT EXISTS student_geo_audit (" +
    "student_id TEXT PRIMARY KEY, " +
    "last_lat REAL, last_lng REAL, last_acc REAL, last_ip TEXT, last_ts INTEGER, " +
    "spoof_blocks INTEGER DEFAULT 0, last_reason TEXT DEFAULT '')"
  ).run();
  _geoAuditReady = true;
}

export async function handleGeoProbe(request, env, jsonRes) {
  try {
    const body = await request.json().catch(() => ({}));
    const sid = String(body.studentId || "").trim();
    const lat = Number(body.lat);
    const lng = Number(body.lng);
    const acc = Math.max(0, Number(body.accuracy) || 0);
    if (!sid || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      return jsonRes({ ok: true, skipped: true });
    }
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return jsonRes({ ok: false }, 400);
    }

    await ensureGeoAuditTable(env);
    const ip = request.headers.get("CF-Connecting-IP") || request.headers.get("X-Forwarded-For") || "";
    const nowMs = Date.now();
    const prev = await env.DB.prepare("SELECT * FROM student_geo_audit WHERE student_id = ?").bind(sid).first().catch(() => null);

    // Keep previous real outside-campus point if a sudden teleportation just happened within 15 min
    let shouldOverwrite = true;
    if (prev && Number.isFinite(prev.last_lat) && Number.isFinite(prev.last_lng) && prev.last_ts) {
      const dtSec = Math.max(1, (nowMs - Number(prev.last_ts)) / 1000);
      const jumpM = haversineM(Number(prev.last_lat), Number(prev.last_lng), lat, lng);
      const netM = Math.max(0, jumpM - (Number(prev.last_acc) || 0) - acc);
      const speedKmh = (netM / dtSec) * 3.6;
      if (dtSec < 900 && netM > 2500 && speedKmh > 180) {
        shouldOverwrite = false;
      }
    }

    if (shouldOverwrite) {
      await env.DB.prepare(
        "INSERT INTO student_geo_audit (student_id, last_lat, last_lng, last_acc, last_ip, last_ts) " +
        "VALUES (?, ?, ?, ?, ?, ?) " +
        "ON CONFLICT(student_id) DO UPDATE SET last_lat=excluded.last_lat, last_lng=excluded.last_lng, last_acc=excluded.last_acc, last_ip=excluded.last_ip, last_ts=excluded.last_ts"
      ).bind(sid, lat, lng, acc, String(ip).slice(0, 64), nowMs).run().catch(() => {});
    }
    return jsonRes({ ok: true });
  } catch {
    return jsonRes({ ok: true });
  }
}

export async function evaluateAntiFakeGps(env, request, { studentId, lat, lng, accuracy, geoTelemetry }) {
  if (typeof lat !== "number" || typeof lng !== "number" || isNaN(lat) || isNaN(lng)) {
    return {
      allowed: false,
      status: 400,
      error: "\u064a\u062c\u0628 \u0627\u0644\u0633\u0645\u0627\u062d \u0628\u0627\u0644\u0648\u0635\u0648\u0644 \u0644\u0644\u0645\u0648\u0642\u0639 \u0627\u0644\u062c\u063a\u0631\u0627\u0641\u064a (GPS) \u0644\u0644\u062a\u062d\u0642\u0642 \u0645\u0646 \u0648\u062c\u0648\u062f\u0643 \u062f\u0627\u062e\u0644 \u062d\u0631\u0645 \u062c\u0627\u0645\u0639\u0629 \u0645\u0627\u064a\u0648.",
      distanceMeters: null,
      riskScore: 0,
      suspicious: false,
      reasons: []
    };
  }

  const campusLat = Number(env.CAMPUS_LAT || 29.84374);
  const campusLng = Number(env.CAMPUS_LNG || 31.3613829);
  const maxRadius = Number(env.CAMPUS_RADIUS_M || 450);
  const accNum = Number.isFinite(Number(accuracy)) ? Math.max(0, Number(accuracy)) : 50;
  const distanceMeters = Math.round(haversineM(lat, lng, campusLat, campusLng));
  const accAllowance = Math.min(accNum, 150);

  await ensureGeoAuditTable(env);
  const nowMs = Date.now();
  const ip = request.headers.get("CF-Connecting-IP") || request.headers.get("X-Forwarded-For") || "";
  const prev = await env.DB.prepare("SELECT * FROM student_geo_audit WHERE student_id = ?").bind(studentId).first().catch(() => null);

  // Layer 0: Campus Geofence Radius (records outside point to arm Teleportation Trap)
  if (distanceMeters - accAllowance > maxRadius) {
    await env.DB.prepare(
      "INSERT INTO student_geo_audit (student_id, last_lat, last_lng, last_acc, last_ip, last_ts) " +
      "VALUES (?, ?, ?, ?, ?, ?) " +
      "ON CONFLICT(student_id) DO UPDATE SET last_lat=excluded.last_lat, last_lng=excluded.last_lng, last_acc=excluded.last_acc, last_ip=excluded.last_ip, last_ts=excluded.last_ts"
    ).bind(studentId, lat, lng, accNum, String(ip).slice(0, 64), nowMs).run().catch(() => {});

    const distText = distanceMeters >= 1000
      ? `${(distanceMeters / 1000).toFixed(2)} \u0643\u0645`
      : `${distanceMeters} \u0645\u062a\u0631`;
    return {
      allowed: false,
      status: 403,
      error: `\u0623\u0646\u062a \u062e\u0627\u0631\u062c \u062d\u0631\u0645 \u062c\u0627\u0645\u0639\u0629 \u0645\u0627\u064a\u0648 \u0628\u0645\u0633\u0627\u0641\u0629 (${distText}). \u0644\u0627 \u064a\u0645\u0643\u0646 \u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062d\u0636\u0648\u0631 \u0625\u0644\u0627 \u0645\u0646 \u062f\u0627\u062e\u0644 \u0627\u0644\u062c\u0627\u0645\u0639\u0629.`,
      distanceMeters,
      riskScore: 0,
      suspicious: false,
      reasons: []
    };
  }

  let riskScore = 0;
  const reasons = [];
  const tel = geoTelemetry && typeof geoTelemetry === "object" ? geoTelemetry : null;

  // Layer 1: Impossible Travel / Teleportation Velocity Trap
  if (prev && Number.isFinite(prev.last_lat) && Number.isFinite(prev.last_lng) && prev.last_ts) {
    const dtSec = Math.max(1, (nowMs - Number(prev.last_ts)) / 1000);
    if (dtSec <= 1200) {
      const jumpM = haversineM(Number(prev.last_lat), Number(prev.last_lng), lat, lng);
      const netM = Math.max(0, jumpM - (Number(prev.last_acc) || 0) - accNum);
      const speedKmh = (netM / dtSec) * 3.6;
      if (netM > 2500 && speedKmh > 180) {
        riskScore += 80;
        reasons.push(`\u0627\u0646\u062a\u0642\u0627\u0644 \u062c\u063a\u0631\u0627\u0641\u064a \u0641\u0648\u0631\u064a \u0645\u0633\u062a\u062d\u064a\u0644 (Fake GPS) (${(netM / 1000).toFixed(1)} km / ${Math.round(dtSec)}s)`);
      }
    }
  }

  // Layer 2: Browser Geolocation API Tampering / Automation
  if (tel && (tel.geoNative === false || tel.webdriver === true)) {
    riskScore += 75;
    reasons.push("\u062a\u0644\u0627\u0639\u0628 \u0628\u0648\u0627\u062c\u0647\u0629 \u062a\u062d\u062f\u064a\u062f \u0627\u0644\u0645\u0648\u0642\u0639 \u0641\u064a \u0627\u0644\u0645\u062a\u0635\u0641\u062d (Mock API / WebDriver)");
  }

  // Layer 3: Cloudflare Edge Country & IP Geolocation Cross-Check
  const cf = request.cf || {};
  if (cf.country && cf.country !== "EG") {
    riskScore += 65;
    reasons.push(`\u0627\u062a\u0635\u0627\u0644 VPN \u0623\u0648 \u0634\u0628\u0643\u0629 \u062e\u0627\u0631\u062c \u0645\u0635\u0631 (${cf.country})`);
  } else if (cf.latitude && cf.longitude) {
    const ipLat = Number(cf.latitude);
    const ipLng = Number(cf.longitude);
    if (Number.isFinite(ipLat) && Number.isFinite(ipLng)) {
      const ipDistKm = haversineM(ipLat, ipLng, campusLat, campusLng) / 1000;
      if (ipDistKm > 180) {
        riskScore += 30;
        reasons.push(`\u0645\u0648\u0642\u0639 \u0634\u0628\u0643\u0629 \u0627\u0644\u0625\u0646\u062a\u0631\u0646\u062a \u0628\u0639\u064a\u062f \u062c\u062f\u0627\u064b \u0639\u0646 \u0646\u0637\u0627\u0642 \u0627\u0644\u0642\u0627\u0647\u0631\u0629 \u0627\u0644\u0643\u0628\u0631\u0649 (${Math.round(ipDistKm)} km)`);
      }
    }
  }

  // Layer 4: Impossible Indoor GPS Precision Physics
  if (accNum <= 1.5) {
    riskScore += 40;
    reasons.push(`\u062f\u0642\u0629 GPS \u0645\u062b\u0627\u0644\u064a\u0629 \u0628\u0634\u0643\u0644 \u063a\u064a\u0631 \u0637\u0628\u064a\u0639\u064a \u062f\u0627\u062e\u0644 \u0645\u0628\u0646\u0649 (${accNum}m)`);
  }

  // Layer 5: Multi-Sample Static Zero-Jitter & Missing Altitude Signature
  if (tel && Array.isArray(tel.samples) && tel.samples.length >= 2) {
    const samples = tel.samples;
    const spanMs = Number(tel.spanMs) || 0;
    const first = samples[0];
    const allSameCoord = samples.every(
      (s) => Math.abs(Number(s.lat) - Number(first.lat)) < 1e-7 && Math.abs(Number(s.lng) - Number(first.lng)) < 1e-7
    );
    const allSameAcc = samples.every((s) => Math.abs(Number(s.acc) - Number(first.acc)) < 0.01);
    const noRealAlt = samples.every((s) => s.alt === null || s.alt === undefined || Number(s.alt) === 0);
    if (spanMs >= 700 && allSameCoord && allSameAcc && noRealAlt) {
      riskScore += 35;
      reasons.push("\u062b\u0628\u0627\u062a \u062a\u0627\u0645 \u063a\u064a\u0631 \u0637\u0628\u064a\u0639\u064a \u0644\u0625\u062d\u062f\u0627\u062b\u064a\u0627\u062a GPS \u0628\u062f\u0648\u0646 \u0630\u0628\u0630\u0628\u0629 \u0623\u0642\u0645\u0627\u0631 (Fake GPS)");
    }
  }

  // Layer 6: Exact Campus-Pin Copy-Paste & Synthetic Rounded Coords
  if (distanceMeters <= 4 && accNum <= 15) {
    riskScore += 35;
    reasons.push("\u0625\u062d\u062f\u0627\u062b\u064a\u0627\u062a \u0645\u0637\u0627\u0628\u0642\u0629 \u0644\u0645\u0631\u0643\u0632 \u0627\u0644\u062c\u0627\u0645\u0639\u0629 \u0628\u0627\u0644\u0645\u0644\u0644\u064a (\u0646\u0633\u062e \u0648\u0644\u0635\u0642)");
  }
  if (countDecimals(lat) <= 4 && countDecimals(lng) <= 4) {
    riskScore += 25;
    reasons.push("\u0625\u062d\u062f\u0627\u062b\u064a\u0627\u062a \u0645\u0642\u0631\u0628\u0629 \u0627\u0635\u0637\u0646\u0627\u0639\u064a\u0627\u064b (Mock Location)");
  }

  // Layer 7: Instant Cold Fix & Timezone Consistency
  if (tel) {
    const fixMs = Number(tel.firstFixMs) || 0;
    if (fixMs > 0 && fixMs < 20) {
      riskScore += 20;
      reasons.push(`\u0627\u0633\u062a\u062c\u0627\u0628\u0629 GPS \u0641\u0648\u0631\u064a\u0629 \u0648\u0647\u0645\u064a\u0629 (${fixMs}ms)`);
    }
    if (tel.timezone && String(tel.timezone) !== "Africa/Cairo") {
      riskScore += 20;
      reasons.push(`\u0627\u0644\u0645\u0646\u0637\u0642\u0629 \u0627\u0644\u0632\u0645\u0646\u064a\u0629 \u063a\u064a\u0631 \u0645\u0637\u0627\u0628\u0642\u0629 \u0644\u0644\u0642\u0627\u0647\u0631\u0629 (${String(tel.timezone).slice(0, 32)})`);
    }
  }

  // Hard Block >= 65 | Suspicious Flag 35..64 | Clean < 35
  if (riskScore >= 65) {
    await env.DB.prepare(
      "INSERT INTO student_geo_audit (student_id, last_lat, last_lng, last_acc, last_ip, last_ts, spoof_blocks, last_reason) " +
      "VALUES (?, ?, ?, ?, ?, ?, 1, ?) " +
      "ON CONFLICT(student_id) DO UPDATE SET spoof_blocks=COALESCE(student_geo_audit.spoof_blocks, 0) + 1, last_reason=excluded.last_reason"
    ).bind(studentId, lat, lng, accNum, String(ip).slice(0, 64), nowMs, reasons.join(" | ").slice(0, 260)).run().catch(() => {});

    await env.DB.prepare(
      "INSERT INTO staff_activity_logs (id, user_uid, user_email, user_name, user_role, action, target, details, ip, created_at) " +
      "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    ).bind(
      `fgeo_${nowMs}_${Math.random().toString(36).slice(2, 7)}`,
      studentId,
      studentId,
      studentId,
      "student",
      "FAKE_GPS_BLOCKED",
      "attendance_checkin",
      `Risk=${riskScore} | ${reasons.join(" + ")}`.slice(0, 300),
      String(ip).slice(0, 64),
      nowMs
    ).run().catch(() => {});

    return {
      allowed: false,
      status: 403,
      code: "FAKE_GPS_DETECTED",
      error: `\u062a\u0645 \u0631\u0641\u0636 \u0627\u0644\u062a\u0633\u062c\u064a\u0644: \u062a\u0645 \u0631\u0635\u062f \u062a\u0644\u0627\u0639\u0628 \u0628\u0627\u0644\u0645\u0648\u0642\u0639 \u0627\u0644\u062c\u063a\u0631\u0627\u0641\u064a (Fake GPS / VPN). \u0623\u0648\u0642\u0641 \u062a\u0637\u0628\u064a\u0642\u0627\u062a \u062a\u0632\u064a\u064a\u0641 \u0627\u0644\u0645\u0648\u0642\u0639 \u0648\u0627\u0644\u0640 VPN \u0648\u062d\u0627\u0648\u0644 \u0645\u0646 \u0645\u0648\u0642\u0639\u0643 \u0627\u0644\u062d\u0642\u064a\u0642\u064a \u062f\u0627\u062e\u0644 \u0627\u0644\u062c\u0627\u0645\u0639\u0629. (Risk ${riskScore}%)`,
      distanceMeters,
      riskScore,
      suspicious: true,
      reasons
    };
  }

  await env.DB.prepare(
    "INSERT INTO student_geo_audit (student_id, last_lat, last_lng, last_acc, last_ip, last_ts) " +
    "VALUES (?, ?, ?, ?, ?, ?) " +
    "ON CONFLICT(student_id) DO UPDATE SET last_lat=excluded.last_lat, last_lng=excluded.last_lng, last_acc=excluded.last_acc, last_ip=excluded.last_ip, last_ts=excluded.last_ts"
  ).bind(studentId, lat, lng, accNum, String(ip).slice(0, 64), nowMs).run().catch(() => {});

  return {
    allowed: true,
    status: 200,
    distanceMeters,
    riskScore,
    suspicious: riskScore >= 35,
    reasons
  };
}
