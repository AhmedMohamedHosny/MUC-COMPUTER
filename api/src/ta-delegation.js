// MUC CSAI Server-Side Granular TA Delegation Enforcement Engine (v17.13)
function parseJsonSafe(str, fallback = {}) {
  try { return JSON.parse(str || ""); } catch { return fallback; }
}

function getExpiryMs(exp) {
  if (!exp) return 0;
  if (typeof exp === "number") return exp;
  if (typeof exp === "object" && Number.isFinite(Number(exp.seconds))) {
    return Number(exp.seconds) * 1000;
  }
  const parsed = Date.parse(String(exp));
  return Number.isFinite(parsed) ? parsed : 0;
}

export async function getActiveTADelegations(env, courseId, caller) {
  if (!caller || caller.isAnonymous || !courseId) return [];
  const col = `courses/${String(courseId).trim()}/ta_permissions`;
  const uid = String(caller.uid || "").trim();
  const emailLow = String(caller.email || "").trim().toLowerCase();
  const now = Date.now();

  const res = await env.DB.prepare("SELECT id, data FROM docs WHERE col = ?").bind(col).all().catch(() => ({ results: [] }));
  const active = [];
  for (const row of res.results || []) {
    const p = parseJsonSafe(row.data, null);
    if (!p || typeof p !== "object") continue;
    if (String(p.status || "").toUpperCase() === "REVOKED") continue;

    const pUid = String(p.taUid || "").trim();
    const pMail = String(p.taEmail || "").trim().toLowerCase();
    const isMatch = (uid && pUid && pUid === uid) || (emailLow && pMail && pMail === emailLow);
    if (!isMatch) continue;

    const expMs = getExpiryMs(p.expiresAt);
    if (expMs > 0 && now > expMs) continue;

    active.push({
      id: row.id,
      courseId: String(courseId),
      module: String(p.module || ""),
      action: String(p.action || "view"),
      scopeType: String(p.scopeType || "specific_groups"),
      groupIds: Array.isArray(p.groupIds) ? p.groupIds : [],
      studentIds: Array.isArray(p.studentIds) ? p.studentIds : [],
      gradeColumnIds: Array.isArray(p.gradeColumnIds) ? p.gradeColumnIds : [],
      expiresAtMs: expMs || 0,
      remainingHours: expMs > 0 ? Math.max(0, Math.ceil((expMs - now) / 3600000)) : null,
      grantedByName: String(p.grantedByName || "")
    });
  }
  return active;
}

export async function requireTADelegation(env, courseId, caller, moduleName, allowedActions = ["edit"]) {
  if (!caller || caller.isAnonymous) {
    return { allowed: false, error: "Unauthorized" };
  }
  const role = String(caller.role || "").toLowerCase();
  if (role === "admin" || role === "coordinator" || role === "doctor") {
    return { allowed: true, isFullOwner: true, perms: [] };
  }
  if (role !== "ta") {
    return { allowed: false, error: "Forbidden" };
  }

  const perms = await getActiveTADelegations(env, courseId, caller);
  const matched = perms.filter((p) => {
    const modOk = p.module === moduleName || p.module === "all";
    const actOk = allowedActions.includes(p.action) || p.action === "all";
    return modOk && actOk;
  });

  if (matched.length > 0) {
    return { allowed: true, isFullOwner: false, perms: matched };
  }

  const modAr = {
    materials: "\u0631\u0641\u0639 \u0648\u0625\u062f\u0627\u0631\u0629 \u0627\u0644\u0645\u062d\u0627\u0636\u0631\u0627\u062a \u0648\u0627\u0644\u0645\u0644\u0641\u0627\u062a",
    quizzes: "\u0625\u0646\u0634\u0627\u0621 \u0648\u0625\u062f\u0627\u0631\u0629 \u0627\u0644\u0627\u062e\u062a\u0628\u0627\u0631\u0627\u062a \u0627\u0644\u0625\u0644\u0643\u062a\u0631\u0648\u0646\u064a\u0629",
    announcements: "\u0646\u0634\u0631 \u0648\u0625\u062f\u0627\u0631\u0629 \u0625\u0639\u0644\u0627\u0646\u0627\u062a \u0627\u0644\u0645\u0642\u0631\u0631",
    warnings: "\u0625\u0635\u062f\u0627\u0631 \u0627\u0644\u0625\u0646\u0630\u0627\u0631\u0627\u062a \u0627\u0644\u062a\u0623\u062f\u064a\u0628\u064a\u0629",
    students: "\u062a\u0639\u062f\u064a\u0644 \u0642\u0648\u0627\u0626\u0645 \u0627\u0644\u0637\u0644\u0627\u0628 \u0648\u0627\u0644\u0645\u062c\u0645\u0648\u0639\u0627\u062a",
    grades: "\u062a\u0639\u062f\u064a\u0644 \u0634\u064a\u062a \u0627\u0644\u062f\u0631\u062c\u0627\u062a",
    attendance: "\u062a\u0639\u062f\u064a\u0644 \u0633\u062c\u0644\u0627\u062a \u0627\u0644\u062d\u0636\u0648\u0631"
  };

  return {
    allowed: false,
    isFullOwner: false,
    perms: [],
    error: `\u0647\u0630\u0627 \u0627\u0644\u0625\u062c\u0631\u0627\u0621 (${modAr[moduleName] || moduleName}) \u064a\u062a\u0637\u0644\u0628 \u062a\u0641\u0648\u064a\u0636\u0627\u064b \u0646\u0634\u0637\u0627\u064b \u0645\u0646 \u0623\u0633\u062a\u0627\u0630 \u0627\u0644\u0645\u0642\u0631\u0631.`
  };
}

export async function hasAnyTADelegation(env, caller, moduleName, allowedActions = ["edit"]) {
  if (!caller || caller.isAnonymous) return false;
  const role = String(caller.role || "").toLowerCase();
  if (role === "admin" || role === "coordinator" || role === "doctor") return true;
  if (role !== "ta") return false;

  const uid = String(caller.uid || "").trim();
  const emailLow = String(caller.email || "").trim().toLowerCase();
  const now = Date.now();
  const res = await env.DB.prepare("SELECT data FROM docs WHERE col LIKE 'courses/%/ta_permissions'").all().catch(() => ({ results: [] }));
  for (const row of res.results || []) {
    const p = parseJsonSafe(row.data, null);
    if (!p || String(p.status || "").toUpperCase() === "REVOKED") continue;
    const isMatch = (uid && String(p.taUid || "") === uid) || (emailLow && String(p.taEmail || "").toLowerCase() === emailLow);
    if (!isMatch) continue;
    const expMs = getExpiryMs(p.expiresAt);
    if (expMs > 0 && now > expMs) continue;
    if ((p.module === moduleName || p.module === "all") && (allowedActions.includes(p.action) || p.action === "all")) {
      return true;
    }
  }
  return false;
}

export async function handleMyDelegationsRoute(request, env, path, getAuthUser, jsonRes) {
  if (!path.startsWith("/api/lms/ta-permissions/my/") || request.method !== "GET") return null;
  const caller = await getAuthUser(request, env);
  if (!caller || caller.isAnonymous) return jsonRes({ error: "Unauthorized" }, 401);

  const courseId = decodeURIComponent(path.slice("/api/lms/ta-permissions/my/".length)).trim();
  const role = String(caller.role || "").toLowerCase();
  const isFullOwner = role === "admin" || role === "coordinator" || role === "doctor";

  if (isFullOwner) {
    return jsonRes({
      ok: true,
      role,
      courseId,
      isFullOwner: true,
      activePerms: [],
      can: { materials: true, quizzes: true, announcements: true, grades: true, attendance: true, warnings: true, students: true }
    });
  }

  const activePerms = await getActiveTADelegations(env, courseId, caller);
  const has = (mod, acts) => activePerms.some((p) => (p.module === mod || p.module === "all") && (acts.includes(p.action) || p.action === "all"));

  return jsonRes({
    ok: true,
    role,
    courseId,
    isFullOwner: false,
    activePerms,
    can: {
      materials: has("materials", ["edit"]),
      quizzes: has("quizzes", ["edit"]),
      announcements: has("announcements", ["edit"]),
      grades: has("grades", ["edit"]),
      attendance: has("attendance", ["edit"]),
      warnings: has("warnings", ["issue", "edit"]),
      students: has("students", ["edit"])
    }
  });
}
