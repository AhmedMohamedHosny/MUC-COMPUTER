/**
 * MUC Attendance System - Modern Workshop Auto-Seeder
 * May University in Cairo (MUC) - Faculty of Engineering
 */

import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { 
    getAuth, 
    createUserWithEmailAndPassword, 
    signInWithEmailAndPassword, 
    updatePassword, 
    signOut 
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { 
    getFirestore, 
    doc, 
    getDocs,
    setDoc, 
    collection,
    writeBatch, 
    arrayUnion,
    serverTimestamp 
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { CONFIG } from "./config.js";

// 1. بيانات أستاذ المقرر
export const DOCTOR_INFO = {
    name: "أ.د.م Mahmoud Younes",
    email: "mahmoud.younes@muc.edu.eg",
    role: "doctor",
    department: "هندسة الحاسب"
};

// 2. بيانات معيد الجروب الأول
export const TA_AHMED_INFO = {
    name: "Eng :Ahmed Gehad",
    email: "ahmed.gehad@muc.edu.eg",
    role: "ta",
    department: "هندسة الحاسب",
    room: "Workshop A001",
    day: "الأحد",
    startTime: "10:50",
    endTime: "13:30",
    schedule: "الأحد 10:50 - 13:30"
};

// 3. بيانات مقرر Modern Workshop
export const WORKSHOP_COURSE = {
    id: "cse_modern_workshop",
    courseName: "Modern Workshop",
    courseCode: "CSE217",
    academicYear: "2",
    department: "هندسة الحاسب",
    nature: "practical",
    room: "Workshop A001",
    schedule: "الثلاثاء 11:40 - 13:20",
    weeklyDay: "الثلاثاء",
    day: "الثلاثاء",
    startTime: "11:40",
    endTime: "13:20",
    semester: CONFIG.semester.name
};

function generateRandomPassword() {
    return `Muc#${Math.floor(100000 + Math.random() * 900000)}`;
}

// إنشاء أو استرجاع الحساب في Firebase Auth دون قطع جلسة المشرف
async function ensureAuthAccount(secAuth, email, targetPassword, existingPassword = null) {
    try {
        const cred = await createUserWithEmailAndPassword(secAuth, email, targetPassword);
        const uid = cred.user.uid;
        await signOut(secAuth);
        return { uid, password: targetPassword };
    } catch (err) {
        if (err.code === "auth/email-already-in-use") {
            const candidates = [existingPassword, targetPassword, "Muc#123456", "Muc#2026"].filter(Boolean);
            for (const p of candidates) {
                try {
                    const loginCred = await signInWithEmailAndPassword(secAuth, email, p);
                    const uid = loginCred.user.uid;
                    await signOut(secAuth);
                    return { uid, password: p };
                } catch (e) {}
            }
        }
        throw err;
    }
}

export async function runPraxisAutoSeeder(onProgress) {
    const notify = (msg) => { if (onProgress) onProgress(msg); };

    const defaultApp = getApps().find(a => a.name === "[DEFAULT]") || initializeApp(CONFIG.firebaseConfig);
    const secApp = getApps().find(a => a.name === "WorkshopSeederAuth") || initializeApp(CONFIG.firebaseConfig, "WorkshopSeederAuth");
    const db = getFirestore(defaultApp);
    const secAuth = getAuth(secApp);

    try {
        // ---------------------------------------------------------
        // الخطوة 1: إنشاء/تفعيل حساب أ.د.م Mahmoud Younes
        // ---------------------------------------------------------
        notify("1/4: تجهيز حساب أ.د.م Mahmoud Younes...");
        const doctorsSnap = await getDocs(collection(db, "doctors"));
        let existingDocRecord = null;
        let existingTaRecord = null;

        doctorsSnap.forEach(d => {
            const data = d.data() || {};
            const em = String(data.email || "").toLowerCase().trim();
            if (em === DOCTOR_INFO.email.toLowerCase()) existingDocRecord = { id: d.id, ...data };
            if (em === TA_AHMED_INFO.email.toLowerCase()) existingTaRecord = { id: d.id, ...data };
        });

        const docPassInit = (existingDocRecord && (existingDocRecord.password || existingDocRecord.initialPassword)) || generateRandomPassword();
        let doctorUid = existingDocRecord ? existingDocRecord.id : null;
        let doctorPassword = docPassInit;

        try {
            const authRes = await ensureAuthAccount(secAuth, DOCTOR_INFO.email, docPassInit, existingDocRecord?.password);
            doctorUid = authRes.uid;
            doctorPassword = authRes.password;
        } catch (e) {
            if (!doctorUid) doctorUid = "dr_mahmoud_younes";
        }

        await setDoc(doc(db, "doctors", doctorUid), {
            uid: doctorUid,
            name: DOCTOR_INFO.name,
            email: DOCTOR_INFO.email,
            role: "doctor",
            department: DOCTOR_INFO.department,
            password: doctorPassword,
            initialPassword: doctorPassword,
            createdAt: serverTimestamp()
        }, { merge: true });

        // ---------------------------------------------------------
        // الخطوة 2: إنشاء/تفعيل حساب المعيد Eng :Ahmed Gehad
        // ---------------------------------------------------------
        notify("2/4: تجهيز حساب المعيد Eng :Ahmed Gehad...");
        const taPassInit = (existingTaRecord && (existingTaRecord.tempPassword || existingTaRecord.password || existingTaRecord.initialPassword)) || generateRandomPassword();
        let taUid = existingTaRecord ? existingTaRecord.id : null;
        let taPassword = taPassInit;

        try {
            const taAuthRes = await ensureAuthAccount(secAuth, TA_AHMED_INFO.email, taPassInit, existingTaRecord?.password || existingTaRecord?.tempPassword);
            taUid = taAuthRes.uid;
            taPassword = taAuthRes.password;
        } catch (e) {
            if (!taUid) taUid = "ta_ahmed_gehad";
        }

        await setDoc(doc(db, "doctors", taUid), {
            uid: taUid,
            name: TA_AHMED_INFO.name,
            email: TA_AHMED_INFO.email,
            role: "ta",
            department: TA_AHMED_INFO.department,
            mustChangePassword: existingTaRecord ? Boolean(existingTaRecord.mustChangePassword) : true,
            tempPassword: taPassword,
            initialPassword: taPassword,
            password: taPassword,
            createdAt: serverTimestamp()
        }, { merge: true });

        // ---------------------------------------------------------
        // الخطوة 3: البحث عن طلاب مادة Web Design في الفايربيز
        // ---------------------------------------------------------
        notify("3/4: جلب طلاب مادة Web Design وجروباتهم الـ 5...");
        const coursesSnap = await getDocs(collection(db, "courses"));
        let webCourseId = null;

        coursesSnap.forEach(c => {
            const cData = c.data() || {};
            const cCode = String(cData.courseCode || "").toUpperCase();
            const cName = String(cData.courseName || "").toLowerCase();
            if (cCode === "CSE216" || cName.includes("web design") || c.id.toLowerCase().includes("web")) {
                webCourseId = c.id;
            }
        });

        const allStudentsSnap = await getDocs(collection(db, "students"));
        const webStudents = [];

        allStudentsSnap.forEach(sDoc => {
            const s = sDoc.data() || {};
            const enrolled = s.enrolledCourses || [];
            const inWeb = (webCourseId && enrolled.includes(webCourseId)) ||
                          (webCourseId && s.sections && s.sections[webCourseId]) ||
                          enrolled.some(cid => String(cid).toLowerCase().includes("web") || String(cid).toLowerCase().includes("216"));
            if (inWeb) {
                webStudents.push({ docId: sDoc.id, ...s });
            }
        });

        // تحديد مسميات الـ 5 جروبات كما هي في Web Design (سواء Section 01..05 أو جروب 1..5)
        const usesArabicGroup = webStudents.some(s => {
            const sec = (webCourseId && s.sections && s.sections[webCourseId]) || {};
            const g = String(sec.group || sec.groupName || s.group || s.section || "");
            return g.includes("جروب");
        });

        const groupNames = usesArabicGroup
            ? ["جروب 1", "جروب 2", "جروب 3", "جروب 4", "جروب 5"]
            : ["Section 01", "Section 02", "Section 03", "Section 04", "Section 05"];

        const group1Name = groupNames[0];

        // بناء فتحات الـ 5 جروبات وتعيين الجروب الأول للمهندس أحمد جهاد
        const taSlots = {};
        const groupTAs = {};

        groupNames.forEach((gName, idx) => {
            const cleanKey = `slot_${gName.replace(/\s+/g, "_")}_sec`;
            if (idx === 0) {
                groupTAs[gName] = taUid;
                taSlots[cleanKey] = {
                    slotId: cleanKey,
                    groupName: gName,
                    taId: taUid,
                    taName: TA_AHMED_INFO.name,
                    room: TA_AHMED_INFO.room,
                    day: TA_AHMED_INFO.day,
                    startTime: TA_AHMED_INFO.startTime,
                    endTime: TA_AHMED_INFO.endTime,
                    time: `${TA_AHMED_INFO.startTime} – ${TA_AHMED_INFO.endTime}`,
                    schedule: TA_AHMED_INFO.schedule,
                    type: "section"
                };
            } else {
                groupTAs[gName] = "";
                taSlots[cleanKey] = {
                    slotId: cleanKey,
                    groupName: gName,
                    taId: "",
                    taName: "",
                    room: "Workshop A001",
                    day: "الأحد",
                    schedule: gName,
                    type: "section"
                };
            }
        });

        // حفظ مقرر Modern Workshop
        await setDoc(doc(db, "courses", WORKSHOP_COURSE.id), {
            ...WORKSHOP_COURSE,
            doctorId: doctorUid,
            doctorName: DOCTOR_INFO.name,
            doctorEmail: DOCTOR_INFO.email,
            totalStudents: webStudents.length,
            taIds: [taUid],
            taNames: { [taUid]: TA_AHMED_INFO.name },
            groupTAs: groupTAs,
            taSlots: taSlots,
            createdAt: serverTimestamp()
        }, { merge: true });

        // ---------------------------------------------------------
        // الخطوة 4: قيد جميع طلاب Web Design في Modern Workshop بنفس جروباتهم
        // ---------------------------------------------------------
        notify(`4/4: قيد (${webStudents.length}) طالباً من Web Design في Modern Workshop...`);

        const resolveGroupIndex = (rawGrp, fallbackIdx) => {
            const m = String(rawGrp || "").match(/\d+/);
            if (m) {
                const n = parseInt(m[0], 10);
                if (n >= 1 && n <= 5) return n - 1;
            }
            return fallbackIdx % 5;
        };

        const CHUNK_SIZE = 150;
        for (let i = 0; i < webStudents.length; i += CHUNK_SIZE) {
            const chunk = webStudents.slice(i, i + CHUNK_SIZE);
            const batch = writeBatch(db);

            chunk.forEach((std, idx) => {
                const webSec = (webCourseId && std.sections && std.sections[webCourseId]) || {};
                const rawGrp = (typeof webSec === "string" ? webSec : (webSec.group || webSec.groupName)) || std.section || std.group || "";
                const grpIdx = resolveGroupIndex(rawGrp, i + idx);
                const targetGroupName = groupNames[grpIdx];
                const assignedTa = grpIdx === 0 ? taUid : "";

                const stdRef = doc(db, "students", String(std.docId || std.studentId));
                batch.set(stdRef, {
                    enrolledCourses: arrayUnion(WORKSHOP_COURSE.id),
                    sections: {
                        [WORKSHOP_COURSE.id]: {
                            group: targetGroupName,
                            groupName: targetGroupName,
                            taId: assignedTa
                        }
                    }
                }, { merge: true });
            });

            await batch.commit();
        }

        notify(`🎉 اكتمل إطلاق مقرر Modern Workshop وقيد (${webStudents.length}) طالباً بنجاح!`);
        return {
            success: true,
            courseName: WORKSHOP_COURSE.courseName,
            studentsCount: webStudents.length,
            doctor: {
                name: DOCTOR_INFO.name,
                email: DOCTOR_INFO.email,
                password: doctorPassword
            },
            tas: [
                {
                    name: TA_AHMED_INFO.name,
                    email: TA_AHMED_INFO.email,
                    password: taPassword,
                    groups: `${group1Name} (${TA_AHMED_INFO.schedule} — ${TA_AHMED_INFO.room})`
                }
            ]
        };
    } catch (err) {
        console.error("Modern Workshop Seeder Error:", err);
        throw err;
    }
}