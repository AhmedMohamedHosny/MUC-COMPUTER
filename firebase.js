/**
 * MUC Attendance Management System
 * May University in Cairo (MUC)
 * Smart Auto-Provisioning Firebase Module
 */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";

import { 
    getAuth, 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword, 
    updatePassword,
    signOut, 
    onAuthStateChanged, 
    sendPasswordResetEmail, 
    setPersistence, 
    browserLocalPersistence,
    browserSessionPersistence, 
    signInAnonymously 
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

import { 
    initializeFirestore,
    persistentLocalCache,
    persistentMultipleTabManager,
    collection, 
    doc, 
    getDoc, 
    getDocs, 
    setDoc, 
    updateDoc, 
    deleteDoc,
    arrayUnion,
    arrayRemove,
    deleteField,
    query, 
    where, 
    orderBy, 
    limit,
    onSnapshot, 
    serverTimestamp, 
    runTransaction,
    writeBatch,
    Timestamp 
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

import { CONFIG } from "./config.js";

// تهيئة Firebase مع تفعيل الكاش المحلي الدائم لقواعد البيانات
const app = initializeApp(CONFIG.firebaseConfig);
export const auth = getAuth(app);
export const db = initializeFirestore(app, {
        experimentalAutoDetectLongPolling: true,   // ← الجديد

    localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager()
    })
});

export async function loginDoctor(email, password, remember = true) {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPass = String(password).trim();
    try {
        const persistenceMode = remember ? browserLocalPersistence : browserSessionPersistence;
        await setPersistence(auth, persistenceMode);

const cred = await signInWithEmailAndPassword(auth, cleanEmail, cleanPass);
        let snap = await getDoc(doc(db, "doctors", cred.user.uid));

        // ربط ذكي تلقائي في حال كان الحساب مسجلاً بمعرف مختلف في قاعدة البيانات
        if (!snap.exists()) {
            const q = query(collection(db, "doctors"), where("email", "==", cleanEmail));
            const querySnap = await getDocs(q);
            if (!querySnap.empty) {
                const docData = querySnap.docs[0].data();
                await setDoc(doc(db, "doctors", cred.user.uid), {
                    ...docData,
                    uid: cred.user.uid
                }, { merge: true });
                snap = await getDoc(doc(db, "doctors", cred.user.uid));
            } else {
                await signOut(auth);
                throw new Error("هذا الحساب غير مسجل كعضو هيئة تدريس. راجع إدارة الجامعة.");
            }
        }
        return { uid: cred.user.uid, email: cred.user.email, ...snap.data() };
    } catch (err) {
        throw new Error(translateAuthError(err.code) || err.message);
    }
}

export async function logoutDoctor() {
    localStorage.removeItem("muc_is_logged_in");
    localStorage.removeItem("muc_offline_doctor");
    sessionStorage.clear();
    await signOut(auth);
}

export function subscribeToAuthState(callback) {
    return onAuthStateChanged(auth, async (user) => {
        if (!user || user.isAnonymous) {
            if (!navigator.onLine) {
                const offlineDoctor = localStorage.getItem("muc_offline_doctor");
                if (offlineDoctor) {
                    callback(JSON.parse(offlineDoctor));
                    return;
                }
            }
            callback(null);
            return;
        }

        try {
            let snap = await getDoc(doc(db, "doctors", user.uid));
            let docServerId = user.uid;

            if (!snap.exists()) { 
                const userEmail = (user.email || "").trim().toLowerCase();
                const q = query(collection(db, "doctors"), where("email", "==", userEmail));
                const querySnap = await getDocs(q);

                if (!querySnap.empty) {
                    docServerId = querySnap.docs[0].id;
                    const docData = querySnap.docs[0].data();
                    await setDoc(doc(db, "doctors", user.uid), {
                        ...docData,
                        docServerId: docServerId,
                        uid: user.uid
                    }, { merge: true });
                    snap = await getDoc(doc(db, "doctors", user.uid));
                } else {
                    // إنشاء مستند جديد تلقائياً بدلاً من تسجيل الخروج
                    const newDoctorData = {
                        uid: user.uid,
                        email: user.email,
                        name: user.displayName || user.email.split('@')[0],
                        role: "doctor",
                        createdAt: serverTimestamp()
                    };
                    await setDoc(doc(db, "doctors", user.uid), newDoctorData, { merge: true });
                    snap = await getDoc(doc(db, "doctors", user.uid));
                }
            }

            const snapData = (snap.exists() && snap.data()) ? snap.data() : {};
            const doctorData = { 
                ...snapData,
                id: snapData.docServerId || snapData.id || docServerId || user.uid,
                uid: user.uid, 
                email: user.email 
            };

            localStorage.setItem("muc_is_logged_in", "true");
            localStorage.setItem("muc_offline_doctor", JSON.stringify(doctorData));
            callback(doctorData);
        } catch (e) {
            console.error("تفاصيل خطأ التحقق السحابي:", e);

            // الاعتماد على بيانات الجلسة الحالية لتفادي حظر الدخول
            const fallbackData = {
                uid: user.uid,
                email: user.email,
                name: user.displayName || user.email.split('@')[0],
                role: "doctor"
            };
            localStorage.setItem("muc_is_logged_in", "true");
            localStorage.setItem("muc_offline_doctor", JSON.stringify(fallbackData));
            callback(fallbackData);
        }
    });
}
function translateAuthError(code) {
    switch (code) {
        case "auth/user-not-found":
        case "auth/wrong-password":
        case "auth/invalid-credential":
            return "البريد الإلكتروني أو كلمة المرور غير صحيحة.";
        case "auth/too-many-requests":
            return "تم حظر الحساب مؤقتاً لتكرار المحاولات، حاول لاحقاً.";
        case "auth/network-request-failed":
            return "تعذر الاتصال بالخادم. يرجى التأكد من اتصال الإنترنت.";
        default:
            return null;
    }
}

// ==========================================
// 2. المقررات والطلاب
// ==========================================
export async function getStaffCourses(uid, emailFallback = "", forceRefresh = false) {
    let userEmail = (auth.currentUser && auth.currentUser.email) ? auth.currentUser.email.trim().toLowerCase() : "";
    if (!userEmail && emailFallback) {
        userEmail = String(emailFallback).trim().toLowerCase();
    }
    const myUid = String(uid || "").trim().toLowerCase();

    // كاش 30 دقيقة لكل المقررات (بدل سحب الكولكشن كله مع كل ريفريش)
    const COURSES_CACHE_KEY = "muc_all_courses_raw_v1";
    const COURSES_TTL = 30 * 60 * 1000;
    let allCoursesRaw = null;
    if (!forceRefresh) {
        try {
            const cc = JSON.parse(localStorage.getItem(COURSES_CACHE_KEY) || "null");
            if (cc && Array.isArray(cc.data) && (Date.now() - cc.ts) < COURSES_TTL) allCoursesRaw = cc.data;
        } catch (_) {}
    }
    if (!allCoursesRaw) {
        const allCoursesSnap = await getDocs(collection(db, "courses"));
        allCoursesRaw = allCoursesSnap.docs.map(d => ({ id: d.id, ...d.data() }));
        try { localStorage.setItem(COURSES_CACHE_KEY, JSON.stringify({ ts: Date.now(), data: allCoursesRaw })); } catch (_) {}
    }
    const staffCourses = [];

    allCoursesRaw.forEach(raw => {
        const c = { ...raw };

        // 1. فحص هل هو الدكتور الأساسي للمقرر
        const docUid = String(c.doctorId || c.instructorId || "").trim().toLowerCase();
        const docEmail = String(c.doctorEmail || c.instructorEmail || "").trim().toLowerCase();
        const isDoc = (myUid && docUid === myUid) || (userEmail && docEmail === userEmail);

        // 2. فحص شامل ودقيق لهوية المعيد (UID أو الإيميل)
        const isTaMatch = (val, mail, name) => {
            const v = String(val || "").trim().toLowerCase();
            const em = String(mail || "").trim().toLowerCase();
            const nm = String(name || "").trim().toLowerCase();
            if (!v && !em && !nm) return false;
            return (myUid && (v === myUid || nm === myUid)) ||
                   (userEmail && (em === userEmail || v === userEmail));
        };

        const taIdsList = Array.isArray(c.taIds) ? c.taIds.map(x => String(x).trim().toLowerCase()) : [];
        const taEmailsList = Array.isArray(c.taEmails) ? c.taEmails.map(x => String(x).trim().toLowerCase()) : [];

        const inTaIds = myUid ? taIdsList.includes(myUid) : false;
        const inTaEmails = userEmail ? taEmailsList.includes(userEmail) : false;

        const inGroupTAs = c.groupTAs && Object.values(c.groupTAs).some(v => isTaMatch(v, "", ""));

        const inTaSlots = c.taSlots && Object.values(c.taSlots).some(s => isTaMatch(s.taId, s.taEmail, s.taName || s.assignedTA));

        const rawTaList = Array.isArray(c.taList) ? c.taList : (Array.isArray(c.tas) ? c.tas : []);
        const inTaList = rawTaList.some(ta => {
            const tUid = String(ta.uid || ta.id || "").trim().toLowerCase();
            const tMail = String(ta.email || "").trim().toLowerCase();
            return (myUid && tUid === myUid) || (userEmail && (tMail === userEmail || tUid === userEmail));
        });

        // اعتماد المقرر إذا تطابق مع الدكتور أو المعيد
        if (isDoc || inTaIds || inTaEmails || inGroupTAs || inTaSlots || inTaList) {
            staffCourses.push(c);
        }
    });

    return staffCourses;
}

export async function getCourseStudents(courseId) {
    const q = query(collection(db, "students"), where("enrolledCourses", "array-contains", courseId));
    const snapshot = await getDocs(q);
    return snapshot.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .sort((a, b) => String(a.studentId).localeCompare(String(b.studentId)));
}

// ==========================================
// 3. جلسات الحضور والـ QR
// ==========================================
export async function createLectureSession(lectureData) {
    const sessionRef = doc(collection(db, "attendance_sessions"));
    const initialToken = generateSecureToken();
    const now = new Date();
    const sessionType = lectureData.sessionType || (lectureData.hostRole === "ta" ? "section" : "lecture");

const currentUid = (auth.currentUser && auth.currentUser.uid) || lectureData.doctorId || "";
    const payload = {
        sessionId: sessionRef.id,
        courseId: lectureData.courseId,
        courseName: lectureData.courseName,
        courseCode: lectureData.courseCode,
        doctorId: currentUid,
        doctorName: lectureData.doctorName,
        hostRole: lectureData.hostRole || "doctor",
        sessionType: sessionType,
        group: lectureData.group || "",
        slotId: lectureData.slotId || "",
        room: lectureData.room || "مدرج رئيسي",
        lectureNumber: lectureData.lectureNumber || 1,
        totalEnrolled: lectureData.totalEnrolled || 0,
        status: "active",
        startedAtDate: now.toLocaleDateString("en-CA"),
        semester: lectureData.semester || CONFIG.semester.name,
        lateThresholdMinutes: lectureData.lateThresholdMinutes || CONFIG.attendance.lateThresholdMinutes,
        startTime: serverTimestamp(),
        currentToken: {
            token: initialToken,
            generatedAt: serverTimestamp()
        }
    };

const writePromise = setDoc(sessionRef, payload);   // من غير await
return { id: sessionRef.id, initialToken, writePromise };
}

// تجديد التوكن بدون أي قراءات زائدة (حل البند 41)
export async function refreshSessionToken(sessionId, previousToken = "") {
    const newToken = generateSecureToken();
    const sessionRef = doc(db, "attendance_sessions", sessionId);

    // كتابة ذرية مباشرة بدون استدعاء getDoc
    await updateDoc(sessionRef, {
        "currentToken.prevToken": previousToken,
        "currentToken.token": newToken,
        "currentToken.generatedAt": serverTimestamp()
    });
    return newToken;
}

export async function closeLectureSession(sessionId, knownCounts = null) {
    const sessionRef = doc(db, "attendance_sessions", sessionId);
    let present = 0, late = 0;
    if (knownCounts && typeof knownCounts.present === "number") {
        present = knownCounts.present;
        late = knownCounts.late || 0;
    } else {
        const recs = await getDocs(query(collection(db, "attendance_records"), where("sessionId", "==", sessionId)));
        recs.forEach(d => { const st = d.data().status; if (st === "Late") late++; else if (st === "Present") present++; });
    }
    await updateDoc(sessionRef, {
        status: "closed",
        closedAt: serverTimestamp(),
        presentCount: present,
        lateCount: late
    });
}

function generateSecureToken() {
    const array = new Uint8Array(16);
    window.crypto.getRandomValues(array);
    return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('') + "_" + Date.now();
}

// ==========================================
// 4. تسجيل حضور الطالب
// ==========================================
function getLocalDeviceId() {
    try {
        // توليد بصمة هاردوير ثابتة للجهاز لا تتغير حتى مع التصفح الخفي (Hardware Footprint)
        const screenFeatures = `${screen.width}x${screen.height}x${screen.colorDepth}`;
        const cpuCores = navigator.hardwareConcurrency || 4;
        const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Cairo";
        const platform = navigator.platform || "Unknown";
        
        // خلط معالم الجهاز في دالة تجزئة سريعة (Hash)
        let rawFingerprint = `${screenFeatures}_${cpuCores}_${timezone}_${platform}`;
        let hash = 0;
        for (let i = 0; i < rawFingerprint.length; i++) {
            hash = ((hash << 5) - hash) + rawFingerprint.charCodeAt(i);
            hash |= 0;
        }
        const hardwareSignature = "hw_" + Math.abs(hash).toString(36);

        let localToken = "";
        try { localToken = localStorage.getItem("muc_device_id") || ""; } catch(e) {}
        
        if (!localToken) {
            localToken = Array.from(window.crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, "0")).join("");
            try { localStorage.setItem("muc_device_id", localToken); } catch(e) {}
        }

        // الدمج بين بصمة الهاردوير والبصمة المحلية لمنع التحايل بالمتصفح الخفي
        return `${hardwareSignature}_${localToken}`;
    } catch (e) {
        return "dev_" + Math.random().toString(36).substring(2, 10);
    }
}

export async function recordStudentAttendance(sessionId, clientToken, studentIdInput, deviceId) {
    // تحويل الأرقام العربية الشرقية (١، ٢، ٣) إلى أرقام قياسية تلقائياً
    const cleanedStudentId = String(studentIdInput || "")
        .replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
        .trim();
    if (!cleanedStudentId) throw new Error("يرجى إدخال الرقم الجامعي.");
    if (cleanedStudentId.includes("/")) throw new Error("الرقم الجامعي غير صالح.");

    if (!auth.currentUser) await signInAnonymously(auth);

    const safeDeviceId = String(deviceId || getLocalDeviceId()).replace(/[^a-zA-Z0-9_-]/g, "");
    const sessionRef = doc(db, "attendance_sessions", sessionId);
    const recordId = `${sessionId}_${cleanedStudentId}`;
    const recordRef = doc(db, "attendance_records", recordId);
    const deviceRef = doc(db, "attendance_devices", `${sessionId}_${safeDeviceId}`);

    try {
        return await runTransaction(db, async (transaction) => {
            const sessionDoc = await transaction.get(sessionRef);
            if (!sessionDoc.exists()) throw new Error("جلسة الحضور غير موجودة أو تم إلغاؤها.");
            const sessionData = sessionDoc.data();
            if (sessionData.status !== "active") throw new Error("جلسة الحضور مغلقة حالياً من قبل الدكتور.");

const t = sessionData.currentToken || {};
            // 1. فحص سكرين شوت منتهي الصلاحية
            if (!clientToken || (t.token !== clientToken && t.prevToken !== clientToken)) {
                const err = new Error("QR_EXPIRED");
                err.studentId = cleanedStudentId;
                throw err;
            }

            const studentDoc = await transaction.get(doc(db, "students", cleanedStudentId));
            if (!studentDoc.exists()) {
                throw new Error(`الرقم الجامعي (${cleanedStudentId}) غير مقيد بقاعدة بيانات جامعة مايو. يرجى مراجعة شؤون الطلاب.`);
            }
            const studentData = studentDoc.data();

            if (!(studentData.enrolledCourses || []).includes(sessionData.courseId)) {
                throw new Error(`عفواً يا ${studentData.name}، أنت غير مقيد في مقرر (${sessionData.courseName}).`);
            }
            if (sessionData.hostRole === "ta") {
                const secInfo = (studentData.sections || {})[sessionData.courseId];
                if (!secInfo) {
                    throw new Error(`عفواً يا ${studentData.name}، لم يتم تسكينك في مجموعة/سكشن لهذا المقرر حتى الآن. يرجى مراجعة شؤون الطلاب أو أستاذ المادة لتسكينك.`);
                }

                const studentGroup = typeof secInfo === "string" ? secInfo : (secInfo.group || secInfo.groupName || "");
                if (!studentGroup) {
                    throw new Error(`عفواً يا ${studentData.name}، لم يتم تحديد مجموعتك الدراسية. راجع معيد المقرر لتسكينك.`);
                }

                const sessionGroup = sessionData.group || "";
                const stdNum = (studentGroup.match(/\d+/) || [""])[0];
                const sessNum = (sessionGroup.match(/\d+/) || [""])[0];

                let isAssigned = false;

                if (stdNum && sessNum && stdNum === sessNum) {
                    isAssigned = true;
                }

                if (!isAssigned && secInfo.taId && secInfo.taId === sessionData.doctorId) {
                    isAssigned = true;
                }

                if (!isAssigned && studentGroup.trim().toLowerCase() === sessionGroup.trim().toLowerCase()) {
                    isAssigned = true;
                }

                if (!isAssigned) {
                    throw new Error(`عفواً يا ${studentData.name}، أنت مقيد في (${studentGroup}) وهذا السكشن مخصص لطلاب (${sessionGroup || 'مجموعة أخرى'}).`);
                }
            }

            const existing = await transaction.get(recordRef);
            if (existing.exists()) throw new Error(`تم تسجيل حضورك بالفعل يا ${studentData.name} في هذه المحاضرة.`);

            // 2. فحص محاولة تسجيل زميل من نفس الهاتف
            const deviceDoc = await transaction.get(deviceRef);
            if (deviceDoc.exists()) {
                const err = new Error("DEVICE_DUPLICATE");
                err.originalStudentId = deviceDoc.data().studentId;
                err.targetStudentId = cleanedStudentId;
                err.targetStudentName = studentData.name;
                throw err;
            }

const startTime = sessionData.startTime && sessionData.startTime.toDate ? sessionData.startTime.toDate() : new Date();
            // حساب الفارق بالدقائق مع تصحيح فروق توقيت الهواتف (سماحية 15 دقيقة افتراضية)
            const elapsedMinutes = Math.max(0, (Date.now() - startTime.getTime()) / 60000);
            const lateThreshold = Number(sessionData.lateThresholdMinutes) || 15;
            
            const status = elapsedMinutes > lateThreshold
                ? "Late"
                : "Present";

            transaction.set(recordRef, {
                recordId: recordId,
                sessionId: sessionId,
                courseId: sessionData.courseId,
                courseName: sessionData.courseName,
                studentId: cleanedStudentId,
                sessionType: sessionData.sessionType || "lecture",
                studentName: studentData.name,
                academicYear: studentData.academicYear || "1",
                deviceId: safeDeviceId,
                token: clientToken,
                status: status,
                recordedAt: serverTimestamp(),
                method: "QR_SCAN"
            });
            transaction.set(deviceRef, {
                sessionId: sessionId,
                deviceId: safeDeviceId,
                studentId: cleanedStudentId,
                createdAt: serverTimestamp()
            });

            return {
                success: true,
                studentName: studentData.name,
                studentId: cleanedStudentId,
                courseName: sessionData.courseName,
                status: status,
                time: new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" })
            };
});
    } catch (err) {
        // إرسال إنذار الرادار السحابي فوراً لعرضه على شاشة البروجيكتور
        if (err.message === "DEVICE_DUPLICATE") {
            try {
                const origSnap = await getDoc(doc(db, "students", err.originalStudentId));
                const origName = origSnap.exists() ? origSnap.data().name : err.originalStudentId;

                await setDoc(doc(collection(db, "attendance_alerts")), {
                    sessionId: sessionId,
                    type: "SAME_DEVICE",
                    originalStudentId: err.originalStudentId,
                    originalStudentName: origName,
                    targetStudentId: err.targetStudentId,
                    targetStudentName: err.targetStudentName,
                    createdAt: serverTimestamp()
                });
            } catch (e) { console.warn(e); }
            throw new Error("⚠️ تنبيه أمني: هذا الهاتف سجل حضور لطالب آخر بالفعل! تم إشعار شاشة المحاضرة بمحاولة الغش.");
        }

        if (err.message === "QR_EXPIRED") {
            try {
                const sSnap = await getDoc(doc(db, "students", err.studentId));
                const sName = sSnap.exists() ? sSnap.data().name : err.studentId;

                await setDoc(doc(collection(db, "attendance_alerts")), {
                    sessionId: sessionId,
                    type: "EXPIRED_SCREENSHOT",
                    targetStudentId: err.studentId,
                    targetStudentName: sName,
                    createdAt: serverTimestamp()
                });
            } catch (e) { console.warn(e); }
            throw new Error("رمز QR انتهت مدته (سكرين شوت قديمة). يرجى مسح الرمز الحي المحدث من الشاشة.");
        }

        if (err.code === "permission-denied") {
            throw new Error("تعذر تسجيل الحضور: الجلسة منتهية أو الرمز غير صالح. امسح الرمز المحدث وحاول مرة أخرى.");
        }
        throw err;
    }
}
// دالة تسجيل الحضور المتوافقة تماماً مع الأوفلاين
export async function recordStudentAttendanceOffline(sessionId, studentIdInput, studentName, courseId) {
    const cleanedStudentId = String(studentIdInput || "").trim();
    if (!cleanedStudentId) throw new Error("يرجى إدخال الرقم الجامعي.");

    const recordId = `${sessionId}_${cleanedStudentId}`;
    const recordRef = doc(db, "attendance_records", recordId);

    // setDoc تُحفظ في التخزين المحلي فوراً وتتزامن تلقائياً عند عودة النت
    await setDoc(recordRef, {
        recordId: recordId,
        sessionId: sessionId,
        courseId: courseId,
        studentId: cleanedStudentId,
        studentName: studentName,
        status: "Present",
        recordedAt: serverTimestamp(),
        method: "OFFLINE_ROLLCALL"
    }, { merge: true });

    return true;
}
// ==========================================
// 5. الاستماع المباشر الفوري
// ==========================================
export function subscribeToLiveAttendance(sessionId, onUpdate, onError) {
    const q = query(
        collection(db, "attendance_records"),
        where("sessionId", "==", sessionId)
    );

    return onSnapshot(q, (snapshot) => {
        const records = snapshot.docs.map(doc => {
            const data = doc.data();
            let timeStr = "الآن";
            if (data.recordedAt && data.recordedAt.toDate) {
                timeStr = data.recordedAt.toDate().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
            }
            return {
                id: doc.id,
                ...data,
                timeFormatted: timeStr
            };
        });

        records.sort((a, b) => {
            const timeA = a.recordedAt ? (a.recordedAt.seconds || 0) : 0;
            const timeB = b.recordedAt ? (b.recordedAt.seconds || 0) : 0;
            return timeB - timeA;
        });

        onUpdate(records);
    }, (error) => {
        console.error("Live attendance error:", error);
        if (onError) onError(error);
    });
}

export async function getCourseLecturesHistory(courseId) {
    const q = query(collection(db, "attendance_sessions"), where("courseId", "==", courseId));
    const snapshot = await getDocs(q);
    return snapshot.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .sort((a, b) => ((a.startTime && a.startTime.seconds) || 0) - ((b.startTime && b.startTime.seconds) || 0));
}

export async function getCourseRecords(courseId) {
    const q = query(collection(db, "attendance_records"), where("courseId", "==", courseId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function saveDoctorSettings(uid, settings) {
    await updateDoc(doc(db, "doctors", uid), { settings: settings });
}

export async function manualSetAttendance(info, newStatus, reason, doctor) {
    const { sessionId, course, student } = info;
    const recordId = `${sessionId}_${student.studentId}`;
    const recordRef = doc(db, "attendance_records", recordId);
    const doctorName = (doctor && (doctor.name || doctor.email)) || "أستاذ المادة";

    const existing = await getDoc(recordRef);
    const base = existing.exists() ? {} : { recordedAt: serverTimestamp(), deviceId: "manual" };

    await setDoc(recordRef, {
        ...base,
        recordId: recordId,
        sessionId: sessionId,
        courseId: course.id,
        courseName: course.courseName,
        studentId: student.studentId,
        studentName: student.name,
        academicYear: student.academicYear || "1",
        status: newStatus,
        method: "MANUAL",
        lastModifiedAt: serverTimestamp(),
        modifiedByDoctorName: doctorName
    }, { merge: true });

    return true;
}

// دالة مساعدة لتجزئة وتنفيذ العمليات المجمعة الكبيرة (تضمن ألا يزيد الـ Batch عن 400 عملية أبداً)
async function commitChunkedDeletes(docRefs) {
    const CHUNK_SIZE = 400; // حد الأمان لمنع تجاوز سقف الـ 500 في فايربيز
    for (let i = 0; i < docRefs.length; i += CHUNK_SIZE) {
        const chunk = docRefs.slice(i, i + CHUNK_SIZE);
        const batch = writeBatch(db);
        chunk.forEach(ref => batch.delete(ref));
        await batch.commit();
    }
}

// 1. حذف مقرر دراسي وتطهير كافة سجلاته وجلساته وأجهزته وقيده (حل البند 30)
export async function deleteCourseCascade(courseId) {
    // أ. جلب وثائق المقرر وشيت الدرجات
    const refsToDelete = [
        doc(db, "courses", courseId),
        doc(db, "course_grades", courseId)
    ];

    // ب. جلب وحذف جميع سجلات الحضور الخاصة بهذا المقرر مباشرة بـ courseId
    const recordsSnap = await getDocs(query(collection(db, "attendance_records"), where("courseId", "==", courseId)));
    recordsSnap.forEach(d => refsToDelete.push(d.ref));
// تنظيف سجلات الإنذارات وسجلات التدقيق التابعة للمقرر
    const warningsSnap = await getDocs(query(collection(db, "attendance_warnings"), where("courseId", "==", courseId)));
    warningsSnap.forEach(d => refsToDelete.push(d.ref));

    const auditSnap = await getDocs(query(collection(db, "warning_audit_logs"), where("courseId", "==", courseId)));
    auditSnap.forEach(d => refsToDelete.push(d.ref));
    // ج. جلب جميع جلسات المقرر وبصمات الأجهزة التابعة لها
    const sessionsSnap = await getDocs(query(collection(db, "attendance_sessions"), where("courseId", "==", courseId)));
    for (const sess of sessionsSnap.docs) {
        refsToDelete.push(sess.ref);
        const devSnap = await getDocs(query(collection(db, "attendance_devices"), where("sessionId", "==", sess.id)));
        devSnap.forEach(d => refsToDelete.push(d.ref));
    }

    // د. تنفيذ الحذف المجزأ لجميع الوثائق بدون ضرب خطأ الـ 500
    await commitChunkedDeletes(refsToDelete);

    // هـ. تنظيف قيد الطلاب من المقرر بشكل مجزأ
    const studentsSnap = await getDocs(query(collection(db, "students"), where("enrolledCourses", "array-contains", courseId)));
    const studentDocs = studentsSnap.docs;
    const CHUNK_SIZE = 400;
    for (let i = 0; i < studentDocs.length; i += CHUNK_SIZE) {
        const chunk = studentDocs.slice(i, i + CHUNK_SIZE);
        const batch = writeBatch(db);
        chunk.forEach(stdDoc => {
            batch.update(stdDoc.ref, {
                enrolledCourses: arrayRemove(courseId),
                [`sections.${courseId}`]: deleteField()
            });
        });
        await batch.commit();
    }
}

// 2. حذف طالب وتطهير درجاته وسجلاته مجزأة
export async function deleteStudentCascade(studentDocId, studentId) {
    const refsToDelete = [doc(db, "students", studentDocId)];

    const recSnap = await getDocs(query(collection(db, "attendance_records"), where("studentId", "==", studentId)));
    recSnap.forEach(r => refsToDelete.push(r.ref));
// تنظيف إنذارات الطالب وسجلاته التدريبية
    const stdWarnSnap = await getDocs(query(collection(db, "attendance_warnings"), where("studentId", "==", studentId)));
    stdWarnSnap.forEach(w => refsToDelete.push(w.ref));
    await commitChunkedDeletes(refsToDelete);

    // مسح درجات الطالب من شيتات المقررات
    const gradesSnap = await getDocs(collection(db, "course_grades"));
    const batch = writeBatch(db);
    gradesSnap.forEach(gDoc => {
        batch.update(gDoc.ref, {
            [`scores.${studentId}`]: deleteField()
        });
    });
    await batch.commit();
}

// 3. حذف جلسة حضور وكافة سجلاتها وبصمات أجهزتها وأكواد الـ PIN الخاصة بها
export async function deleteLectureSessionCascade(sessionId) {
    const refsToDelete = [doc(db, "attendance_sessions", sessionId)];

    const recordsSnap = await getDocs(query(collection(db, "attendance_records"), where("sessionId", "==", sessionId)));
    recordsSnap.forEach(d => refsToDelete.push(d.ref));

    const devicesSnap = await getDocs(query(collection(db, "attendance_devices"), where("sessionId", "==", sessionId)));
    devicesSnap.forEach(d => refsToDelete.push(d.ref));

    const pinsSnap = await getDocs(query(collection(db, "attendance_pins"), where("sessionId", "==", sessionId)));
    pinsSnap.forEach(d => refsToDelete.push(d.ref));

    await commitChunkedDeletes(refsToDelete);
    return true;
}

// جلب مجموعات الفرق الدراسية (لكل فرقة مجموعاتها الخاصة)
export async function getAcademicGroupsCloud(year = "ALL") {
    const defaultStructure = {
        "1": ["جروب 1", "جروب 2", "جروب 3"],
        "2": ["جروب 1", "جروب 2", "جروب 3", "جروب 4", "جروب 5"],
        "3": ["جروب 1", "جروب 2"],
        "4": ["جروب 1", "جروب 2"]
    };

    try {
        const snap = await getDoc(doc(db, "meta", "academic_groups"));
        if (snap.exists()) {
            const data = snap.data();
            if (year === "ALL") return data.byYear || defaultStructure;
            return (data.byYear && data.byYear[String(year)]) || defaultStructure[String(year)] || ["جروب 1"];
        }
    } catch (e) {
        console.warn("تعذر جلب مجموعات الفرق:", e);
    }

    return year === "ALL" ? defaultStructure : (defaultStructure[String(year)] || ["جروب 1"]);
}

// حفظ مجموعات فرقة دراسية معينة في فايربيز
export async function saveAcademicGroupsCloud(year, groupsArray) {
    const snap = await getDoc(doc(db, "meta", "academic_groups"));
    let byYear = snap.exists() && snap.data().byYear ? snap.data().byYear : {
        "1": ["جروب 1", "جروب 2", "جروب 3"],
        "2": ["جروب 1", "جروب 2", "جروب 3", "جروب 4", "جروب 5"],
        "3": ["جروب 1", "جروب 2"],
        "4": ["جروب 1", "جروب 2"]
    };

    byYear[String(year)] = groupsArray;

    await setDoc(doc(db, "meta", "academic_groups"), {
        byYear: byYear,
        updatedAt: serverTimestamp()
    }, { merge: true });
}

// استخراج نسخة احتياطية شاملة لجميع كولكشنز النظام (حل البند 39)
export async function exportFullDatabaseBackup() {
    const collectionsToBackup = [
        "courses", 
        "doctors", 
        "students", 
        "course_grades", 
        "attendance_sessions", 
        "attendance_records",
        "attendance_devices",
        "meta"
    ];

    const backupData = {
        exportedAt: new Date().toISOString(),
        institution: "May University in Cairo (MUC)",
        systemVersion: "2.0-Production",
        data: {}
    };

    for (const colName of collectionsToBackup) {
        const snap = await getDocs(collection(db, colName));
        backupData.data[colName] = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }

    // إنشاء ملف Blob آمن يمنع انهيار المتصفح مع الأحجام الكبيرة
    const jsonString = JSON.stringify(backupData, null, 2);
    return new Blob([jsonString], { type: "application/json;charset=utf-8" });
}


export async function sendDoctorPasswordReset(email) {
    if (!email || !email.includes("@")) {
        throw new Error("يرجى إدخال بريد إلكتروني صحيح.");
    }
    await sendPasswordResetEmail(auth, email.trim());
    return true;
}

// دالة موحدة ومعتمدة لحسم هوية سكشن ومعيد الطالب في أي مقرر (حل البند 23)
export function resolveStudentSection(course, student) {
    if (!course || !student) return { group: "", taId: "", isAssigned: false };

    const sec = (student.sections || {})[course.id];
    if (!sec) return { group: "", taId: "", isAssigned: false };

    if (typeof sec === "string") {
        return { group: sec, taId: sec, isAssigned: true };
    }

    const group = sec.group || sec.groupName || "";
    let taId = sec.taId || "";

    // إذا لم يكن المعيد مسجلاً في وثيقة الطالب، نجلبه من توزيع مجموعات المقرر
    if (!taId && group && course.groupTAs) {
        const safeKey = group.replace(/[^a-zA-Z0-9_\u0600-\u06FF]/g, "_");
        taId = course.groupTAs[safeKey] || course.groupTAs[group] || "";
    }

    return {
        group: group,
        taId: taId,
        isAssigned: Boolean(group)
    };
}
// الاستماع لإنذارات رادار الغش المباشرة في شاشة البروجيكتور
export function subscribeToSessionAlerts(sessionId, onAlert) {
    const q = query(
        collection(db, "attendance_alerts"),
        where("sessionId", "==", sessionId)
    );
    return onSnapshot(q, (snapshot) => {
        snapshot.docChanges().forEach(change => {
            if (change.type === "added") {
                onAlert(change.doc.data());
            }
        });
    });
}
export function subscribeToCourseAttendance(courseId, onChange, onError) {
    let sessions = null, records = null;
    const fire = () => { if (sessions && records) onChange({ sessions, records }); };

    const u1 = onSnapshot(query(collection(db, "attendance_sessions"), where("courseId", "==", courseId)), (s) => {
        sessions = s.docs.map(d => ({ id: d.id, ...d.data() }))
            .sort((a, b) => ((a.startTime && a.startTime.seconds) || 0) - ((b.startTime && b.startTime.seconds) || 0));
        fire();
    }, (e) => { if (onError) onError(e); });

    const u2 = onSnapshot(query(collection(db, "attendance_records"), where("courseId", "==", courseId)), (s) => {
        records = s.docs.map(d => ({ id: d.id, ...d.data() }));
        fire();
    }, (e) => { if (onError) onError(e); });

    return () => { u1(); u2(); };
}
// ==========================================
// منظومة الإنذارات والوثائق التأديبية الأكاديمية
// ==========================================

export async function getCourseWarningsHistory(courseId) {
    try {
        const q = query(collection(db, "attendance_warnings"), where("courseId", "==", courseId));
        const snap = await getDocs(q);
        return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch(e) {
        console.warn("Error fetching warnings history:", e);
        return [];
    }
}

export async function issueAttendanceWarningRecord(warningPayload, auditPayload) {
    const deterministicId = `${warningPayload.courseId}_${warningPayload.studentId}_${warningPayload.warningType}`;
    const warnRef = doc(db, "attendance_warnings", deterministicId);
    const finalPayload = {
        id: deterministicId,
        warningId: deterministicId,
        ...warningPayload,
        issuedAtISO: new Date().toISOString(),
        issuedAt: serverTimestamp()
    };
    await setDoc(warnRef, finalPayload);

    // تسجيل الحدث غير القابل للتعديل في سجل التدقيق (Audit Log)
    try {
        const auditRef = doc(db, "warning_audit_logs", `${deterministicId}_${Date.now()}`);
        await setDoc(auditRef, {
            ...auditPayload,
            warningId: deterministicId,
            timestamp: serverTimestamp()
        });
    } catch(e) { console.warn("Audit log error:", e); }

    return { id: deterministicId, ...finalPayload };
}

export async function saveCourseWarningSettings(courseId, settings) {
    await updateDoc(doc(db, "courses", courseId), {
        warningSettings: settings
    });
}
// دالة تغيير وتعيين كلمة المرور السرية للمعيد
export async function changeUserPassword(newPassword) {
    if (!auth.currentUser) throw new Error("No active user session.");
    await updatePassword(auth.currentUser, newPassword);
    return true;
}
// ==========================================
// 🛡️ محرك تفويض وصلاحيات المعيدين الدقيق (Granular TA Delegation Engine)
// ==========================================

export async function grantTAPermission(courseId, permPayload, doctorInfo) {
    const permRef = doc(collection(db, "courses", courseId, "ta_permissions"));
    const permId = permRef.id;

    const fullPayload = {
        permissionId: permId,
        courseId: courseId,
        taUid: permPayload.taUid,
        taName: permPayload.taName,
        taEmail: permPayload.taEmail,
        grantedByUid: doctorInfo.uid || "",
        grantedByName: doctorInfo.name || doctorInfo.email || "Course Professor",
        scopeType: permPayload.scopeType, // 'all_groups' | 'specific_groups' | 'specific_students'
        groupIds: permPayload.groupIds || [],
        studentIds: permPayload.studentIds || [],
        module: permPayload.module, // 'attendance' | 'grades' | 'quizzes' | 'assignments' | 'warnings'
        action: permPayload.action, // 'view' | 'edit' | 'issue'
        gradeColumnIds: permPayload.gradeColumnIds || [],
        startAt: serverTimestamp(),
        expiresAt: permPayload.durationHours ? Timestamp.fromMillis(Date.now() + (permPayload.durationHours * 3600 * 1000)) : null,
        durationHours: permPayload.durationHours || null,
        status: "ACTIVE", // 'ACTIVE' | 'REVOKED' | 'EXPIRED'
        createdAt: serverTimestamp(),
        revokedAt: null,
        revokedBy: null
    };

    await setDoc(permRef, fullPayload);

    // تسجيل العملية في سجل التدقيق الأمني Audit Log
    try {
        await setDoc(doc(collection(db, "permission_audit_logs")), {
            action: "PERMISSION_CREATED",
            courseId: courseId,
            permissionId: permId,
            taUid: permPayload.taUid,
            performedByUid: doctorInfo.uid || "",
            performedByName: doctorInfo.name || doctorInfo.email,
            details: fullPayload,
            timestamp: serverTimestamp()
        });
    } catch(e) { console.warn("Audit error:", e); }

    return { id: permId, ...fullPayload };
}

// 2. سحب صلاحية نشطة فوراً مع حفظ سجل المراجعة
export async function revokeTAPermission(courseId, permId, doctorInfo, reason = "Manually revoked by instructor") {
    const permRef = doc(db, "courses", courseId, "ta_permissions", permId);
    await updateDoc(permRef, {
        status: "REVOKED",
        revokedAt: serverTimestamp(),
        revokedBy: doctorInfo.uid || "",
        revocationReason: reason
    });

    try {
        await setDoc(doc(collection(db, "permission_audit_logs")), {
            action: "PERMISSION_REVOKED",
            courseId: courseId,
            permissionId: permId,
            performedByUid: doctorInfo.uid || "",
            reason: reason,
            timestamp: serverTimestamp()
        });
    } catch(e) {}
}

// 3. تمديد صلاحية نشطة
export async function extendTAPermission(courseId, permId, additionalHours, doctorInfo) {
    const permRef = doc(db, "courses", courseId, "ta_permissions", permId);
    const snap = await getDoc(permRef);
    if (!snap.exists()) return;
    const curData = snap.data();
    
    let baseTime = curData.expiresAt ? curData.expiresAt.toMillis() : Date.now();
    if (baseTime < Date.now()) baseTime = Date.now();
    const newExpiresAt = Timestamp.fromMillis(baseTime + (additionalHours * 3600 * 1000));

    await updateDoc(permRef, {
        expiresAt: newExpiresAt,
        status: "ACTIVE",
        extendedAt: serverTimestamp(),
        extendedBy: doctorInfo.uid || ""
    });
}

// 4. جلب جميع الصلاحيات المفوضة للمقرر
export async function getCourseTAPermissions(courseId) {
    const q = query(collection(db, "courses", courseId, "ta_permissions"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    const now = Date.now();

    return snap.docs.map(d => {
        const item = { id: d.id, ...d.data() };
        // اشتقاق الحالة ديناميكياً بناءً على الوقت الموثق
        if (item.status !== "REVOKED") {
            if (item.expiresAt) {
                const expMs = item.expiresAt.toMillis ? item.expiresAt.toMillis() : (item.expiresAt.seconds * 1000);
                if (now > expMs) {
                    item.status = "EXPIRED";
                } else if ((expMs - now) <= (2 * 3600 * 1000)) {
                    item.status = "EXPIRING_SOON";
                } else {
                    item.status = "ACTIVE";
                }
            } else {
                item.status = "ACTIVE";
            }
        }
        return item;
    });
}
