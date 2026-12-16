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
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function isStaff(user) {
  return Boolean(user && !user.isAnonymous && ["admin", "doctor", "ta"].includes(user.role));
}

function extractSubAnswersAndMeta(rawJson) {
  const parsed = parseJsonSafe(rawJson, {});
  if (parsed && typeof parsed === "object" && parsed.__v2) {
    return { answers: parsed.answers || {}, meta: parsed.meta || {} };
  }
  return { answers: parsed || {}, meta: {} };
}

export async function handleLmsRoutes(request, env, path, getAuthUser, jsonRes, trackStaffActivity) {
  if (!path.startsWith("/api/student/hub/") && !path.startsWith("/api/lms/")) {
    return null;
  }

  // 0. مقررات الدكتور والطلاب المقيدين بها (لواجهة استوديو الدكتور)
  if (path === "/api/lms/doctor/courses" && request.method === "GET") {
    const caller = await getAuthUser(request, env);
    if (!isStaff(caller)) return jsonRes({ error: "غير مصرح" }, 403);

    const [coursesRes, doctorsRes, studentsRes, gradesRes] = await Promise.all([
      env.DB.prepare("SELECT id, data FROM docs WHERE col = 'courses'").all(),
      env.DB.prepare("SELECT id, data FROM docs WHERE col = 'doctors'").all(),
      env.DB.prepare("SELECT id, data FROM docs WHERE col = 'students'").all(),
      env.DB.prepare("SELECT id, data FROM docs WHERE col = 'course_grades'").all(),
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

    const allStudents = (studentsRes.results || []).map((r) => ({ id: r.id, ...parseJsonSafe(r.data, {}) }));
    const gradesMap = new Map((gradesRes.results || []).map((r) => [r.id, parseJsonSafe(r.data, {})]));

    const enriched = myCourses.map((c) => {
      const cid = String(c.id);
      const cCode = String(c.courseCode || "");
      const enrolled = allStudents
        .filter((s) => {
          const list = [
            ...(Array.isArray(s.enrolledCourses) ? s.enrolledCourses : []),
            ...(Array.isArray(s.courses) ? s.courses : []),
            ...(Array.isArray(s.courseIds) ? s.courseIds : []),
          ].map(String);
          return list.includes(cid) || (cCode && list.includes(cCode));
        })
        .map((s) => ({ id: String(s.studentId || s.id), name: s.name || s.fullName || String(s.id) }))
        .sort((a, b) => a.id.localeCompare(b.id));

      const gDoc = gradesMap.get(cid) || {};
      return {
        id: cid,
        courseCode: c.courseCode || cid,
        courseName: c.courseName || c.name || cid,
        doctorName: c.doctorName || (docEntry && docEntry.name) || caller.email,
        studentsCount: enrolled.length,
        students: enrolled,
        grades: gDoc.grades || {},
      };
    });

    return jsonRes({ ok: true, courses: enriched });
  }

  // 0.5 حفظ الدرجات اليدوية لمقرر (أعمال سنة / ميدتيرم / عملي / بونص)
  if (path === "/api/lms/grades/save" && request.method === "POST") {
    const caller = await getAuthUser(request, env);
    if (!isStaff(caller)) return jsonRes({ error: "غير مصرح" }, 403);
    const body = await request.json().catch(() => ({}));
    const courseId = String(body.courseId || "").trim();
    const gradesPatch = body.grades && typeof body.grades === "object" ? body.grades : {};
    if (!courseId) return jsonRes({ error: "معرّف المقرر مطلوب" }, 400);

    const existing = await env.DB.prepare("SELECT data FROM docs WHERE col = 'course_grades' AND id = ?").bind(courseId).first();
    const prevDoc = existing ? parseJsonSafe(existing.data, {}) : {};
    const mergedGrades = { ...(prevDoc.grades || {}) };
    for (const [sid, vals] of Object.entries(gradesPatch)) {
      mergedGrades[sid] = { ...(mergedGrades[sid] || {}), ...(vals || {}) };
    }

    const newDoc = {
      ...prevDoc,
      id: courseId,
      courseId,
      grades: mergedGrades,
      updatedBy: caller.email || caller.uid,
      updatedAtMs: Date.now(),
    };

    await env.DB.prepare(
      "INSERT INTO docs (col, id, data, updated_at) VALUES ('course_grades', ?, ?, ?) ON CONFLICT(col, id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at"
    ).bind(courseId, JSON.stringify(newDoc), Date.now()).run();

    await trackStaffActivity(env, caller, "DATA_WRITE", "course_grades", `تحديث درجات مقرر ${courseId} (${Object.keys(gradesPatch).length} طالب)`, { writes: 1 }, request);
    return jsonRes({ ok: true });
  }

  // 1. بوابة الطالب المجمّعة لكل مواده (Course Hub)
  if (path.startsWith("/api/student/hub/") && request.method === "GET") {
    const studentId = decodeURIComponent(path.slice("/api/student/hub/".length)).trim();
    if (!studentId) return jsonRes({ error: "الرقم الجامعي مطلوب" }, 400);

    const [
      studentRow,
      coursesRes,
      sessionsRes,
      recordsRes,
      gradesRes,
      materialsRes,
      quizzesRes,
      subsRes,
    ] = await Promise.all([
      env.DB.prepare("SELECT id, data FROM docs WHERE col = 'students' AND id = ?").bind(studentId).first(),
      env.DB.prepare("SELECT id, data FROM docs WHERE col = 'courses'").all(),
      env.DB.prepare("SELECT id, data FROM docs WHERE col = 'attendance_sessions'").all(),
      env.DB.prepare("SELECT id, data FROM docs WHERE col = 'attendance_records'").all(),
      env.DB.prepare("SELECT id, data FROM docs WHERE col = 'course_grades'").all(),
      env.DB.prepare("SELECT * FROM course_materials ORDER BY lecture_number ASC, created_at DESC").all(),
      env.DB.prepare("SELECT * FROM quizzes WHERE is_published = 1 ORDER BY created_at DESC").all(),
      env.DB.prepare("SELECT * FROM quiz_submissions WHERE student_id = ?").bind(studentId).all(),
    ]);

    if (!studentRow) {
      return jsonRes({ error: "الرقم الجامعي غير مسجل في المنظومة بعد. تواصل مع إدارة الكلية." }, 404);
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

    const allGradesDocs = (gradesRes.results || []).map((r) => ({ id: r.id, ...parseJsonSafe(r.data, {}) }));
    const allMaterials = materialsRes.results || [];
    const allQuizzes = quizzesRes.results || [];
    const subByQuiz = new Map((subsRes.results || []).map((s) => [s.quiz_id, s]));
    const nowMs = Date.now();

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
          date: s.startedAtDate || (startMs ? new Date(startMs).toLocaleDateString("ar-EG") : "—"),
          status: present ? "present" : "absent",
          isOpen: !(s.finalized || s.status === "closed"),
          method: rec ? rec.method || "" : "",
        };
      });

      const activeSession = history.find((h) => h.isOpen) || null;
      const attendedCount = history.filter((h) => h.status === "present").length;
      const totalSessions = history.length;
      const percentage = totalSessions > 0 ? Math.round((attendedCount / totalSessions) * 100) : 100;

      const materials = allMaterials
        .filter((m) => String(m.course_id) === cid)
        .map((m) => ({
          id: m.id,
          title: m.title,
          description: m.description || "",
          fileUrl: m.file_url,
          fileType: m.file_type || "pdf",
          lectureNumber: m.lecture_number || 0,
          createdAt: m.created_at,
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

      const gradeItems = [];
      for (const gd of allGradesDocs) {
        const matchesCourse =
          String(gd.courseId || "") === cid ||
          gd.id === cid ||
          gd.id === `${cid}_${studentId}` ||
          (cCode && String(gd.courseCode || "") === cCode);
        if (!matchesCourse) continue;

        let stuRow = null;
        if (String(gd.studentId || "") === studentId) stuRow = gd;
        else if (gd.grades && gd.grades[studentId]) stuRow = gd.grades[studentId];
        else if (gd.students && gd.students[studentId]) stuRow = gd.students[studentId];

        if (stuRow && typeof stuRow === "object") {
          for (const [k, v] of Object.entries(stuRow)) {
            if (["id", "courseId", "courseCode", "studentId", "studentName", "updatedAt", "createdAt", "name", "updatedAtMs"].includes(k)) continue;
            if (typeof v === "number" || (typeof v === "string" && v.trim() !== "")) {
              gradeItems.push({ label: k, value: v });
            }
          }
        }
      }

      return {
        id: cid,
        courseCode: c.courseCode || cid,
        courseName: c.courseName || c.name || cid,
        doctorName: c.doctorName || "هيئة التدريس",
        department: c.department || "",
        academicYear: c.academicYear || "",
        attendance: {
          attendedCount,
          totalSessions,
          absentCount: totalSessions - attendedCount,
          percentage,
          activeSession,
          history,
        },
        materials,
        quizzes,
        grades: {
          items: gradeItems,
          quizzesCompleted: quizzes.filter((q) => q.submission).length,
        },
      };
    });

    return jsonRes({
      ok: true,
      serverTimeMs: nowMs,
      student: {
        id: studentId,
        name: stData.name || stData.fullName || studentId,
        department: stData.department || "البرنامج العام — حاسبات وذكاء اصطناعي",
        academicYear: stData.academicYear || "",
      },
      courses: coursesPayload,
    });
  }

  // 2. إدارة ملفات المحاضرات (Materials)
  if (path.startsWith("/api/lms/materials/") && request.method === "GET") {
    const courseId = decodeURIComponent(path.slice("/api/lms/materials/".length)).trim();
    const res = await env.DB.prepare(
      "SELECT * FROM course_materials WHERE course_id = ? ORDER BY lecture_number ASC, created_at DESC"
    ).bind(courseId).all();
    return jsonRes({ ok: true, materials: res.results || [] });
  }

  if (path === "/api/lms/materials" && request.method === "POST") {
    const caller = await getAuthUser(request, env);
    if (!isStaff(caller)) return jsonRes({ error: "غير مصرح — للدكاترة والمعيدين فقط" }, 403);
    const body = await request.json().catch(() => ({}));
    const courseId = String(body.courseId || "").trim();
    const title = String(body.title || "").trim();
    const fileUrl = String(body.fileUrl || "").trim();
    if (!courseId || !title || !fileUrl) {
      return jsonRes({ error: "يرجى إدخال المقرر وعنوان الملف ورابط التحميل" }, 400);
    }
    const id = makeId("mat");
    await env.DB.prepare(
      "INSERT INTO course_materials (id, course_id, doctor_id, title, description, file_url, file_type, lecture_number, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
    ).bind(
      id,
      courseId,
      String(caller.uid || caller.email),
      title,
      String(body.description || "").trim(),
      fileUrl,
      String(body.fileType || "pdf"),
      Number(body.lectureNumber) || 0,
      Date.now()
    ).run();

    await trackStaffActivity(env, caller, "MATERIAL_ADD", "course_materials", `إضافة ملف (${title}) لمقرر ${courseId}`, { writes: 1 }, request);
    return jsonRes({ ok: true, id });
  }

  if (path.startsWith("/api/lms/materials/") && request.method === "DELETE") {
    const caller = await getAuthUser(request, env);
    if (!isStaff(caller)) return jsonRes({ error: "غير مصرح" }, 403);
    const id = decodeURIComponent(path.slice("/api/lms/materials/".length)).trim();
    await env.DB.prepare("DELETE FROM course_materials WHERE id = ?").bind(id).run();
    await trackStaffActivity(env, caller, "MATERIAL_DELETE", "course_materials", `حذف ملف (${id})`, { deletes: 1 }, request);
    return jsonRes({ ok: true });
  }

  // 3. إدارة الكويزات للدكتور
  if (path.startsWith("/api/lms/quizzes/manage/") && request.method === "GET") {
    const caller = await getAuthUser(request, env);
    if (!isStaff(caller)) return jsonRes({ error: "غير مصرح" }, 403);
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
        lateFlag: Boolean(meta.lateFlag),
        violations: Array.isArray(meta.violations) ? meta.violations : [],
        deviceId: meta.deviceId || "",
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
    if (!isStaff(caller)) return jsonRes({ error: "غير مصرح" }, 403);
    const body = await request.json().catch(() => ({}));
    const courseId = String(body.courseId || "").trim();
    const title = String(body.title || "").trim();
    const questions = Array.isArray(body.questions) ? body.questions : [];
    if (!courseId || !title || questions.length === 0) {
      return jsonRes({ error: "أدخل عنوان الكويز وسؤالاً واحداً على الأقل" }, 400);
    }

    const normalizedQuestions = questions.map((q, idx) => ({
      id: String(q.id || `q_${idx + 1}`),
      text: String(q.text || "").trim(),
      type: q.type === "tf" ? "tf" : "mcq",
      options: Array.isArray(q.options) ? q.options.map((o) => String(o)) : ["صح", "خطأ"],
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
      requireGeofence: Boolean(st.requireGeofence), // OFF افتراضياً لأن الكويز أونلاين من البيت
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

    await trackStaffActivity(env, caller, "QUIZ_SAVE", "quizzes", `حفظ كويز (${title}) لمقرر ${courseId}`, { writes: 1 }, request);
    return jsonRes({ ok: true, id, totalMarks });
  }

  if (path.match(/^\/api\/lms\/quizzes\/[^/]+\/publish$/) && request.method === "POST") {
    const caller = await getAuthUser(request, env);
    if (!isStaff(caller)) return jsonRes({ error: "غير مصرح" }, 403);
    const quizId = decodeURIComponent(path.split("/")[4]);
    const body = await request.json().catch(() => ({}));
    const row = await env.DB.prepare("SELECT settings_json FROM quizzes WHERE id = ?").bind(quizId).first();
    if (!row) return jsonRes({ error: "الكويز غير موجود" }, 404);

    if (typeof body.isPublished === "boolean") {
      await env.DB.prepare("UPDATE quizzes SET is_published = ? WHERE id = ?").bind(body.isPublished ? 1 : 0, quizId).run();
    }
    if (typeof body.resultsReleased === "boolean") {
      const s = parseJsonSafe(row.settings_json, {});
      s.resultsReleased = body.resultsReleased;
      await env.DB.prepare("UPDATE quizzes SET settings_json = ? WHERE id = ?").bind(JSON.stringify(s), quizId).run();
    }
    return jsonRes({ ok: true });
  }

  if (path.match(/^\/api\/lms\/quizzes\/[^/]+$/) && request.method === "DELETE") {
    const caller = await getAuthUser(request, env);
    if (!isStaff(caller)) return jsonRes({ error: "غير مصرح" }, 403);
    const quizId = decodeURIComponent(path.split("/")[4]);
    await env.DB.batch([
      env.DB.prepare("DELETE FROM quiz_attempts WHERE quiz_id = ?").bind(quizId),
      env.DB.prepare("DELETE FROM quiz_submissions WHERE quiz_id = ?").bind(quizId),
      env.DB.prepare("DELETE FROM quizzes WHERE id = ?").bind(quizId),
    ]);
    await trackStaffActivity(env, caller, "QUIZ_DELETE", "quizzes", `حذف كويز (${quizId})`, { deletes: 1 }, request);
    return jsonRes({ ok: true });
  }

  // 4. بدء الكويز للطالب (مع قفل التايمر والجهاز على السيرفر)
  if (path.match(/^\/api\/lms\/quizzes\/[^/]+\/start$/) && request.method === "POST") {
    const quizId = decodeURIComponent(path.split("/")[4]);
    const body = await request.json().catch(() => ({}));
    const studentId = String(body.studentId || "").trim();
    const deviceId = String(body.deviceId || "").trim();
    if (!studentId) return jsonRes({ error: "الرقم الجامعي مطلوب" }, 400);

    const quiz = await env.DB.prepare("SELECT * FROM quizzes WHERE id = ?").bind(quizId).first();
    if (!quiz || !quiz.is_published) return jsonRes({ error: "هذا الكويز غير متاح حالياً" }, 404);

    const nowMs = Date.now();
    if (quiz.starts_at && nowMs < quiz.starts_at) {
      return jsonRes({ error: "لم يحن موعد بدء الكويز بعد" }, 403);
    }
    if (quiz.ends_at && nowMs > quiz.ends_at) {
      return jsonRes({ error: "انتهى وقت الكويز وتم إغلاقه" }, 403);
    }

    const existingSub = await env.DB.prepare(
      "SELECT id FROM quiz_submissions WHERE quiz_id = ? AND student_id = ?"
    ).bind(quizId, studentId).first();
    if (existingSub) {
      return jsonRes({ error: "لقد قمت بتسليم هذا الكويز مسبقاً ولا يمكن إعادة المحاولة" }, 409);
    }

    const settings = parseJsonSafe(quiz.settings_json, {});

    if (settings.accessCode && String(body.accessCode || "").trim() !== String(settings.accessCode).trim()) {
      return jsonRes({ error: "كود دخول الكويز غير صحيح" }, 403);
    }

    // الموقع الجغرافي مقفول افتراضياً في الأونلاين ولا يُفحص إلا إذا فعّله الدكتور يدوياً
    if (settings.requireGeofence) {
      const exempt = await env.DB.prepare("SELECT student_id FROM geo_exemptions WHERE student_id = ?").bind(studentId).first();
      if (!exempt) {
        const lat = Number(body.lat);
        const lng = Number(body.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
          return jsonRes({ error: "يشترط الدكتور تفعيل الموقع الجغرافي (GPS) لبدء هذا الكويز داخل الحرم الجامعي" }, 403);
        }
        const dist = Math.round(haversineMeters(lat, lng, MUC_LAT, MUC_LNG));
        if (dist > MUC_RADIUS_M) {
          return jsonRes({ error: `أنت خارج نطاق جامعة مايو (${dist} متر) — هذا الكويز متاح داخل الحرم فقط` }, 403);
        }
      }
    }

    if (settings.requireAttendance) {
      const recRes = await env.DB.prepare("SELECT data FROM docs WHERE col = 'attendance_records'").all();
      const cutoff = nowMs - 12 * 60 * 60 * 1000;
      const attendedToday = (recRes.results || []).some((r) => {
        const d = parseJsonSafe(r.data, {});
        if (String(d.studentId || "") !== studentId) return false;
        if (String(d.courseId || "") !== String(quiz.course_id)) return false;
        const ts =
          (d.timestamp && d.timestamp.seconds ? d.timestamp.seconds * 1000 : 0) ||
          (d.createdAt && d.createdAt.seconds ? d.createdAt.seconds * 1000 : 0) ||
          Number(d.recordedAtMs) ||
          0;
        return ts === 0 || ts >= cutoff;
      });
      if (!attendedToday) {
        return jsonRes({ error: "يشترط الدكتور تسجيل حضورك اليوم في المحاضرة قبل فتح الكويز" }, 403);
      }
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
        return jsonRes({ error: "🔒 هذه المحاولة مفتوحة ومقفولة على جهاز آخر — لا يمكن فتح الكويز من جهازين" }, 403);
      }
      startedAtMs = attempt.started_at;
      orderedSpec = parseJsonSafe(attempt.question_order_json, null);
    } else {
      let pool = [...allRawQuestions];
      if (settings.shuffleQuestions !== false) pool = shuffleArr(pool);
      if (settings.questionBankCount > 0 && settings.questionBankCount < pool.length) {
        pool = pool.slice(0, settings.questionBankCount);
      }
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
    const elapsedSec = Math.floor((nowMs - startedAtMs) / 1000);
    let remainingSeconds = Math.max(0, totalDurationSec - elapsedSec);
    if (quiz.ends_at && quiz.ends_at > nowMs) {
      remainingSeconds = Math.min(remainingSeconds, Math.floor((quiz.ends_at - nowMs) / 1000));
    }

    const clientQuestions = (orderedSpec || [])
      .map((spec) => {
        const q = qById.get(spec.qid);
        if (!q) return null;
        return {
          id: q.id,
          text: q.text,
          type: q.type,
          marks: q.marks,
          options: (spec.optIndices || []).map((idx) => ({ idx, text: q.options[idx] })),
        };
      })
      .filter(Boolean);

    const attemptTotalMarks = clientQuestions.reduce((acc, q) => acc + (Number(q.marks) || 1), 0);

    return jsonRes({
      ok: true,
      serverTimeMs: nowMs,
      startedAtMs,
      remainingSeconds,
      quiz: {
        id: quiz.id,
        courseId: quiz.course_id,
        title: quiz.title,
        description: quiz.description || "",
        durationMinutes: quiz.duration_minutes,
        totalMarks: attemptTotalMarks,
        endsAt: quiz.ends_at || 0,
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

  // 5. تسليم وتصحيح الكويز على السيرفر
  if (path.match(/^\/api\/lms\/quizzes\/[^/]+\/submit$/) && request.method === "POST") {
    const quizId = decodeURIComponent(path.split("/")[4]);
    const body = await request.json().catch(() => ({}));
    const studentId = String(body.studentId || "").trim();
    if (!studentId) return jsonRes({ error: "الرقم الجامعي مطلوب" }, 400);

    const quiz = await env.DB.prepare("SELECT * FROM quizzes WHERE id = ?").bind(quizId).first();
    if (!quiz) return jsonRes({ error: "الكويز غير موجود" }, 404);

    const existingSub = await env.DB.prepare(
      "SELECT id FROM quiz_submissions WHERE quiz_id = ? AND student_id = ?"
    ).bind(quizId, studentId).first();
    if (existingSub) {
      return jsonRes({ error: "تم تسليم إجابتك مسبقاً" }, 409);
    }

    const attempt = await env.DB.prepare(
      "SELECT * FROM quiz_attempts WHERE quiz_id = ? AND student_id = ?"
    ).bind(quizId, studentId).first();

    const allQuestions = parseJsonSafe(quiz.questions_json, []);
    const qById = new Map(allQuestions.map((q) => [q.id, q]));
    const assignedSpec = attempt ? parseJsonSafe(attempt.question_order_json, null) : null;
    const gradedQuestions = assignedSpec
      ? assignedSpec.map((s) => qById.get(s.qid)).filter(Boolean)
      : allQuestions;

    const settings = parseJsonSafe(quiz.settings_json, {});
    const answers = body.answers && typeof body.answers === "object" ? body.answers : {};

    let score = 0;
    let correctCount = 0;
    let attemptTotalMarks = 0;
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
    const allowedSec = (Number(quiz.duration_minutes) || 15) * 60 + 45;
    const lateFlag = Boolean(attempt && durationSeconds > allowedSec);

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
        lateFlag,
        deviceId: String(body.deviceId || (attempt && attempt.device_id) || ""),
        autoSubmitted: Boolean(body.autoSubmitted),
        autoReason: String(body.autoReason || ""),
        violations: Array.isArray(body.violations) ? body.violations.slice(0, 30) : [],
      },
    };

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
      attemptTotalMarks || quiz.total_marks,
      Math.max(0, Number(body.tabSwitches) || 0),
      nowMs
    ).run();

    const showScore = Boolean(settings.showScoreImmediately || settings.resultsReleased);
    return jsonRes({
      ok: true,
      showScore,
      score: showScore ? score : null,
      totalMarks: attemptTotalMarks || quiz.total_marks,
      correctCount: showScore ? correctCount : null,
      totalQuestions: gradedQuestions.length,
    });
  }

  return null;
}
