/**
 * MUC Attendance Management System - Redesigned Course & TA & Grade Scheme Engine
 * May University in Cairo (MUC) - Faculty of Engineering
 */

import { initializeApp } from "./cf-app.js";
import { 
    getAuth, 
    createUserWithEmailAndPassword, 
    signOut 
} from "./cf-auth.js";
import { 
    getFirestore, 
    doc, 
    getDoc, 
    getDocs, 
    setDoc, 
    updateDoc, 
    deleteDoc,
    collection, 
    query, 
    where, 
    arrayUnion, 
    arrayRemove, 
    deleteField, 
    serverTimestamp 
} from "./cf-firestore.js";
import { CONFIG } from "./config.js";
import { 
    db,
    getCourseWarningsHistory, 
    issueAttendanceWarningRecord,
    grantTAPermission,
    revokeTAPermission,
    extendTAPermission,
    getCourseTAPermissions,
    sendDoctorPasswordReset
} from "./firebase.js";
import { openCourseWizard } from "./course-wizard.js";

// تهيئة نسخة مصغرة لـ Auth لإتاحة تسجيل المعيدين دون فصل جلسة الأستاذ
const secApp = initializeApp(CONFIG.firebaseConfig || CONFIG.firebase, "DoctorSecAuthApp");
const secAuth = getAuth(secApp);

// دالة حماية العمليات السحابية من تعليق المتصفح (Primary Lease Timeout Protection)
function mgmtWithTimeout(promise, ms = 4000) {
    return Promise.race([
        promise,
        new Promise((resolve) => setTimeout(() => resolve("TIMEOUT_SYNCED_LOCALLY"), ms))
    ]);
}

// دالة إشعارات فورية موحدة لبوابة إدارة المقرر
function notifyMgmt(msg, type = "success") {
    if (typeof window.showToast === "function") {
        window.showToast(msg, type);
        return;
    }
    let box = document.getElementById("mgmt-live-toast");
    if (!box) {
        box = document.createElement("div");
        box.id = "mgmt-live-toast";
        box.style.cssText = "position:fixed; top:24px; left:50%; transform:translateX(-50%); z-index:2147483647; padding:12px 22px; border-radius:10px; font-weight:800; font-size:13.5px; color:#fff; box-shadow:0 12px 28px rgba(0,0,0,0.3); display:flex; align-items:center; gap:8px; transition:all 0.25s ease;";
        document.body.appendChild(box);
    }
    box.style.background = type === "danger" ? "#DC2626" : (type === "info" ? "#2563EB" : "#16A34A");
    box.innerHTML = `<i class="fa-solid ${type === 'danger' ? 'fa-circle-exclamation' : 'fa-circle-check'}"></i> <span>${msg}</span>`;
    box.style.display = "flex";
    box.style.opacity = "1";
    clearTimeout(window._mgmtToastTimer);
    window._mgmtToastTimer = setTimeout(() => {
        box.style.opacity = "0";
        setTimeout(() => { box.style.display = "none"; }, 250);
    }, 3200);
}
// دوال معالجة وتطبيع المجموعات المفقودة لمنع توقف شاشة الإنذارات
function normalizeGroup(name) {
    if (!name) return "";
    return String(name).trim();
}
// فحص قيد الطالب الشامل لكافة فترات ومقررات براكسيس
function isStudentInCourseMgmt(student, course) {
    if (!student || !course) return false;
    const cIds = course.subCourseIds ? [...course.subCourseIds, course.id] : [course.id];
    const enrolled = student.enrolledCourses || [];
    if (enrolled.some(id => cIds.includes(id))) return true;
    if (student.sections && cIds.some(id => student.sections[id])) return true;
    
    const isPraxis = String(course.id).toLowerCase().includes("praxis") || 
                     String(course.courseCode).toLowerCase().includes("cse212") ||
                     String(course.courseName).toLowerCase().includes("praxis");
    if (isPraxis) {
        return enrolled.some(id => String(id).toLowerCase().includes("praxis") || String(id).toLowerCase().includes("cse212")) ||
               (student.sections && Object.keys(student.sections).some(k => String(k).toLowerCase().includes("praxis") || String(k).toLowerCase().includes("cse212")));
    }
    return false;
}

// استخراج سكشن ومجموعة الطالب أياً كان اسم الفترة المسجل بها
function getStudentSectionMgmt(student, course) {
    if (!student || !course) return null;
    const cIds = course.subCourseIds ? [...course.subCourseIds, course.id] : [course.id];
    if (student.sections) {
        for (const id of cIds) {
            if (student.sections[id]) return student.sections[id];
        }
        for (const [k, v] of Object.entries(student.sections)) {
            if (cIds.some(id => String(k).toLowerCase() === String(id).toLowerCase())) return v;
            if (String(k).toLowerCase().includes("praxis") || String(k).toLowerCase().includes("cse212")) return v;
        }
    }
    if (student.section) return { group: student.section, groupName: student.section };
    if (student.group) return { group: student.group, groupName: student.group };
    return null;
}

function getStaffSlotsForCourse(course, uid) {
    const slots = [];
    if (course.taSlots) {
        Object.values(course.taSlots).forEach(s => {
            if (s.groupName) slots.push({ groupName: s.groupName, schedule: s.schedule || "" });
        });
    }
    return slots;
}
// نظام الترجمة والتعريب الصارم (لا خلط بين اللغتين إطلاقاً)
const I18N = {
    en: {
        portalTitle: "Course & Sections Management Portal",
        portalSub: "Configure academic course profile, grading scheme, TAs, and section groups.",
        courseLabel: "Course:",
        deleteCourse: "Delete Course",
        tabSetup: "Course Setup",
        tabGrading: "Grading Scheme & Quizzes",
        tabTAs: "Teaching Assistants",
        tabSections: "Sections & Labs",
        tabStudents: "Students",
        summaryHeading: "Course Dashboard Summary",
        summaryNature: "Nature",
        summaryStudents: "Students",
        summaryGroups: "Groups",
        summaryTAs: "TAs",
        summaryGrading: "Grading Status",
        summarySchedule: "Schedule",
        theoryOnly: "Theory Only",
        theoryPractical: "Theory + Practical / Lab",
        btnCreateCourse: "Add New Course (+)",
        editCourseHeading: "Course Profile & Lecture Hall Setup",
        courseName: "Course Name",
        courseCode: "Course Code",
        academicLevel: "Academic Level / Year",
        academicDept: "Academic Department",
        courseNature: "Course Nature",
        lectureHall: "Lecture Hall (Engineering Building A)",
        hallHint: "Enter room number only; building letter 'A' is formatted automatically.",
        weeklyDay: "Weekly Lecture Day",
        startTime: "Start Time",
        endTime: "End Time",
        btnSaveSetup: "Save Course Setup",
        duplicateCourse: "Duplicate Course",
        exportCourse: "Export Course Data",
        gradingHeading: "Academic Grading Distribution & Calculation Rules",
        gradingSub: "Configure weight distribution across semester components up to 100 marks.",
        quizzesBox: "Quizzes Component",
        quizCount: "Number of Quizzes",
        quizPolicy: "Calculation Policy",
        quiz1: "1 Quiz", quiz2: "2 Quizzes", quiz3: "3 Quizzes", quiz4: "4 Quizzes",
        assignBox: "Assignments Component",
        assignCount: "Number of Assignments",
        assignPolicy: "Calculation Policy",
        assign1: "1 Assignment", assign2: "2 Assignments", assign3: "3 Assignments", assign4: "4 Assignments",
        policyAvg: "Average of All",
        policyBest1: "Best Score",
        policyBest2: "Best 2 Scores",
        policyBest3: "Best 3 Scores",
        policyBest2Scale25: "Best 2 Scaled to 25 Marks",
        btnGenQuizzes: "Generate Quiz Columns",
        btnMergeQuizzes: "Merge Quizzes (QUIZ)",
        btnGenAssigns: "Generate Assignment Columns",
        btnMergeAssigns: "Merge Assignments (ASSIGNMENT)",
        btnMidterm15: "Generate Midterm Column (15 Marks)",
        btnLabExam15: "Generate Lab Exam Column (15 Marks)",
        btnLabPart10: "Generate Lab Participation (10 Marks)",
        btnFinal40: "Generate Final Exam Column (40 Marks)",
        marksStatus: "Total Configured Marks:",
        marksExceed: "Total grading components exceed 100 marks! Please adjust weights.",
        marksIncomplete: "Grading scheme is incomplete. Remaining marks:",
        marksComplete: "Grading scheme is perfectly balanced (100 / 100 Marks).",
        taHeading: "Teaching Assistants Roster & Workload",
        taSub: "Register TA credentials and distribute tutorial sections and labs.",
        btnCreateTA: "Register New TA (+)",
        thName: "Name", thEmail: "Email", thSections: "Assigned Sections", thWorkload: "Workload", thActions: "Actions",
        noTAs: "No teaching assistants have been assigned to this course yet.",
        sectionsHeading: "Course Sections & Laboratory Groups",
        sectionsSub: "Manage group allocations, room assignments, and schedules.",
        btnAddGroup: "Add New Group (+)",
        assignedTA: "Assigned TA:",
        notAssigned: "Not Assigned",
        theorySection: "Theory Tutorial",
        labSection: "Practical Lab",
        btnViewGroup: "View Group Details",
        groupDetailsTitle: "Group Details & Student Allocation",
        capacityLabel: "Capacity:",
        studentsHeading: "Enrolled Students & Section Allocation",
        studentsSub: "Manage roster groups, transfer students across sections, and auto-distribute.",
        btnAutoDistribute: "Auto-Distribute Students",
        searchPh: "Search by student name or academic ID...",
        noStudents: "No students have been enrolled in this course yet.",
        thId: "Academic ID", thStdName: "Student Name", thGroup: "Assigned Group",
        deleteConfirmTitle: "Delete Course?",
deleteConfirmMsg: "Are you sure you want to delete course {course}? All associated groups, grades, TA links, and session history will be permanently erased. This action cannot be undone.",
        btnConfirmDelete: "Delete Permanently",
        btnCancel: "Cancel",
        tabWarnings: "Disciplinary Warnings",
        warningsHeading: "Attendance Warnings & Disciplinary System",
        warningsSub: "Official event-based disciplinary tracking with audit baselines and legal documents.",
        statWarn1Req: "1st Warning Required",
        statWarn2Req: "2nd Warning Required",
        statFinalReq: "Final Warning / Dismissal",
        btnSendWarn1: "Issue 1st Warning",
        btnSendWarn2: "Issue 2nd Warning",
        btnSendFinal: "Issue Final Warning",
        btnViewDocs: "Disciplinary Dossier",
        thWarnStage: "Disciplinary Stage",
        thPostAbs: "Post-Warning Absences"
    },
    ar: {
        portalTitle: "بوابة إدارة المقرر والسكاشن والمعيدين",
        portalSub: "إعداد بيانات المقرر، ونظام رصد وتوزيع الدرجات، وإدارة المعيدين والجروبات.",
        courseLabel: "المقرر الدراسي:",
        deleteCourse: "حذف المقرر",
        tabSetup: "بيانات المقرر",
        tabGrading: "نظام الدرجات والكويزات",
        tabTAs: "هيئة المعيدين",
        tabSections: "السكاشن والمعامل",
        tabStudents: "الطلاب",
        summaryHeading: "ملخص لوحة المقرر الأكاديمية",
        summaryNature: "طبيعة المقرر",
        summaryStudents: "إجمالي الطلاب",
        summaryGroups: "المجموعات",
        summaryTAs: "المعيدون",
        summaryGrading: "حالة الدرجات",
        summarySchedule: "الموعد الأسبوعي",
        theoryOnly: "نظري فقط",
        theoryPractical: "نظري + عملي / معمل",
        btnCreateCourse: "إضافة مقرر جديد (+)",
        editCourseHeading: "تعديل بيانات المقرر وقاعة المحاضرات",
        courseName: "اسم المقرر الدراسي",
        courseCode: "كود المقرر",
        academicLevel: "الفرقة الدراسية",
        academicDept: "القسم الأكاديمي",
        courseNature: "طبيعة المقرر",
        lectureHall: "قاعة المحاضرات (مبنى هندسة A)",
        hallHint: "أدخل رقم القاعة فقط وسيقوم النظام بإلحاق الحرف 'A' تلقائياً.",
        weeklyDay: "اليوم الأسبوعي للمحاضرة",
        startTime: "وقت البدء",
        endTime: "وقت الانتهاء",
        btnSaveSetup: "حفظ إعدادات المقرر",
        duplicateCourse: "نسخ المقرر لموسم آخر",
        exportCourse: "تصدير بيانات المقرر",
        gradingHeading: "توزيع درجات المقرر وقواعد الاحتساب الأكاديمية",
        gradingSub: "ضبط أوزان أعمال السنة والامتحانات للوصول للحد الأكاديمي المعتمد (100 درجة).",
        quizzesBox: "بند الكويزات والتقييمات السريعة",
        quizCount: "عدد الكويزات المقررة",
        quizPolicy: "طريقة الاحتساب",
        quiz1: "كويز واحد", quiz2: "كويزان", quiz3: "3 كويزات", quiz4: "4 كويزات",
        assignBox: "بند التكليفات والواجبات",
        assignCount: "عدد التكليفات",
        assignPolicy: "طريقة الاحتساب",
        assign1: "تكليف واحد", assign2: "تكليفان", assign3: "3 تكليفات", assign4: "4 تكليفات",
        policyAvg: "المتوسط الحسابي للدرجات",
        policyBest1: "أعلى درجة منفردة",
        policyBest2: "أفضل درجتين",
        policyBest3: "أفضل 3 درجات",
        policyBest2Scale25: "أفضل درجتين محسوبة لـ 25 درجة",
        btnGenQuizzes: "توليد أعمدة الكويزات بالجريدبوك",
        btnMergeQuizzes: "دمج الكويزات في عمود (QUIZ)",
        btnGenAssigns: "توليد أعمدة التكليفات",
        btnMergeAssigns: "دمج التكليفات في عمود (ASSIGNMENT)",
        btnMidterm15: "توليد عمود الميدتيرم (15 درجة)",
        btnLabExam15: "توليد عمود الامتحان العملي (15 درجة)",
        btnLabPart10: "توليد عمود مشاركة المعمل (10 درجات)",
        btnFinal40: "توليد عمود الامتحان النهائي (40 درجة)",
        marksStatus: "إجمالي الدرجات الموزعة:",
        marksExceed: "تنبيه: مجموع بنود التقييم يتجاوز 100 درجة! يرجى تصحيح التوزيع.",
        marksIncomplete: "تنبيه: خطة التوزيع غير مكتملة. الدرجات المتبقية:",
        marksComplete: "توزيع الدرجات متزن ومعتمد بالكامل (100 / 100 درجة).",
        taHeading: "سجل أعضاء هيئة التدريس المعاونة (المعيدين)",
        taSub: "إنشاء حسابات المعيدين وتوزيع سكاشن التمارين والمعامل ومتابعة العبء الأسبوعي.",
        btnCreateTA: "تسجيل معيد جديد (+)",
        thName: "الاسم", thEmail: "البريد الجامعي", thSections: "السكاشن المسندة", thWorkload: "العبء الأسبوعي", thActions: "الإجراءات",
        noTAs: "لم يتم تعيين أي معيدين لهذا المقرر حتى الآن.",
        sectionsHeading: "السكاشن وجروبات المعامل التابعة للمقرر",
        sectionsSub: "إدارة المجموعات، وقاعات التدريس، ومواعيد السكاشن والمعامل.",
        btnAddGroup: "إضافة مجموعة جديدة (+)",
        assignedTA: "المعيد المسؤول:",
        notAssigned: "غير محدد",
        theorySection: "سكشن نظري",
        labSection: "معمل عملي",
        btnViewGroup: "تفاصيل المجموعة والطلاب",
        groupDetailsTitle: "بيانات المجموعة والطلبة المسكنين بها",
        capacityLabel: "السعة الاستيعابية:",
        studentsHeading: "شيت الطلاب وتوزيع المجموعات",
        studentsSub: "تسكين الطلاب داخل المجموعات، النقل المباشر بنقرة زر، والتوزيع التلقائي.",
        btnAutoDistribute: "توزيع الطلاب تلقائياً",
        searchPh: "بحث باسم الطالب أو الرقم الجامعي...",
        noStudents: "لا يوجد طلاب مقيدون في هذا المقرر حالياً.",
        thId: "الرقم الجامعي", thStdName: "اسم الطالب", thGroup: "المجموعة المسكن بها",
        deleteConfirmTitle: "تأكيد حذف المقرر الدراسي؟",
deleteConfirmMsg: "هل أنت متأكد من حذف المقرر {course}؟ سيتم حذف جميع المجموعات، والدرجات، والسكاشن، وسجلات الحضور بشكل نهائي لا يمكن الرجوع عنه.",
        btnConfirmDelete: "تأكيد الحذف النهائي",
        btnCancel: "إلغاء",
        tabWarnings: "الإنذارات التأديبية والوثائق",
        warningsHeading: "منظومة الإنذارات والقرارات التأديبية الأكاديمية",
        warningsSub: "تتبع أكاديمي قائم على الأحداث الموثقة وإعادة تصفير العداد للغيابات اللاحقة دون أثر رجعي.",
        statWarn1Req: "مطلوب إنذار أول",
        statWarn2Req: "مطلوب إنذار ثانٍ",
        statFinalReq: "مطلوب حرمان نهائي",
        btnSendWarn1: "إصدار إنذار أول",
        btnSendWarn2: "إصدار إنذار ثانٍ",
        btnSendFinal: "إصدار إنذار نهائي",
        btnViewDocs: "الملف التأديبي والوثائق",
        thWarnStage: "المرحلة التأديبية",
        thPostAbs: "غيابات ما بعد الإنذار"
    }
};

const MgmtState = {
    activeSubTab: "grading",
    selectedCourseId: null,
    courses: [],
    students: []
};

function isEnglish() {
    return (localStorage.getItem("muc_lang") || "en") === "en";
}

function t(key, params = {}) {
    const lang = isEnglish() ? "en" : "ar";
    let text = I18N[lang][key] || I18N["en"][key] || key;
    Object.keys(params).forEach(k => {
        text = text.replace(new RegExp(`\\{${k}\\}`, "g"), params[k]);
    });
    return text;
}

function escapeHtml(str) {
    if (!str) return "";
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function autoFormatRoom(value) {
    if (!value) return "";
    let clean = String(value).trim().toUpperCase();
    clean = clean.replace(/^A\s*/i, "").replace(/\s*A$/i, "").replace(/^LECTURE ROOM\s*/i, "").trim();
    if (!clean) return "";
    return `${clean} A`;
}
// دالة تحديد بادج القسم الأكاديمي للطالب (عربي وإنجليزي)
function getDeptBadge(dept) {
    const isEn = isEnglish();
    const d = String(dept || "").trim();
    if (d.includes("حاسب") || d.includes("Comp") || d.includes("CCE")) {
        return `<span class="tag" style="background:#E0E7FF; color:#1E3A8A; font-weight:800; font-size:10.5px; margin-inline-start:6px; padding:2px 7px; border-radius:4px; border:1px solid #C7D2FE;">${isEn ? "Comp" : "حاسب"}</span>`;
    }
    if (d.includes("كهرب") || d.includes("EEE") || d.includes("Elect")) {
        return `<span class="tag" style="background:#FEF3C7; color:#B45309; font-weight:800; font-size:10.5px; margin-inline-start:6px; padding:2px 7px; border-radius:4px; border:1px solid #FDE68A;">${isEn ? "EEE" : "كهرباء"}</span>`;
    }
    if (d.includes("روبوت") || d.includes("Robo")) {
        return `<span class="tag" style="background:#DCFCE7; color:#15803D; font-weight:800; font-size:10.5px; margin-inline-start:6px; padding:2px 7px; border-radius:4px; border:1px solid #BBF7D0;">${isEn ? "Robotics" : "روبوتات"}</span>`;
    }
    return "";
}
// ========================================================
// 1. الدالة الرئيسية لرسم الواجهة بالكامل
// ========================================================
export async function renderCourseMgmtView() {
    const root = document.getElementById("course-mgmt-root");
    if (!root) return;

const currentDoc = window.AppState?.currentDoctor || {};
const docId = currentDoc.uid || currentDoc.id || "";
const docEmail = (currentDoc.email || "").toLowerCase().trim();

// استرداد المقررات ودمج فترات مادة براكسيس في كورس رئيسي واحد موحد بكود CSE212
const allLoadedCourses = window.AppState?.courses || [];
let filteredCourses = allLoadedCourses.filter(c => {
    if (!c) return false;
    if (!c.doctorId) return true;
    if (docId && (c.doctorId === docId)) return true;
    if (docEmail && c.doctorEmail && c.doctorEmail.toLowerCase().trim() === docEmail) return true;
    if (currentDoc.role === "admin") return true;
    return false;
});

if (filteredCourses.length === 0 && allLoadedCourses.length > 0) {
    filteredCourses = [...allLoadedCourses];
}

const mergedCoursesMap = new Map();
filteredCourses.forEach(c => {
    const isPraxis = String(c.id || "").toLowerCase().includes("praxis") || 
                     String(c.courseCode || "").toLowerCase().includes("praxis") || 
                     String(c.courseName || "").toLowerCase().includes("praxis");

    if (isPraxis) {
        const key = "praxis_master";
        if (!mergedCoursesMap.has(key)) {
            mergedCoursesMap.set(key, {
                ...c,
                id: "praxis_programming",
                courseCode: "CSE212",
                courseName: "Praxis Programming",
                subCourseIds: ["praxis_programming_lec1", "praxis_programming_lec2"],
                room: "108 A / 201",
                groupTAs: { ...(c.groupTAs || {}) },
                taSlots: { ...(c.taSlots || {}) },
                taNames: { ...(c.taNames || {}) }
            });
        } else {
            const existing = mergedCoursesMap.get(key);
            existing.groupTAs = { ...existing.groupTAs, ...(c.groupTAs || {}) };
            existing.taSlots = { ...existing.taSlots, ...(c.taSlots || {}) };
            existing.taNames = { ...existing.taNames, ...(c.taNames || {}) };
        }
    } else {
        mergedCoursesMap.set(c.id, c);
    }
});

MgmtState.courses = [...mergedCoursesMap.values()];

if (!MgmtState.selectedCourseId && MgmtState.courses.length > 0) {
    MgmtState.selectedCourseId = MgmtState.courses[0].id;
}

const activeCourse = MgmtState.courses.find(c => c.id === MgmtState.selectedCourseId) || MgmtState.courses[0];

    root.innerHTML = `
        <div class="section-card" style="border: 1px solid var(--border-color); border-radius: 12px; padding: 1.25rem; background: var(--bg-surface, #fff); margin-top: 0;">
            
            <!-- الشريط العلوي الحصري للمقرر: الاختيار + زر الحذف المشروط -->
            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; border-bottom: 1px solid var(--border-color); padding-bottom: 0.9rem; margin-bottom: 1.15rem;">
                <div>
                    <h3 style="font-size: 1.25rem; font-weight: 800; margin: 0; color: var(--text-main);">
                        <i class="fa-solid fa-sliders" style="color: var(--muc-primary, #7A0C16);"></i>
                        ${escapeHtml(t("portalTitle"))}
                    </h3>
                    <p class="text-subtle" style="font-size: 0.82rem; margin: 3px 0 0;">
                        ${escapeHtml(t("portalSub"))}
                    </p>
                </div>

<div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">


                    <div style="display: flex; align-items: center; gap: 8px;">
                        <label style="font-size: 12px; font-weight: 700;">${escapeHtml(t("courseLabel"))}</label>
                        <select id="mgmt-course-select" class="form-control" style="font-weight: 800; min-width: 230px; color: var(--muc-primary, #7A0C16); border: 1.5px solid var(--muc-accent, #C59B27); cursor: pointer;">
                            ${MgmtState.courses.map(c => `
                                <option value="${c.id}" ${c.id === (activeCourse?.id) ? "selected" : ""}>
                                    ${escapeHtml(c.courseCode)} — ${escapeHtml(c.courseName)}
                                </option>
                            `).join("")}
                        </select>
                    </div>


                </div>
            </div>

            <!-- ألسنة التبويب الخمسة الرسمية -->
            <div style="display: flex; gap: 6px; border-bottom: 2px solid var(--border-color); margin-bottom: 1.25rem; overflow-x: auto;">

                <button type="button" class="mgmt-tab-btn ${MgmtState.activeSubTab === 'grading' ? 'active' : ''}" data-subtab="grading">
                    <i class="fa-solid fa-calculator"></i> ${escapeHtml(t("tabGrading"))}
                </button>
                <button type="button" class="mgmt-tab-btn ${MgmtState.activeSubTab === 'tas' ? 'active' : ''}" data-subtab="tas">
                    <i class="fa-solid fa-user-tie"></i> ${escapeHtml(t("tabTAs"))}
                </button>
                <button type="button" class="mgmt-tab-btn ${MgmtState.activeSubTab === 'sections' ? 'active' : ''}" data-subtab="sections">
                    <i class="fa-solid fa-layer-group"></i> ${escapeHtml(t("tabSections"))}
                </button>
<button type="button" class="mgmt-tab-btn ${MgmtState.activeSubTab === 'students' ? 'active' : ''}" data-subtab="students">
                    <i class="fa-solid fa-users"></i> ${escapeHtml(t("tabStudents"))}
                </button>
                <button type="button" class="mgmt-tab-btn ${MgmtState.activeSubTab === 'warnings' ? 'active' : ''}" data-subtab="warnings" style="${MgmtState.activeSubTab === 'warnings' ? 'background:#DC2626; border-color:#DC2626;' : ''}">
                    <i class="fa-solid fa-triangle-exclamation"></i> ${escapeHtml(t("tabWarnings"))}
                </button>
            </div>

            <!-- محتوى التبويب المختار -->
            <div id="mgmt-tab-content"></div>
        </div>

        <style>
            .mgmt-tab-btn {
                background: var(--bg-card, #fff);
                border: 1px solid var(--border-color, #CBD5E1);
                border-bottom: none;
                padding: 0.6rem 1.25rem;
                font-size: 13px;
                font-weight: 800;
                color: var(--text-sub, #64748B);
                cursor: pointer;
                border-radius: 8px 8px 0 0;
                display: inline-flex;
                align-items: center;
                gap: 6px;
                white-space: nowrap;
                transition: all 0.2s ease;
            }
            .mgmt-tab-btn:hover {
                background: rgba(122, 12, 22, 0.05);
                color: var(--muc-primary, #7A0C16);
            }
            .mgmt-tab-btn.active {
                background: var(--muc-primary, #7A0C16);
                color: #fff;
                border-color: var(--muc-primary, #7A0C16);
            }
            .mgmt-table th {
                background: var(--bg-table-header, #E2E8F0);
                color: var(--text-main, #0F172A);
                font-weight: 800;
                padding: 9px 12px;
                border: 1px solid var(--border-color, #CBD5E1);
                font-size: 12.5px;
            }
            .mgmt-table td {
                padding: 8px 12px;
                border: 1px solid var(--border-color, #CBD5E1);
                font-size: 13px;
                vertical-align: middle;
            }
            .mgmt-table tr:nth-child(even) td {
                background: var(--bg-table-zebra, #F8FAFC);
            }
            .help-tooltip-icon {
                cursor: pointer;
                color: var(--muc-accent, #C59B27);
                margin-inline-start: 4px;
            }
        </style>
    `;

    // تبديل المقرر النشط
    document.getElementById("mgmt-course-select")?.addEventListener("change", (e) => {
        MgmtState.selectedCourseId = e.target.value;
        renderCourseMgmtView();
    });

    // تبديل التبويبات الخمسة
    document.querySelectorAll(".mgmt-tab-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            MgmtState.activeSubTab = btn.getAttribute("data-subtab");
            renderCourseMgmtView();
        });
    });

// تشغيل معالج إنشاء المقرر المركزي
    document.getElementById("btn-master-create-course")?.addEventListener("click", () => {
        openCourseWizard();
    });

    // معالج حذف المقرر الآمن مع تنظيف كل متعلقاته بدون نوافذ المتصفح
    document.getElementById("btn-delete-course-header")?.addEventListener("click", async () => {
        if (!activeCourse) return;

        const isEnMode = isEnglish();
        const deleteMsg = isEnMode 
            ? `Are you sure you want to delete course [${activeCourse.courseCode} - ${activeCourse.courseName}]?\n\nThis will permanently remove its section groups, TA links, enrolled student allocations, attendance sessions, and gradebook records.`
            : `هل أنت متأكد من حذف مقرر [${activeCourse.courseCode} - ${activeCourse.courseName}]؟\n\nسيتم مسح جميع المجموعات، وروابط المعيدين، وسجلات الحضور والغياب، وتوزيع الدرجات نهائياً.`;

        // استخدام نافذة المنظومة الرسمية لمنع الحذف بالخطأ وإلغاء اسم الموقع
        const confirmed = window.showCustomConfirm 
            ? await window.showCustomConfirm({
                title: isEnMode ? "Delete Academic Course" : "تأكيد حذف المقرر الدراسي",
                message: deleteMsg,
                confirmText: isEnMode ? "Delete Permanently" : "تأكيد الحذف النهائي",
                cancelText: isEnMode ? "Cancel" : "إلغاء",
                isDanger: true
            })
            : confirm(deleteMsg);

        if (!confirmed) return;

        const delBtn = document.getElementById("btn-delete-course-header");
        if (delBtn) {
            delBtn.disabled = true;
            delBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i>`;
        }

        try {
// 1. حذف المقرر وجميع سجلاته التابعة وجلساته وإنذاراته بشكل تتابعي كامل
    const { deleteCourseCascade } = await import("./firebase.js");
    await deleteCourseCascade(activeCourse.id);

            // 4. تحديث حالة التطبيق الموضعية
            if (window.AppState?.courses) {
                window.AppState.courses = window.AppState.courses.filter(c => c.id !== activeCourse.id);
            }
            MgmtState.courses = MgmtState.courses.filter(c => c.id !== activeCourse.id);
            MgmtState.selectedCourseId = MgmtState.courses[0]?.id || null;

            (window.showToast || alert)(isEnMode ? "Course and all associated records deleted." : "تم حذف المقرر وكافة سجلاته التابعة بنجاح.", "success");
            renderCourseMgmtView();
        } catch (err) {
            alert("Error: " + err.message);
            if (delBtn) {
                delBtn.disabled = false;
                delBtn.innerHTML = `<i class="fa-solid fa-trash-can"></i> ${escapeHtml(t("deleteCourse"))}`;
            }
        }
    });

// فتح التبويب الفرعي
    if (MgmtState.activeSubTab === "setup") renderCourseSetupTab(activeCourse);
    else if (MgmtState.activeSubTab === "grading") renderGradingSchemeTab(activeCourse);
    else if (MgmtState.activeSubTab === "tas") await renderTAsTab(activeCourse);
    else if (MgmtState.activeSubTab === "sections") renderSectionsTab(activeCourse);
    else if (MgmtState.activeSubTab === "students") renderStudentsTab(activeCourse);
    else if (MgmtState.activeSubTab === "warnings") await renderWarningsTab(activeCourse);
}

// ========================================================
// 2. التبويب 1: إعداد المقرر كمركز قيادة (Course Setup)
// ========================================================
function renderCourseSetupTab(course) {
    const container = document.getElementById("mgmt-tab-content");
    if (!container) return;

    if (!course) {
        container.innerHTML = `
            <div style="text-align: center; padding: 3rem 1.5rem; background: var(--bg-card, #fff); border-radius: 12px; border: 1.5px dashed var(--border-color); margin-top: 1rem;">
                <i class="fa-solid fa-book-bookmark" style="font-size: 2.8rem; color: var(--muc-accent, #C59B27); margin-bottom: 1rem;"></i>
                <h4 style="font-weight: 800; color: var(--text-main); margin-bottom: 0.5rem;">لا توجد مقررات دراسية محددة</h4>
                <p style="color: var(--text-muted); font-size: 13px; margin-bottom: 1.25rem;">يرجى اختيار مقرر من القائمة العلوية أو البدء بإضافة مقرر جديد.</p>
                <button type="button" id="btn-open-create-modal-empty" class="btn btn-primary" style="font-weight: 800; padding: 0.55rem 1.4rem;">
                    <i class="fa-solid fa-plus-circle"></i> ${escapeHtml(t("btnCreateCourse"))}
                </button>
            </div>
        `;
document.getElementById("btn-open-create-modal-empty")?.addEventListener("click", () => {
            openCourseWizard();
        });
        return;
    }

const allStudents = (window.AppState?.students || []).filter(s => isStudentInCourseMgmt(s, course));
    const groups = getCourseGroupNames(course);
    const tasCount = (course.taIds || []).length;
    const isPractical = course.nature !== "theory";
    const currentRoom = (course.room || "").replace(/\s*A$/i, "").replace(/^A\s*/i, "").trim();

    container.innerHTML = `
        <!-- كارت ملخص لوحة المقرر الأكاديمية بالأعلى -->
        <div style="background: var(--bg-table-zebra, #F8FAFC); border: 1.5px solid var(--border-color); border-radius: 10px; padding: 1rem 1.25rem; margin-bottom: 1.25rem;">
<div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; flex-wrap: wrap;">
                <h4 style="margin: 0; font-size: 1rem; font-weight: 800; color: var(--muc-primary, #7A0C16);">
                    <i class="fa-solid fa-chart-simple"></i> ${escapeHtml(t("summaryHeading"))}
                </h4>
            </div>

            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 10px; text-align: center;">
                <div style="background:#fff; border:1px solid var(--border-color); border-radius:8px; padding:8px;">
                    <span style="font-size:11px; color:var(--text-muted); display:block;">${escapeHtml(t("summaryNature"))}</span>
                    <strong style="color:var(--muc-primary); font-size:12px;">${isPractical ? escapeHtml(t("theoryPractical")) : escapeHtml(t("theoryOnly"))}</strong>
                </div>
                <div style="background:#fff; border:1px solid var(--border-color); border-radius:8px; padding:8px;">
                    <span style="font-size:11px; color:var(--text-muted); display:block;">${escapeHtml(t("summaryStudents"))}</span>
                    <strong style="font-size:14px;">${allStudents.length}</strong>
                </div>
                <div style="background:#fff; border:1px solid var(--border-color); border-radius:8px; padding:8px;">
                    <span style="font-size:11px; color:var(--text-muted); display:block;">${escapeHtml(t("summaryGroups"))}</span>
                    <strong style="font-size:14px;">${groups.length}</strong>
                </div>
                <div style="background:#fff; border:1px solid var(--border-color); border-radius:8px; padding:8px;">
                    <span style="font-size:11px; color:var(--text-muted); display:block;">${escapeHtml(t("summaryTAs"))}</span>
                    <strong style="font-size:14px;">${tasCount}</strong>
                </div>
                <div style="background:#fff; border:1px solid var(--border-color); border-radius:8px; padding:8px;">
                    <span style="font-size:11px; color:var(--text-muted); display:block;">${escapeHtml(t("summarySchedule"))}</span>
                    <strong style="font-size:11.5px; color:#B45309;">${escapeHtml(course.room || "118 A")}</strong>
                </div>
            </div>
        </div>

        <!-- نموذج تعديل وتكوين بيانات المقرر -->
        <div style="max-width: 800px; background: var(--bg-card, #fff); border: 1px solid var(--border-color); border-radius: 10px; padding: 1.25rem;">
            <h4 style="font-size: 1.05rem; font-weight: 800; margin-bottom: 1rem; color: var(--muc-primary);">
                <i class="fa-solid fa-pen-to-square"></i> ${escapeHtml(t("editCourseHeading"))}
            </h4>

            <form id="form-update-course-setup">
                <div style="display: grid; grid-template-columns: 1.5fr 1fr; gap: 10px; margin-bottom: 10px;">
                    <div>
                        <label style="font-size: 11.5px; font-weight: 700; display: block; margin-bottom: 3px;">${escapeHtml(t("courseName"))} *</label>
                        <input type="text" id="setup-course-name" class="form-control" value="${escapeHtml(course.courseName)}" required>
                    </div>
                    <div>
                        <label style="font-size: 11.5px; font-weight: 700; display: block; margin-bottom: 3px;">${escapeHtml(t("courseCode"))} *</label>
                        <input type="text" id="setup-course-code" class="form-control" value="${escapeHtml(course.courseCode)}" required>
                    </div>
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr 1.2fr; gap: 10px; margin-bottom: 10px;">
                    <div>
                        <label style="font-size: 11.5px; font-weight: 700; display: block; margin-bottom: 3px;">${escapeHtml(t("academicLevel"))} *</label>
                        <select id="setup-course-year" class="form-control" style="font-weight: 700;">
                            <option value="1" ${course.academicYear === "1" ? "selected" : ""}>Level 1 / الفرقة الأولى</option>
                            <option value="2" ${course.academicYear === "2" || !course.academicYear ? "selected" : ""}>Level 2 / الفرقة الثانية</option>
                            <option value="3" ${course.academicYear === "3" ? "selected" : ""}>Level 3 / الفرقة الثالثة</option>
                            <option value="4" ${course.academicYear === "4" ? "selected" : ""}>Level 4 / الفرقة الرابعة</option>
                        </select>
                    </div>

                    <div>
                        <label style="font-size: 11.5px; font-weight: 700; display: block; margin-bottom: 3px;">${escapeHtml(t("courseNature"))} *</label>
                        <select id="setup-course-nature" class="form-control" style="font-weight: 700; color:var(--muc-primary);">
                            <option value="practical" ${isPractical ? "selected" : ""}>${escapeHtml(t("theoryPractical"))}</option>
                            <option value="theory" ${!isPractical ? "selected" : ""}>${escapeHtml(t("theoryOnly"))}</option>
                        </select>
                    </div>

                    <div>
                        <label style="font-size: 11.5px; font-weight: 700; display: block; margin-bottom: 3px;">${escapeHtml(t("academicDept"))} *</label>
                        <select id="setup-course-dept" class="form-control" style="font-weight: 700;">
                            <option value="هندسة الحاسب" ${course.department === "هندسة الحاسب" ? "selected" : ""}>هندسة الحاسب</option>
                            <option value="هندسة كهربية وإلكترونية" ${course.department === "هندسة كهربية وإلكترونية" ? "selected" : ""}>هندسة كهربية وإلكترونية</option>
                            <option value="هندسة معمارية" ${course.department === "هندسة معمارية" ? "selected" : ""}>هندسة معمارية</option>
                            <option value="هندسة الروبوتات" ${course.department === "هندسة الروبوتات" ? "selected" : ""}>هندسة الروبوتات</option>
                        </select>
                    </div>
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 12px;">
                    <div>
                        <label style="font-size: 11.5px; font-weight: 700; display: block; margin-bottom: 3px;">
                            ${escapeHtml(t("lectureHall"))} *
                        </label>
                        <input type="text" id="setup-course-room" class="form-control" value="${escapeHtml(currentRoom)}" placeholder="118" required style="font-weight: 800;">
                        <small style="font-size: 11px; color: var(--text-muted);">${escapeHtml(t("hallHint"))}</small>
                    </div>

<div>
                        <label style="font-size: 11.5px; font-weight: 700; display: block; margin-bottom: 3px;">${escapeHtml(t("weeklyDay"))} *</label>
                        <select id="setup-course-day" class="form-control" style="font-weight: 700;">
                            ${["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس"].map(day => `
                                <option value="${day}" ${(course.weeklyDay === day || course.day === day || (course.schedule || '').includes(day)) ? "selected" : ""}>${day}</option>
                            `).join("")}
                        </select>
                    </div>
                </div>

                <button type="submit" class="btn btn-primary" style="font-weight: 800; padding: 0.6rem 1.8rem;">
                    <i class="fa-solid fa-floppy-disk"></i> ${escapeHtml(t("btnSaveSetup"))}
                </button>
            </form>
        </div>


    `;



// تحديث الإعدادات مع تشغيل العداد الدائري (0% إلى 100%)
document.getElementById("form-update-course-setup")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const submitBtn = e.target.querySelector("button[type='submit']");
        const origHtml = submitBtn ? submitBtn.innerHTML : "";
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> ${isEnglish() ? "Saving Changes..." : "جاري الحفظ والتحديث..."}`;
        }

        const formattedRoom = autoFormatRoom(document.getElementById("setup-course-room").value);
        const dayVal = document.getElementById("setup-course-day").value;
        const nameVal = document.getElementById("setup-course-name").value.trim();
        const codeVal = document.getElementById("setup-course-code").value.trim().toUpperCase();
        const yearVal = document.getElementById("setup-course-year").value;
        const natureVal = document.getElementById("setup-course-nature").value;
        const deptVal = document.getElementById("setup-course-dept").value;

        const newSchedule = `${dayVal} ${course.startTime || '09:00'} - ${course.endTime || '10:50'}`;

        const updates = {
            courseName: nameVal,
            courseCode: codeVal,
            academicYear: yearVal,
            nature: natureVal,
            department: deptVal,
            room: formattedRoom,
            weeklyDay: dayVal,
            day: dayVal,
            schedule: newSchedule
        };

        try {
            // 1. تحديث الكائن الحي والكاش فوراً
            Object.assign(course, updates);
            const targetIds = (course.subCourseIds && course.subCourseIds.length > 0) ? course.subCourseIds : [course.id];

            if (window.AppState && Array.isArray(window.AppState.courses)) {
                window.AppState.courses.forEach((c, idx) => {
                    if (c.id === course.id || targetIds.includes(c.id)) {
                        window.AppState.courses[idx] = { ...c, ...updates };
                    }
                });
                localStorage.setItem("muc_offline_courses", JSON.stringify(window.AppState.courses));
            }

            // 2. الحفظ في Firestore مع دعم المقررات المدمجة وحماية المهلة
            if (navigator.onLine) {
                await mgmtWithTimeout(
                    Promise.all(targetIds.map(cid => setDoc(doc(db, "courses", cid), { ...updates, updatedAt: serverTimestamp() }, { merge: true }))),
                    4000
                );
            }

            notifyMgmt(isEnglish() ? "✅ Course setup saved and updated!" : "✅ تم حفظ وتحديث إعدادات المقرر بنجاح!", "success");
            if (typeof window.populateDashboardUI === "function") window.populateDashboardUI();
            renderCourseMgmtView();
        } catch (err) {
            notifyMgmt("Error: " + err.message, "danger");
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = origHtml;
            }
        }
    });
}



// ========================================================
// 3. التبويب 2: نظام الدرجات الأكاديمي المتزن (Grading Scheme)
// ========================================================
function renderGradingSchemeTab(course) {
    const container = document.getElementById("mgmt-tab-content");
    if (!container || !course) return;

const isPractical = course.nature !== "theory";
    const quizWeight = isPractical ? 10 : 25;
    const assignWeight = 10; // 10 واجبات للنظري والعملي
    const attendWeight = isPractical ? 0 : 10; // 10 درجات حضور وغياب للنظري
    const midtermWeight = 15;
    const labExamWeight = isPractical ? 15 : 0;
    const labPartWeight = isPractical ? 10 : 0;
    const finalWeight = 40;

    const totalMarks = quizWeight + assignWeight + attendWeight + midtermWeight + labExamWeight + labPartWeight + finalWeight;
    const isBalanced = totalMarks === 100;

    container.innerHTML = `
        <div style="display: flex; flex-direction: column; gap: 1rem;">
            
            <!-- شريط التحقق الذكي من المجموع الأكاديمي -->
            <div style="background: ${isBalanced ? '#F0FDF4' : '#FEF2F2'}; border: 1.5px solid ${isBalanced ? '#BBF7D0' : '#FECACA'}; border-radius: 10px; padding: 1rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
                <div>
                    <strong style="font-size: 1.05rem; color: ${isBalanced ? '#15803D' : '#DC2626'};">
                        <i class="fa-solid ${isBalanced ? 'fa-circle-check' : 'fa-triangle-exclamation'}"></i>
                        ${escapeHtml(t("marksStatus"))} ${totalMarks} / 100
                    </strong>
                    <span style="display: block; font-size: 11.5px; color: var(--text-muted); margin-top: 2px;">
                        ${isBalanced ? escapeHtml(t("marksComplete")) : (totalMarks > 100 ? escapeHtml(t("marksExceed")) : `${escapeHtml(t("marksIncomplete"))} ${100 - totalMarks}`)}
                    </span>
                </div>

<div style="display: flex; gap: 6px; flex-wrap: wrap;">
                    <span class="badge" style="background:#E0E7FF; color:#1E3A8A; font-weight:700;">Quizzes: ${quizWeight}</span>
                    <span class="badge" style="background:#E0E7FF; color:#1E3A8A; font-weight:700;">Assignments: 10</span>
                    <span class="badge" style="background:#FEF3C7; color:#B45309; font-weight:700;">Midterm: 15</span>
                    ${isPractical ? `
                        <span class="badge" style="background:#DCFCE7; color:#15803D; font-weight:700;">Lab Exam: 15</span>
                        <span class="badge" style="background:#DCFCE7; color:#15803D; font-weight:700;">Lab Part: 10</span>
                    ` : `
                        <span class="badge" style="background:#DCFCE7; color:#15803D; font-weight:700;">Attendance: 10</span>
                    `}
                    <span class="badge" style="background:#FEE2E2; color:#DC2626; font-weight:800;">Final Exam: 40</span>
                </div>
            </div>

            <!-- شبكة بنود التقييم حسب طبيعة الكورس -->
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                
                <!-- كارت الكويزات -->
                <div style="background:var(--bg-card); border:1px solid var(--border-color); border-radius:10px; padding:1.25rem;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                        <h4 style="margin:0; font-size:1.05rem; font-weight:800; color:var(--muc-primary);">
                            <i class="fa-solid fa-list-check"></i> ${escapeHtml(t("quizzesBox"))} [${quizWeight} Marks]
                        </h4>
                    </div>

                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:12px;">
                        <div>
                            <label style="font-size:11.5px; font-weight:700; display:block; margin-bottom:3px;">${escapeHtml(t("quizCount"))}</label>
                            <select id="scheme-quiz-count" class="form-control" style="font-weight:700;">
                                <option value="1">${escapeHtml(t("quiz1"))}</option>
                                <option value="2">${escapeHtml(t("quiz2"))}</option>
                                <option value="3" selected>${escapeHtml(t("quiz3"))}</option>
                                <option value="4">${escapeHtml(t("quiz4"))}</option>
                            </select>
                        </div>
                        <div>
                            <label style="font-size:11.5px; font-weight:700; display:block; margin-bottom:3px;">
                                ${escapeHtml(t("quizPolicy"))}
                                <i class="fa-solid fa-circle-question help-tooltip-icon" id="help-quiz-policy" title="Explanation of calculation formula"></i>
                            </label>
                            <select id="scheme-quiz-policy" class="form-control" style="font-weight:700; color:var(--muc-primary);">
                                <option value="avg">${escapeHtml(t("policyAvg"))}</option>
                                <option value="best_1">${escapeHtml(t("policyBest1"))}</option>
                                <option value="best_2">${escapeHtml(t("policyBest2"))}</option>
                                ${!isPractical ? `<option value="best_2_scale" selected>${escapeHtml(t("policyBest2Scale25"))}</option>` : ""}
                            </select>
                        </div>
                    </div>

                    <div style="display:flex; gap:8px;">
                        <button type="button" id="btn-generate-quizzes" class="btn btn-secondary btn-sm" style="flex:1; font-weight:800;">
                            <i class="fa-solid fa-table-columns"></i> ${escapeHtml(t("btnGenQuizzes"))}
                        </button>
                        <button type="button" id="btn-merge-quizzes" class="btn btn-sm" style="flex:1; font-weight:800; background:#C59B27; color:#000;">
                            <i class="fa-solid fa-code-merge"></i> ${escapeHtml(t("btnMergeQuizzes"))}
                        </button>
                    </div>
                </div>

                <!-- كارت الواجبات (يبدأ من 1 دائماً) -->
                <div style="background:var(--bg-card); border:1px solid var(--border-color); border-radius:10px; padding:1.25rem;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                        <h4 style="margin:0; font-size:1.05rem; font-weight:800; color:var(--muc-primary);">
                            <i class="fa-solid fa-file-pen"></i> ${escapeHtml(t("assignBox"))} [${assignWeight} Marks]
                        </h4>
                    </div>

                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:12px;">
                        <div>
                            <label style="font-size:11.5px; font-weight:700; display:block; margin-bottom:3px;">${escapeHtml(t("assignCount"))}</label>
                            <select id="scheme-assign-count" class="form-control" style="font-weight:700;">
                                <option value="1">${escapeHtml(t("assign1"))}</option>
                                <option value="2">${escapeHtml(t("assign2"))}</option>
                                <option value="3" selected>${escapeHtml(t("assign3"))}</option>
                                <option value="4">${escapeHtml(t("assign4"))}</option>
                            </select>
                        </div>
                        <div>
                            <label style="font-size:11.5px; font-weight:700; display:block; margin-bottom:3px;">
                                ${escapeHtml(t("assignPolicy"))}
                                <i class="fa-solid fa-circle-question help-tooltip-icon" id="help-assign-policy" title="Explanation of calculation formula"></i>
                            </label>
                            <select id="scheme-assign-policy" class="form-control" style="font-weight:700;">
                                <option value="avg" selected>${escapeHtml(t("policyAvg"))}</option>
                                <option value="best_1">${escapeHtml(t("policyBest1"))}</option>
                                <option value="best_2">${escapeHtml(t("policyBest2"))}</option>
                                <option value="best_3">${escapeHtml(t("policyBest3"))}</option>
                            </select>
                        </div>
                    </div>

                    <div style="display:flex; gap:8px;">
                        <button type="button" id="btn-generate-assignments" class="btn btn-secondary btn-sm" style="flex:1; font-weight:800;">
                            <i class="fa-solid fa-table-columns"></i> ${escapeHtml(t("btnGenAssigns"))}
                        </button>
                        <button type="button" id="btn-merge-assignments" class="btn btn-sm" style="flex:1; font-weight:800; background:#7A0C16; color:#fff;">
                            <i class="fa-solid fa-code-merge"></i> ${escapeHtml(t("btnMergeAssigns"))}
                        </button>
                    </div>
                </div>

                <!-- شريط أزرار الميدتيرم، الفاينال، والعملي -->
                <div style="grid-column: 1 / -1; background:var(--bg-table-zebra); border:1px solid var(--border-color); border-radius:10px; padding:1.25rem;">
                    <h5 style="margin:0 0 10px; font-size:0.95rem; font-weight:800;">
                        <i class="fa-solid fa-award"></i> Major Examinations & Assessment Columns
                    </h5>
<div style="display:flex; gap:10px; flex-wrap:wrap;">
                        <button type="button" id="btn-add-midterm-col" class="btn btn-secondary btn-sm" style="font-weight:800;">
                            <i class="fa-solid fa-plus"></i> ${escapeHtml(t("btnMidterm15"))}
                        </button>

                        ${isPractical ? `
                            <button type="button" id="btn-add-lab-exam-col" class="btn btn-secondary btn-sm" style="font-weight:800;">
                                <i class="fa-solid fa-flask"></i> ${escapeHtml(t("btnLabExam15"))}
                            </button>
                            <button type="button" id="btn-add-lab-part-col" class="btn btn-secondary btn-sm" style="font-weight:800;">
                                <i class="fa-solid fa-hand-holding-hand"></i> ${escapeHtml(t("btnLabPart10"))}
                            </button>
                        ` : `
                            <button type="button" id="btn-add-attend-col" class="btn btn-secondary btn-sm" style="font-weight:800;">
                                <i class="fa-solid fa-user-check"></i> ${isEnglish() ? "Generate Attendance Column (10 Marks)" : "توليد عمود الحضور والغياب (10 درجات)"}
                            </button>
                        `}

                        <button type="button" id="btn-add-final-col" class="btn btn-sm" style="background:#7A0C16; color:#fff; font-weight:800; border:none; border-radius:6px; padding:0.4rem 0.9rem; cursor:pointer;">
                            <i class="fa-solid fa-graduation-cap"></i> ${escapeHtml(t("btnFinal40"))}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;

    // معالجات المساعدة
    document.getElementById("help-quiz-policy")?.addEventListener("click", () => {
        const isEn = isEnglish();
        alert(isEn 
            ? "Quiz Policy Formula:\n• Average: Sum of all entered quizzes / total count.\n• Best: Takes highest quiz mark.\n• Best 2 Scaled: Takes best 2 quizzes and scales total up to 25 marks."
            : "قواعد احتساب الكويز:\n• المتوسط: مجموع الكويزات مقسوماً على عددها.\n• الأعلى: احتساب أعلى درجة كويز منفردة.\n• أفضل كويزين لـ 25: جمع أفضل درجتين وضربهما في 1.25 ليصبح المجموع 25 درجة.");
    });

    document.getElementById("help-assign-policy")?.addEventListener("click", () => {
        const isEn = isEnglish();
        alert(isEn 
            ? "Assignment Policy Formula:\n• Average: Average grade of all submitted assignments.\n• Best: Takes the highest assignment score.\n• Best 2/3: Takes the highest two or three scores."
            : "قواعد احتساب الواجبات:\n• المتوسط: متوسط درجات كافة التكليفات المسلمة.\n• الأعلى: احتساب أعلى درجة تكليف.\n• أفضل 2/3: جمع أعلى درجات التكليفات وتثبيتها.");
    });

// Helper لتشغيل سبينر الزر وتحديث شيت الدرجات فوراً
    async function runGradingBtnAction(btnId, actionFn, successMsg) {
        const btn = document.getElementById(btnId);
        const orig = btn ? btn.innerHTML : "";
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Processing...`;
        }
        try {
            await actionFn();
            if (successMsg) notifyMgmt(successMsg, "success");
        } catch (err) {
            notifyMgmt("Error: " + err.message, "danger");
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = orig;
            }
        }
    }

    // 1. توليد الكويزات
    document.getElementById("btn-generate-quizzes")?.addEventListener("click", () => {
        const count = parseInt(document.getElementById("scheme-quiz-count").value, 10) || 3;
        runGradingBtnAction(
            "btn-generate-quizzes",
            () => generateAssessmentColumns(course.id, "Quiz", count, 10),
            isEnglish() ? `✅ Generated ${count} Quiz columns in Gradebook!` : `✅ تم توليد ${count} أعمدة كويزات في شيت الدرجات!`
        );
    });

    // 2. دمج الكويزات
    document.getElementById("btn-merge-quizzes")?.addEventListener("click", () => {
        const policy = document.getElementById("scheme-quiz-policy").value;
        runGradingBtnAction(
            "btn-merge-quizzes",
            () => mergeAssessmentColumns(course.id, "Quiz", "QUIZ", policy, quizWeight),
            ""
        );
    });

    // 3. توليد الواجبات
    document.getElementById("btn-generate-assignments")?.addEventListener("click", () => {
        const count = parseInt(document.getElementById("scheme-assign-count").value, 10) || 3;
        runGradingBtnAction(
            "btn-generate-assignments",
            () => generateAssessmentColumns(course.id, "Assignment", count, 10),
            isEnglish() ? `✅ Generated ${count} Assignment columns in Gradebook!` : `✅ تم توليد ${count} أعمدة تكليفات في شيت الدرجات!`
        );
    });

    // 4. دمج الواجبات
    document.getElementById("btn-merge-assignments")?.addEventListener("click", () => {
        const policy = document.getElementById("scheme-assign-policy").value;
        runGradingBtnAction(
            "btn-merge-assignments",
            () => mergeAssessmentColumns(course.id, "Assignment", "ASSIGNMENT", policy, assignWeight),
            ""
        );
    });

    // 5. إضافة الميدتيرم (15 درجة)
    document.getElementById("btn-add-midterm-col")?.addEventListener("click", () => {
        runGradingBtnAction(
            "btn-add-midterm-col",
            () => addSpecificColumn(course.id, "Midterm", 15),
            isEnglish() ? "✅ Midterm column (15 Marks) added to Gradebook!" : "✅ تمت إضافة عمود Midterm (15 درجة) في شيت الدرجات!"
        );
    });

    // إضافة عمود الحضور والغياب للنظري (10 درجات)
    document.getElementById("btn-add-attend-col")?.addEventListener("click", () => {
        runGradingBtnAction(
            "btn-add-attend-col",
            () => addSpecificColumn(course.id, "Attendance", 10),
            isEnglish() ? "✅ Attendance column (10 Marks) added to Gradebook!" : "✅ تمت إضافة عمود الحضور والغياب (10 درجات) في شيت الدرجات!"
        );
    });

    // 6. إضافة الفاينال (40 درجة)
    document.getElementById("btn-add-final-col")?.addEventListener("click", () => {
        runGradingBtnAction(
            "btn-add-final-col",
            () => addSpecificColumn(course.id, "Final Exam", 40),
            isEnglish() ? "✅ Final Exam column (40 Marks) added to Gradebook!" : "✅ تمت إضافة عمود الامتحان النهائي (40 درجة) في شيت الدرجات!"
        );
    });

    // 7. أعمدة العملي
    document.getElementById("btn-add-lab-exam-col")?.addEventListener("click", () => {
        runGradingBtnAction(
            "btn-add-lab-exam-col",
            () => addSpecificColumn(course.id, "Lab Exam", 15),
            isEnglish() ? "✅ Lab Exam column (15 Marks) added to Gradebook!" : "✅ تمت إضافة عمود امتحان العملي (15 درجة)!"
        );
    });

    document.getElementById("btn-add-lab-part-col")?.addEventListener("click", () => {
        runGradingBtnAction(
            "btn-add-lab-part-col",
            () => addSpecificColumn(course.id, "Lab Participation", 10),
            isEnglish() ? "✅ Lab Participation column (10 Marks) added to Gradebook!" : "✅ تمت إضافة عمود مشاركة المعمل (10 درجات)!"
        );
    });
}

// دالة توليد الأعمدة بالتسلسل ابتداءً من 1 مع تحديث الكاش المحلي فوراً
async function generateAssessmentColumns(courseId, prefix, count, maxVal) {
    const localData = (window.getCourseGradesData && window.getCourseGradesData(courseId)) || { columns: [], scores: {}, rules: [] };
    const existing = Array.isArray(localData.columns) ? [...localData.columns] : [];

    const newCols = [];
    for (let i = 1; i <= count; i++) {
        const title = `${prefix} ${i}`;
        const colId = `col_${prefix.toLowerCase()}_${i}`;
        if (!existing.some(c => c.id === colId || c.title.toLowerCase() === title.toLowerCase())) {
            newCols.push({ id: colId, title: title, max: maxVal });
        }
    }

    if (newCols.length > 0) {
        const mergedCols = [...existing, ...newCols];
        localData.columns = mergedCols;
        if (window.AppState?.courseGradesCache) window.AppState.courseGradesCache[courseId] = localData;
        localStorage.setItem(`muc_grades_${courseId}`, JSON.stringify(localData));

        if (navigator.onLine) {
            const gradesRef = doc(db, "course_grades", courseId);
            await mgmtWithTimeout(setDoc(gradesRef, { columns: arrayUnion(...newCols) }, { merge: true }), 3500);
        }
    }
}

// دالة إضافة عمود مفرد مع تحديث الكاش المحلي فوراً
async function addSpecificColumn(courseId, title, maxVal) {
    const colId = `col_${title.toLowerCase().replace(/\s+/g, '_')}`;
    const colObj = { id: colId, title, max: maxVal };

    const localData = (window.getCourseGradesData && window.getCourseGradesData(courseId)) || { columns: [], scores: {}, rules: [] };
    const existing = Array.isArray(localData.columns) ? [...localData.columns] : [];

    if (!existing.some(c => c.id === colId || c.title.toLowerCase() === title.toLowerCase())) {
        existing.push(colObj);
        localData.columns = existing;
        if (window.AppState?.courseGradesCache) window.AppState.courseGradesCache[courseId] = localData;
        localStorage.setItem(`muc_grades_${courseId}`, JSON.stringify(localData));
    }

    if (navigator.onLine) {
        const gradesRef = doc(db, "course_grades", courseId);
        await mgmtWithTimeout(setDoc(gradesRef, { columns: arrayUnion(colObj) }, { merge: true }), 3500);
    }
}
// دالة دمج الأعمدة: حذف الأعمدة الفردية + إبقاء المدمج فقط + جبر الكسور للأعلى (Math.ceil)
async function mergeAssessmentColumns(courseId, prefix, finalTitle, policy, maxWeight) {
    const gradesRef = doc(db, "course_grades", courseId);
    const snap = await getDoc(gradesRef);
    if (!snap.exists()) return;

    const data = snap.data();
    const columns = data.columns || [];
    const scores = data.scores || {};

    const finalColId = `col_${finalTitle.toLowerCase()}_final`;

    // 1. استخراج الأعمدة الفردية المراد دمجها واستبعاد العمود النهائي إذا كان موجوداً
    const matching = columns.filter(c => 
        c.title.toLowerCase().startsWith(prefix.toLowerCase()) && 
        c.title.toUpperCase() !== finalTitle.toUpperCase() && 
        c.id !== finalColId
    );

    if (matching.length === 0) {
        alert(isEnglish() ? `No individual ${prefix} columns found to merge!` : `لا توجد أعمدة ${prefix} فردية مسجلة لدمجها!`);
        return;
    }

    const matchingIds = matching.map(c => c.id);

    // 2. حساب الدرجة لكل طالب وحذف درجات الأعمدة الفردية
    Object.keys(scores).forEach(sid => {
        const studentScores = scores[sid] || {};
        const vals = matching.map(c => parseFloat(studentScores[c.id])).filter(v => !isNaN(v));

        if (vals.length > 0) {
            vals.sort((a, b) => b - a);
            let rawVal = 0;

            if (policy === "best_1") {
                rawVal = vals[0] || 0;
            } else if (policy === "best_2") {
                rawVal = (vals[0] || 0) + (vals[1] || 0);
            } else if (policy === "best_3") {
                rawVal = (vals[0] || 0) + (vals[1] || 0) + (vals[2] || 0);
            } else if (policy === "best_2_scale") {
                const sum2 = (vals[0] || 0) + (vals[1] || 0);
                rawVal = sum2 * 1.25;
            } else if (policy === "avg") {
                const sum = vals.reduce((a, b) => a + b, 0);
                rawVal = sum / vals.length;
            }

            // ⭐ جبر أي كسر للأعلى لصالح الطالب تلقائياً (مثلاً 8.2 تصبح 9)
            let finalVal = Math.ceil(rawVal);

            // تقييد الدرجة بالدرجة العظمى المقررة
            finalVal = Math.min(finalVal, maxWeight);
            studentScores[finalColId] = finalVal;
        }

        // مسح درجات الأعمدة الفردية (Quiz 1, Quiz 2...) من بيانات الطالب
        matchingIds.forEach(id => {
            delete studentScores[id];
        });
    });

    // 3. تحديث مصفوفة الأعمدة: مسح الأعمدة الفردية القديمة بالكامل وإبقاء العمود المدمج فقط
    const updatedColumns = columns.filter(c => 
        !matchingIds.includes(c.id) && 
        c.id !== finalColId
    );
    updatedColumns.push({ id: finalColId, title: finalTitle, max: maxWeight });

    data.columns = updatedColumns;
    data.scores = scores;

    // 4. حفظ البيانات المحدثة في فايربيز والذاكرة والكاش
    await setDoc(gradesRef, data);

    if (window.AppState?.courseGradesCache?.[courseId]) {
        window.AppState.courseGradesCache[courseId] = data;
    }
    localStorage.setItem(`muc_grades_${courseId}`, JSON.stringify(data));

    // تحديث الشاشة فوراً
    if (window.renderGradesSheet) {
        window.renderGradesSheet(false);
    }

    alert(isEnglish() 
        ? `Successfully merged into [${finalTitle}]! Individual columns removed and fractions rounded up.` 
        : `تم دمج التقييمات بنجاح في عمود [${finalTitle}]! تم مسح الأعمدة الفرعية وجبر الكسور للأعلى لصالح الطالب.`);
}

// ========================================================
// 4. التبويب 3: هيئة المعيدين (Teaching Assistants)
// ========================================================
async function renderTAsTab(course) {
    const container = document.getElementById("mgmt-tab-content");
    if (!container || !course) return;

    const docSnap = await getDocs(query(collection(db, "doctors"), where("role", "==", "ta")));
    const allTAs = docSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    const courseTAs = allTAs.filter(ta => (course.taIds || []).includes(ta.id));

const taSectionsMap = {};
    if (course.groupTAs) {
        Object.entries(course.groupTAs).forEach(([sec, taId]) => {
            if (taId) {
                if (!taSectionsMap[taId]) taSectionsMap[taId] = [];
                if (!taSectionsMap[taId].includes(sec)) taSectionsMap[taId].push(sec);
            }
        });
    }
    // قراءة السكاشن المسندة للمعيدين من جدول الحصص taSlots أيضاً
    if (course.taSlots) {
        Object.values(course.taSlots).forEach(s => {
            const taId = s.taId;
            const g = s.groupName || s.group;
            if (taId && g) {
                if (!taSectionsMap[taId]) taSectionsMap[taId] = [];
                if (!taSectionsMap[taId].includes(g)) taSectionsMap[taId].push(g);
            }
        });
    }

    container.innerHTML = `
        <div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem; flex-wrap:wrap; gap:8px;">
                <div>
                    <h4 style="font-size:1.05rem; font-weight:800; color:var(--text-main); margin:0;">
                        ${escapeHtml(t("taHeading"))}
                    </h4>
                    <p style="font-size:0.83rem; color:var(--text-muted); margin:2px 0 0;">
                        ${escapeHtml(t("taSub"))}
                    </p>
                </div>

                <button type="button" id="btn-open-add-ta" class="btn btn-primary btn-sm" style="font-weight:800;">
                    <i class="fa-solid fa-user-plus"></i> ${escapeHtml(t("btnCreateTA"))}
                </button>
            </div>

<div class="table-responsive" style="border:1px solid var(--border-color); border-radius:8px; overflow:hidden; background:var(--bg-card);">
                <table class="mgmt-table" style="width:100%; border-collapse:collapse; text-align:left;">
                    <thead>
                        <tr>
<th style="width:22%;">${escapeHtml(t("thName"))}</th>
                            <th style="width:25%;">${escapeHtml(t("thEmail"))}</th>

                            <th style="width:17%;">${escapeHtml(t("thSections"))}</th>
                            <th style="width:10%; text-align:center;">${escapeHtml(t("thWorkload"))}</th>
                            <th style="width:8%; text-align:center;">${escapeHtml(t("thActions"))}</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${courseTAs.length === 0 ? `
                            <tr><td colspan="5" style="text-align:center; color:var(--text-muted); padding:2rem;">${escapeHtml(t("noTAs"))}</td></tr>
                        ` : courseTAs.map(ta => {
                            const mySections = (taSectionsMap[ta.id] || []).sort();
                            const workloadHours = mySections.length * 3;
                            const isOverloaded = workloadHours > 18;
                            const fixedPwd = ta.password || ta.initialPassword || ta.tempPassword || "Muc#123456";

                            return `
                                <tr>
                                    <td><strong>${escapeHtml(ta.name)}</strong></td>
                                    <td><span style="font-family:monospace; color:var(--text-muted);">${escapeHtml(ta.email)}</span></td>

                                    <td><strong style="color:var(--muc-primary); font-size:12px;">${mySections.length > 0 ? mySections.join(", ") : `<span style="color:#DC2626;">${escapeHtml(t("notAssigned"))}</span>`}</strong></td>
                                    <td style="text-align:center;">
                                        <span class="badge" style="background:${isOverloaded ? '#FEE2E2' : '#E0E7FF'}; color:${isOverloaded ? '#DC2626' : '#1E3A8A'}; font-weight:800;">
                                            ${workloadHours} h/week
                                        </span>
                                    </td>
                                    <td style="text-align:center;">
                                        <button type="button" class="btn-unlink-ta" data-ta-id="${ta.id}" data-ta-name="${escapeHtml(ta.name)}" style="border:none; background:#FEE2E2; color:#DC2626; padding:4px 8px; border-radius:4px; cursor:pointer;">
                                            <i class="fa-solid fa-trash-can"></i>
                                        </button>
                                    </td>
                                </tr>
                            `;
                        }).join("")}
                    </tbody>
                </table>
            </div>
        </div>

<!-- Modal: Register New TA (100% Bilingual & Multi-Group Timetable) -->
        <div id="modal-create-ta" class="modal-backdrop d-none" style="position:fixed; inset:0; background:rgba(0,0,0,0.7); z-index:99999; display:flex; align-items:center; justify-content:center; backdrop-filter:blur(4px);">
            <div class="modal-card" style="background:#fff; border-radius:14px; width:95%; max-width:580px; padding:1.5rem; border:2px solid var(--muc-primary); max-height:92vh; overflow-y:auto; box-shadow:0 20px 40px rgba(0,0,0,0.3);">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem; border-bottom:1.5px solid var(--border-color); padding-bottom:0.6rem;">
                    <h3 style="margin:0; font-size:1.15rem; font-weight:800; color:var(--muc-primary);">
                        <i class="fa-solid fa-user-plus"></i> ${escapeHtml(t("btnCreateTA"))}
                    </h3>
                    <button type="button" id="btn-close-ta-modal" style="border:none; background:none; font-size:1.3rem; cursor:pointer; color:var(--text-sub);">✖</button>
                </div>

                <form id="form-create-ta-account">
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:8px;">
                        <div>
                            <label style="font-size:11.5px; font-weight:700; display:block; margin-bottom:3px;">${escapeHtml(t("thName"))} *</label>
                            <input type="text" id="new-ta-name" class="form-control" placeholder="Eng. Ahmed Ali" required style="font-weight:700;">
                        </div>
                        <div>
                            <label style="font-size:11.5px; font-weight:700; display:block; margin-bottom:3px;">${escapeHtml(t("thEmail"))} *</label>
                            <input type="email" id="new-ta-email" class="form-control" placeholder="ahmed.ali@muc.edu.eg" required style="font-weight:700;">
                        </div>
                    </div>

<div style="margin-bottom:10px;">
                        <label style="font-size:11.5px; font-weight:700; display:block; margin-bottom:3px;">${isEnglish() ? "Password *" : "كلمة المرور *"}</label>
                        <input type="text" id="new-ta-password" class="form-control" value="Muc#${Math.floor(100000 + Math.random() * 900000)}" required style="font-family:monospace; font-weight:800;">
                    </div>

                    <div style="margin-bottom:12px;">
                        <label style="font-size:11.5px; font-weight:700; display:block; margin-bottom:4px;">${escapeHtml(t("thSections"))} *</label>
                        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(110px, 1fr)); gap:6px; max-height:100px; overflow-y:auto; padding:6px; border:1px solid var(--border-color); border-radius:6px; background:var(--bg-table-zebra);">
                            ${getCourseGroupNames(course).map(grp => `
                                <label style="display:flex; align-items:center; gap:5px; font-size:11.5px; font-weight:700; cursor:pointer;">
                                    <input type="checkbox" name="ta_groups" value="${grp}" class="chk-ta-group-select">
                                    <span>${grp}</span>
                                </label>
                            `).join("")}
                        </div>
                    </div>

                    <!-- حاوية ديناميكية تولد جدول مستقل لكل سكشن تم اختياره -->
                    <div id="ta-dynamic-sections-schedule-container" style="display:flex; flex-direction:column; gap:10px; margin-bottom:14px;">
                        <div id="ta-empty-sections-hint" style="background:#FEF3C7; color:#92400E; padding:8px 12px; border-radius:6px; font-size:11.5px; font-weight:700; text-align:center;">
                            <i class="fa-solid fa-circle-info"></i> ${isEnglish() ? "Check sections above to configure individual schedule and room for each." : "حدد السكاشن أعلاه لضبط الموعد والقاعة لكل سكشن على حدة."}
                        </div>
                    </div>

                    <button type="submit" id="btn-submit-create-ta" class="btn btn-primary btn-block" style="font-weight:800; padding:0.75rem; background:var(--muc-primary); font-size:13.5px;">
                        ${escapeHtml(t("btnCreateTA"))}
                    </button>
                </form>
            </div>
        </div>
    `;

    const modal = document.getElementById("modal-create-ta");
    document.getElementById("btn-open-add-ta")?.addEventListener("click", () => modal?.classList.remove("d-none"));
    document.getElementById("btn-close-ta-modal")?.addEventListener("click", () => modal?.classList.add("d-none"));

    // تحديث جداول المواعيد تلقائياً لكل سكشن يتم اختياره في الشيك بوكس
    const scheduleContainer = document.getElementById("ta-dynamic-sections-schedule-container");
    const daysList = isEnglish() 
        ? ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu"] 
        : ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس"];

    modal.querySelectorAll(".chk-ta-group-select").forEach(chk => {
        chk.addEventListener("change", () => {
            const checkedBoxes = Array.from(modal.querySelectorAll(".chk-ta-group-select:checked"));
            if (checkedBoxes.length === 0) {
                scheduleContainer.innerHTML = `
                    <div style="background:#FEF3C7; color:#92400E; padding:8px 12px; border-radius:6px; font-size:11.5px; font-weight:700; text-align:center;">
                        <i class="fa-solid fa-circle-info"></i> ${isEnglish() ? "Check sections above to configure individual schedule and room for each." : "حدد السكاشن أعلاه لضبط الموعد والقاعة لكل سكشن على حدة."}
                    </div>
                `;
                return;
            }

            scheduleContainer.innerHTML = checkedBoxes.map(cb => {
                const grp = cb.value;
                const safeKey = grp.replace(/\s+/g, '_');
                return `
                    <div style="background:var(--bg-table-zebra); border:1.5px solid var(--border-color); border-radius:8px; padding:10px 12px;" data-grp="${grp}">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                            <strong style="color:var(--muc-primary); font-size:12.5px;">
                                <i class="fa-solid fa-chalkboard-user"></i> ${grp} — ${isEnglish() ? "Schedule & Room" : "الموعد والقاعة"}
                            </strong>
                        </div>
                        <div style="display:grid; grid-template-columns:1.2fr 1fr 1fr 1fr; gap:6px;">
                            <div>
                                <label style="font-size:11px; font-weight:700; display:block; margin-bottom:2px;">${isEnglish() ? "Room *" : "القاعة *"}</label>
                                <input type="text" class="form-control grp-room-inp" value="A108" required style="font-weight:800; font-size:11.5px; text-align:center;">
                            </div>
                            <div>
                                <label style="font-size:11px; font-weight:700; display:block; margin-bottom:2px;">${isEnglish() ? "Day *" : "اليوم *"}</label>
                                <select class="form-control grp-day-inp" style="font-weight:700; font-size:11.5px;">
                                    ${daysList.map(d => `<option value="${d}">${d}</option>`).join("")}
                                </select>
                            </div>
                            <div>
                                <label style="font-size:11px; font-weight:700; display:block; margin-bottom:2px;">${isEnglish() ? "Start" : "من"}</label>
                                <input type="time" class="form-control grp-start-inp" value="12:40" style="font-weight:700; font-size:11px;">
                            </div>
                            <div>
                                <label style="font-size:11px; font-weight:700; display:block; margin-bottom:2px;">${isEnglish() ? "End" : "إلى"}</label>
                                <input type="time" class="form-control grp-end-inp" value="15:10" style="font-weight:700; font-size:11px;">
                            </div>
                        </div>
                    </div>
                `;
            }).join("");
        });
    });

    // معالج إرسال وحفظ المعيد الفوري وتحديث الجدول
    document.getElementById("form-create-ta-account")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const isEnMode = isEnglish();
        const btn = document.getElementById("btn-submit-create-ta");
        const name = document.getElementById("new-ta-name").value.trim();
        const email = document.getElementById("new-ta-email").value.trim().toLowerCase();
        const pass = document.getElementById("new-ta-password").value.trim();

        const groupCards = Array.from(scheduleContainer.querySelectorAll("[data-grp]"));
        if (groupCards.length === 0) {
            alert(isEnMode ? "Please select at least one section group." : "يرجى اختيار مجموعة واحدة على الأقل لإسنادها للمعيد.");
            return;
        }

        btn.disabled = true;
        btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> <span>${isEnMode ? "Registering & Scheduling..." : "جاري التسجيل والجدولة..."}</span>`;

        try {
            let taUid = null;
            const existingDoc = allTAs.find(t => (t.email || "").toLowerCase() === email);
            if (existingDoc) {
                taUid = existingDoc.id;
            } else {
                try {
                    const cred = await createUserWithEmailAndPassword(secAuth, email, pass);
                    taUid = cred.user.uid;
                    await signOut(secAuth);
                } catch (authErr) {
                    if (authErr.code === "auth/email-already-in-use") {
                        taUid = `ta_${email.replace(/[^a-zA-Z0-9]/g, "_")}`;
                    } else {
                        throw authErr;
                    }
                }
            }

await setDoc(doc(db, "doctors", taUid), {
                uid: taUid,
                name: name,
                email: email,
                role: "ta",
                department: course.department || "هندسة الحاسب",
                mustChangePassword: false,
                password: pass,
                initialPassword: pass,
                tempPassword: pass,
                createdAt: serverTimestamp()
            }, { merge: true });

            try {
                const portalUrl = window.location.origin;
                const welcomeMsg = `السلام عليكم م. ${name}،\n\nتم تفعيل حسابك في منظومة جامعة مايو بالقاهرة (MUC Attendance):\n🔗 الرابط: ${portalUrl}\n📧 البريد الجامعي: ${email}\n🔑 كلمة المرور: ${pass}`;
                await navigator.clipboard.writeText(welcomeMsg);
            } catch (clipErr) {}

            // 2. تحديث المقرر وتسكين كل سكشن بجدوله الخاص
            const updates = {
                taIds: arrayUnion(taUid),
                [`taNames.${taUid}`]: name
            };

            if (!course.taSlots) course.taSlots = {};
            if (!course.groupTAs) course.groupTAs = {};
            if (!course.taNames) course.taNames = {};
            course.taNames[taUid] = name;
            if (!course.taIds) course.taIds = [];
            if (!course.taIds.includes(taUid)) course.taIds.push(taUid);

            groupCards.forEach(card => {
                const grp = card.dataset.grp;
                const rVal = autoFormatRoom(card.querySelector(".grp-room-inp")?.value || "A108");
                const dVal = card.querySelector(".grp-day-inp")?.value || "Sat";
                const sVal = card.querySelector(".grp-start-inp")?.value || "12:40";
                const eVal = card.querySelector(".grp-end-inp")?.value || "15:10";
                const schedText = `${dVal} ${sVal} - ${eVal}`;

                updates[`groupTAs.${grp}`] = taUid;
                course.groupTAs[grp] = taUid;

                const slotKey = `slot_${grp.replace(/\s+/g, '_')}_sec`;
                const slotData = {
                    slotId: slotKey,
                    taId: taUid,
                    taName: name,
                    groupName: grp,
                    room: rVal,
                    day: dVal,
                    startTime: sVal,
                    endTime: eVal,
                    schedule: schedText,
                    type: "section"
                };

                updates[`taSlots.${slotKey}`] = slotData;
                course.taSlots[slotKey] = slotData;
            });

            await updateDoc(doc(db, "courses", course.id), updates);

            // 3. إغلاق النافذة فوراً دون تعليق
            modal.classList.add("d-none");

            // 4. إشعار نجاح بالتوست الأنيق
            if (window.showToast) {
                showToast(isEnMode ? `✅ Eng. ${name} registered & assigned successfully!` : `✅ تم تسجيل المعيد م. ${name} وتعيين مواعيد السكاشن بنجاح!`, "success");
            }

            // 5. إعادة رسم الجدول فوراً
            await renderTAsTab(course);
        } catch (err) {
            alert((isEnMode ? "Registration Error: " : "خطأ أثناء التسجيل: ") + err.message);
        } finally {
            btn.disabled = false;
            btn.innerHTML = escapeHtml(t("btnCreateTA"));
        }
    });

// معالج حذف وإلغاء تعيين المعيد بنافذة المنظومة الرسمية وحذف جذري
    container.querySelectorAll(".btn-unlink-ta").forEach(btn => {
        btn.addEventListener("click", async () => {
            const taId = btn.dataset.taId;
            const taName = btn.dataset.taName;
            const isEnMode = isEnglish();

            // استخدام نافذة المنظومة الأنيقة والمترجمة بدلاً من نافذة المتصفح
            const confirmed = window.showCustomConfirm 
                ? await window.showCustomConfirm({
                    title: isEnMode ? "Unlink Teaching Assistant" : "إلغاء تعيين المعيد من المقرر",
                    message: isEnMode 
                        ? `Are you sure you want to remove [${taName}] from this course and unassign all their tutorial sections?` 
                        : `هل أنت متأكد من إلغاء تعيين [${taName}] من هذا المقرر وتفريغ السكاشن المسندة إليه؟`,
                    confirmText: isEnMode ? "Unlink TA" : "تأكيد الإلغاء",
                    cancelText: isEnMode ? "Cancel" : "تراجع",
                    isDanger: true,
                    icon: "fa-user-slash",
                    iconBg: "#FEE2E2",
                    iconColor: "#DC2626"
                })
                : confirm(`Unlink ${taName}?`);

            if (!confirmed) return;

            btn.disabled = true;
            btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i>`;

            try {
                // 1. تنظيف السيرفر: حذف taId وتفريغ السكاشن في groupTAs و taSlots
                const updates = {
                    taIds: arrayRemove(taId),
                    [`taNames.${taId}`]: deleteField()
                };

                // تفريغ المجموعات التي كان يدرسها هذا المعيد
                if (course.groupTAs) {
                    Object.entries(course.groupTAs).forEach(([grp, tid]) => {
                        if (tid === taId) {
                            updates[`groupTAs.${grp}`] = "";
                            course.groupTAs[grp] = "";
                        }
                    });
                }

                // تفريغ الفتحات المسجلة له في taSlots
                if (course.taSlots) {
                    Object.entries(course.taSlots).forEach(([sKey, sObj]) => {
                        if (sObj.taId === taId) {
                            updates[`taSlots.${sKey}.taId`] = "";
                            updates[`taSlots.${sKey}.taName`] = "";
                            sObj.taId = "";
                            sObj.taName = "";
                        }
                    });
                }

                await updateDoc(doc(db, "courses", course.id), updates);

                // 2. تحديث الكائن في الذاكرة الحية فوراً ليختفي من الجدول
                if (course.taIds) {
                    course.taIds = course.taIds.filter(id => id !== taId);
                }
                if (course.taNames) {
                    delete course.taNames[taId];
                }

                if (window.AppState && AppState.courses) {
                    const c = AppState.courses.find(x => x.id === course.id);
                    if (c && c.taIds) c.taIds = c.taIds.filter(id => id !== taId);
                }

                if (window.showToast) {
                    showToast(isEnMode ? `Unlinked ${taName} successfully.` : `تم إلغاء تعيين المعيد بنجاح.`, "info");
                }

                // 3. إعادة رسم التبويب فوراً
                await renderTAsTab(course);
            } catch (err) {
                alert((isEnMode ? "Error unlinking TA: " : "فشل إلغاء التعيين: ") + err.message);
                btn.disabled = false;
                btn.innerHTML = `<i class="fa-solid fa-trash-can"></i>`;
            }
        });
    });
// 1. زر نسخ بيانات المعيد ورسالة الواتساب الجاهزة بضغطة واحدة
    container.querySelectorAll(".btn-copy-ta-whatsapp").forEach(btn => {
        btn.addEventListener("click", () => {
            const name = btn.dataset.name;
            const email = btn.dataset.email;
            const pwd = btn.dataset.pwd;
            const portalUrl = window.location.origin;

            const whatsappMsg = `السلام عليكم م. ${name}،\n\nتم تفعيل حسابك في منظومة جامعة مايو بالقاهرة (MUC Attendance):\n\n🔗 رابط المنظومة: ${portalUrl}\n📧 البريد الجامعي: ${email}\n🔑 كلمة المرور المؤقتة: ${pwd}\n\n*ملاحظة:* يرجى تسجيل الدخول وكتابة كلمة المرور المؤقتة، وسيطلب منك النظام فوراً تعيين كلمة مرور سرية خاصة بك.`;

            navigator.clipboard.writeText(whatsappMsg).then(() => {
                btn.innerHTML = `<i class="fa-solid fa-check"></i> تم النسخ!`;
                btn.style.background = "#15803D";
                btn.style.color = "#fff";
                (window.showToast || alert)("تم نسخ رسالة الواتساب بالحساب وكلمة المرور المؤقتة بنجاح!", "success");
                setTimeout(() => {
                    btn.innerHTML = `<i class="fa-brands fa-whatsapp"></i> نسخ`;
                    btn.style.background = "#DCFCE7";
                    btn.style.color = "#15803D";
                }, 2500);
            });
        });
    });

// 2. زر توليد باسوورد مؤقت جديد بنافذة المنظومة الفخمة (بدون نوافذ المتصفح)
    container.querySelectorAll(".btn-reset-ta-new-temp").forEach(btn => {
        btn.addEventListener("click", async () => {
            const uid = btn.dataset.uid;
            const name = btn.dataset.name;
            const email = btn.dataset.email;
            const isEnMode = isEnglish();

            // تنظيف الاسم لمنع تكرار كلمة للمهندس Eng.
            const rawName = String(name || "").trim();
            const cleanName = rawName.replace(/^(eng\.?|م\.?|مهندس[ة]?)\s*/i, "").trim();
            const displayName = isEnMode ? `Eng. ${cleanName}` : `م. ${cleanName}`;

            const newPass = `Muc#${Math.floor(100000 + Math.random() * 900000)}`;

            // 1. نافذة التأكيد الرسمية بأيقونة المفتاح
            const confirmed = window.showCustomConfirm 
                ? await window.showCustomConfirm({
                    title: isEnMode ? "Issue New Temporary Password" : "إصدار كلمة مرور مؤقتة جديدة",
                    message: isEnMode 
                        ? `Issue a new temporary password for [${displayName}]?\n\n🔑 New Temporary Password: [ ${newPass} ]\n\nThe TA will be prompted to set a permanent password upon login.`
                        : `هل تريد إصدار كلمة مرور مؤقتة جديدة لـ [${displayName}]؟\n\n🔑 كلمة المرور الجديدة ستكون: [ ${newPass} ]\n\n(سيُطلب من المعيد تعيين كلمة مروره الخاصة فور تسجيل الدخول بها).`,
                    confirmText: isEnMode ? "Issue Password" : "تأكيد وإصدار",
                    cancelText: isEnMode ? "Cancel" : "إلغاء",
                    isDanger: false,
                    icon: "fa-key",
                    iconBg: "#FEF3C7",
                    iconColor: "#B45309"
                })
                : confirm(`New Temporary Password: ${newPass}`);

            if (!confirmed) return;

            btn.disabled = true;
            try {
                // حفظ الباسوورد المؤقت في فايربيز وإعادة شرط التغيير
                await updateDoc(doc(db, "doctors", uid), {
                    tempPassword: newPass,
                    mustChangePassword: true,
                    updatedAt: serverTimestamp()
                });

                const portalUrl = window.location.origin;
                const whatsappMsg = `السلام عليكم ${displayName}،\n\nتم إصدار كلمة مرور مؤقتة جديدة لحسابك في منظومة جامعة مايو بالقاهرة (MUC Attendance):\n\n🔗 رابط المنظومة: ${portalUrl}\n📧 البريد الجامعي: ${email}\n🔑 كلمة المرور المؤقتة: ${newPass}\n\n*ملاحظة:* يرجى تسجيل الدخول بها، وسيطلب منك النظام تعيين كلمة مرورك الخاصة فوراً.`;

                navigator.clipboard.writeText(whatsappMsg);

                // 2. نافذة النجاح مع زر نسخ رسالة الواتساب الجاهزة
                if (window.showCustomConfirm) {
                    const copyAgain = await window.showCustomConfirm({
                        title: isEnMode ? "Password Issued Successfully" : "تم إصدار كلمة المرور بنجاح",
                        message: isEnMode 
                            ? `Temporary Password: [ ${newPass} ]\n\n✅ A ready-to-send WhatsApp message with the new credentials has been copied to your clipboard!`
                            : `كلمة المرور المؤقتة: [ ${newPass} ]\n\n✅ تم نسخ رسالة الواتساب الجاهزة بالبيانات إلى حافظة جهازك لإرسالها للمعيد فوراً!`,
                        confirmText: isEnMode ? "Copy Message Again" : "نسخ الرسالة مجدداً",
                        cancelText: isEnMode ? "Done" : "تم",
                        isDanger: false,
                        icon: "fa-key",
                        iconBg: "#DCFCE7",
                        iconColor: "#15803D"
                    });

                    if (copyAgain) {
                        navigator.clipboard.writeText(whatsappMsg);
                        (window.showToast || alert)(isEnMode ? "Copied to clipboard!" : "تم النسخ للحافظة!", "success");
                    }
                }

                await renderTAsTab(course);
            } catch(e) {
                alert("Error: " + e.message);
            } finally {
                btn.disabled = false;
            }
        });
    });
}

function getCourseGroupNames(course) {
    const list = new Set();

    // 1. قراءة المجموعات المسجلة في المقرر نفسه
    if (course.groupTAs) {
        Object.keys(course.groupTAs).forEach(g => { if (g && g.trim()) list.add(g.trim()); });
    }
    if (course.taSlots) {
        Object.values(course.taSlots).forEach(s => {
            const g = s.groupName || s.group;
            if (g && g.trim()) list.add(g.trim());
        });
    }

    // 2. قراءة المجموعات المسكن بها الطلاب الفعليون داخل هذا المقرر (مثل Section 01 أو Comp 1)
    const allStudents = (window.AppState?.students || []).filter(s => isStudentInCourseMgmt(s, course));
    allStudents.forEach(s => {
        const sec = getStudentSectionMgmt(s, course);
        const gName = normalizeGroup(typeof sec === "string" ? sec : (sec?.group || sec?.groupName || ""));
        if (gName) list.add(gName);
    });

    // 3. بدون سكاشن ثابتة افتراضية — يعرض فقط السكاشن الفعلية التي يضيفها الدكتور أو المشرف
    if (list.size === 0) {
        return [];
    }

    return Array.from(list).sort((a, b) => 
        a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
    );
}

// ========================================================
// 5. التبويب 4: السكاشن والمعامل ومودال تفاصيل الجروب الكامل
// ========================================================
function renderSectionsTab(course) {
    const container = document.getElementById("mgmt-tab-content");
    if (!container || !course) return;

    function getGroupRealSlots(c, gName) {
        const cleanG = String(gName).trim().toLowerCase();
        let secSlot = null;
        let labSlot = null;

        if (c.taSlots) {
            Object.values(c.taSlots).forEach(s => {
                const sg = String(s.groupName || s.group || "").trim().toLowerCase();
                if (sg === cleanG) {
                    if (s.type === "lab") labSlot = s;
                    else secSlot = s;
                }
            });
        }
        return { secSlot, labSlot };
    }

    const groups = getCourseGroupNames(course);
    const isPractical = course.nature !== "theory";
    const groupTAs = course.groupTAs || {};
    const taNames = course.taNames || {};

    // قراءة جميع طلاب الدفعة المقيدين بالمقرر وفتراته المدمجة
    const allStudents = (window.AppState?.students || []).filter(s => isStudentInCourseMgmt(s, course));

    container.innerHTML = `
        <div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem; flex-wrap:wrap; gap:8px;">
                <div>
                    <h4 style="font-size:1.05rem; font-weight:800; color:var(--text-main); margin:0;">
                        ${escapeHtml(t("sectionsHeading"))}
                    </h4>
                    <p style="font-size:0.83rem; color:var(--text-muted); margin:2px 0 0;">
                        ${escapeHtml(t("sectionsSub"))}
                    </p>
                </div>

                <button type="button" id="btn-add-new-group-card" class="btn btn-primary btn-sm" style="font-weight:800;">
                    <i class="fa-solid fa-plus"></i> ${escapeHtml(t("btnAddGroup"))}
                </button>
            </div>

            <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(280px, 1fr)); gap:1rem;">
${groups.map((grpName, idx) => {
                    // جلب جميع المعيدين المسندين لهذه المجموعة سواء في groupTAs أو taSlots
                    const assignedTAs = [];
                    if (course.taSlots) {
                        Object.values(course.taSlots).forEach(s => {
                            if ((s.groupName === grpName || s.group === grpName) && s.taId && taNames[s.taId]) {
                                if (!assignedTAs.includes(taNames[s.taId])) assignedTAs.push(taNames[s.taId]);
                            }
                        });
                    }
                    if (assignedTAs.length === 0 && groupTAs[grpName] && taNames[groupTAs[grpName]]) {
                        assignedTAs.push(taNames[groupTAs[grpName]]);
                    }
                    const taName = assignedTAs.length > 0 ? assignedTAs.join(" + ") : escapeHtml(t("notAssigned"));

                    // احتساب طلاب المجموعة بالعدد الفعلي الدقيق
                    const groupStudentsCount = allStudents.filter(s => {
                        const sec = getStudentSectionMgmt(s, course);
                        const stdG = normalizeGroup(typeof sec === "string" ? sec : (sec?.group || sec?.groupName || ""));
                        return stdG === grpName;
                    }).length;

                    const { secSlot, labSlot } = getGroupRealSlots(course, grpName);
                    const realSecRoom = (secSlot && secSlot.room) || course.room || "A306";
                    const realSecSchedule = (secSlot && (secSlot.schedule || (secSlot.day ? `${secSlot.day} ${secSlot.time || ''}` : ''))) || course.schedule || "—";

                    const realLabRoom = (labSlot && labSlot.room) || "A407";
                    const realLabSchedule = (labSlot && (labSlot.schedule || (labSlot.day ? `${labSlot.day} ${labSlot.time || ''}` : ''))) || "—";

                    return `
                        <div style="background:var(--bg-card); border:1.5px solid var(--border-color); border-radius:10px; padding:1rem; display:flex; flex-direction:column; justify-content:space-between;">
                            <div>
                                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                                    <span class="tag" style="background:var(--muc-primary); color:#fff; font-weight:800; font-size:11px;">#${idx + 1}</span>${groups.length > 1 ? `
                                        <button type="button" class="btn-del-group" data-grp="${grpName}" style="border:none; background:none; color:#EF4444; cursor:pointer;" title="Delete Group">
                                            <i class="fa-solid fa-trash-can"></i>
                                        </button>
                                    ` : ""}
                                </div>

                                <h3 style="font-size:1.15rem; font-weight:800; margin:0 0 6px; color:var(--muc-primary);">
                                    <i class="fa-solid fa-users-rectangle"></i> ${escapeHtml(grpName)}
                                </h3>

                                <div style="background:var(--bg-table-zebra); padding:6px 8px; border-radius:6px; font-size:11.5px; margin-bottom:6px;">
                                    <strong><i class="fa-solid fa-chalkboard-user"></i> ${escapeHtml(t("theorySection"))}:</strong>
                                    <span>قاعة ${escapeHtml(realSecRoom)} | ${escapeHtml(realSecSchedule)}</span>
                                </div>

                                ${labSlot ? `
                                    <div style="background:#FEF3C7; color:#92400E; padding:6px 8px; border-radius:6px; font-size:11.5px; margin-bottom:6px;">
                                        <strong><i class="fa-solid fa-flask"></i> ${escapeHtml(t("labSection"))}:</strong>
                                        <span>معمل ${escapeHtml(realLabRoom)} | ${escapeHtml(realLabSchedule)}</span>
                                    </div>
                                ` : ""}

                                <div style="font-size:12px; margin-top:6px;">
                                    <span style="color:var(--text-muted);">${escapeHtml(t("assignedTA"))}</span>
                                    <strong style="color:var(--muc-primary);"> ${escapeHtml(taName)}</strong>
                                </div>
<div style="font-size:12px; margin-top:2px;">
                                    <span style="color:var(--text-muted);">${escapeHtml(t("summaryStudents"))}:</span>
                                    <strong> ${groupStudentsCount} / ${groupStudentsCount}</strong>
                                </div>
                            </div>

                            <button type="button" class="btn btn-secondary btn-sm btn-open-group-details" data-grp="${grpName}" style="margin-top:12px; font-weight:800; width:100%;">
                                <i class="fa-solid fa-circle-info"></i> ${escapeHtml(t("btnViewGroup"))}
                            </button>
                            <button type="button" class="btn btn-secondary btn-sm btn-edit-slot" data-grp="${grpName}" style="margin-top:6px; width:100%; font-weight:800; font-size:11.5px;">
                                <i class="fa-solid fa-clock"></i> تعديل الموعد والقاعة
                            </button>
                        </div>
                    `;
                }).join("")}
            </div>
        </div>

        <!-- مودال تفاصيل المجموعة الشامل والطلاب التابعين لها -->
        <div id="modal-group-details" class="modal-backdrop d-none" style="position:fixed; inset:0; background:rgba(0,0,0,0.65); z-index:99999; display:flex; align-items:center; justify-content:center; backdrop-filter:blur(3px);">
            <div class="modal-card" style="background:var(--bg-surface, #fff); border-radius:12px; width:95%; max-width:680px; max-height:90vh; overflow-y:auto; padding:1.5rem; border:2px solid var(--muc-primary);">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem; border-bottom:1px solid var(--border-color); padding-bottom:0.5rem;">
                    <h3 id="modal-group-title" style="margin:0; font-size:1.15rem; font-weight:800; color:var(--muc-primary);">
                        <i class="fa-solid fa-users-viewfinder"></i> ${escapeHtml(t("groupDetailsTitle"))}
                    </h3>
                    <button type="button" id="btn-close-group-details" style="border:none; background:none; font-size:1.2rem; cursor:pointer;">✖</button>
                </div>
                <div id="modal-group-body"></div>
            </div>
        </div>
    `;

document.getElementById("btn-add-new-group-card")?.addEventListener("click", async (e) => {
        const btn = e.currentTarget;
        const nextNum = groups.length + 1;
        const sampleGrp = groups[0] || "Group 1";
        const defaultName = sampleGrp.toLowerCase().startsWith("section")
            ? `Section ${String(nextNum).padStart(2, "0")}`
            : `Group ${nextNum}`;

        btn.disabled = true;
        btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i>`;

        try {
            if (!course.groupTAs) course.groupTAs = {};
            course.groupTAs[defaultName] = "";

            const targetIds = (course.subCourseIds && course.subCourseIds.length > 0) ? course.subCourseIds : [course.id];
            if (window.AppState?.courses) {
                window.AppState.courses.forEach(c => {
                    if (c.id === course.id || targetIds.includes(c.id)) {
                        if (!c.groupTAs) c.groupTAs = {};
                        c.groupTAs[defaultName] = "";
                    }
                });
                localStorage.setItem("muc_offline_courses", JSON.stringify(window.AppState.courses));
            }

            if (navigator.onLine) {
                await mgmtWithTimeout(
                    Promise.all(targetIds.map(cid => setDoc(doc(db, "courses", cid), { groupTAs: { [defaultName]: "" } }, { merge: true }))),
                    3500
                );
            }

            notifyMgmt(isEnglish() ? `✅ Added (${defaultName}) successfully!` : `✅ تمت إضافة (${defaultName}) بنجاح!`, "success");
            renderCourseMgmtView();
        } catch (err) {
            notifyMgmt("Error: " + err.message, "danger");
        }
    });

    container.querySelectorAll(".btn-del-group").forEach(btn => {
        btn.addEventListener("click", async () => {
            const grp = btn.dataset.grp;
            const isEn = isEnglish();
            const confirmed = window.showCustomConfirm
                ? await window.showCustomConfirm({
                    title: isEn ? "Delete Section Group" : "حذف المجموعة",
                    message: isEn ? `Are you sure you want to delete (${grp})?` : `هل أنت متأكد من حذف مجموعة (${grp})؟`,
                    confirmText: isEn ? "Delete" : "حذف",
                    cancelText: isEn ? "Cancel" : "إلغاء",
                    isDanger: true
                })
                : confirm(`Delete (${grp})?`);

            if (!confirmed) return;

            btn.disabled = true;
            btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i>`;
            try {
                const cleanKey = grp.replace(/\s+/g, '_');
                if (course.groupTAs) delete course.groupTAs[grp];
                if (course.taSlots) {
                    delete course.taSlots[`slot_${cleanKey}_sec`];
                    delete course.taSlots[`slot_${cleanKey}_lab`];
                }

                const targetIds = (course.subCourseIds && course.subCourseIds.length > 0) ? course.subCourseIds : [course.id];
                if (navigator.onLine) {
                    await mgmtWithTimeout(
                        Promise.all(targetIds.map(cid => updateDoc(doc(db, "courses", cid), {
                            [`groupTAs.${grp}`]: deleteField(),
                            [`taSlots.slot_${cleanKey}_sec`]: deleteField(),
                            [`taSlots.slot_${cleanKey}_lab`]: deleteField()
                        }))),
                        3500
                    );
                }

                notifyMgmt(isEn ? `Deleted (${grp}) successfully.` : `تم حذف (${grp}) بنجاح.`, "info");
                renderCourseMgmtView();
            } catch (err) {
                notifyMgmt("Error: " + err.message, "danger");
                renderSectionsTab(course);
            }
        });
    });

    container.querySelectorAll(".btn-open-group-details").forEach(btn => {
        btn.addEventListener("click", () => {
            const grpName = btn.dataset.grp;
            openGroupDetailsModal(course, grpName);
        });
    });

    document.getElementById("btn-close-group-details")?.addEventListener("click", () => {
        document.getElementById("modal-group-details")?.classList.add("d-none");
    });

    let editSlotModal = document.getElementById("modal-edit-slot");
    if (!editSlotModal) {
        editSlotModal = document.createElement("div");
        editSlotModal.id = "modal-edit-slot";
        editSlotModal.className = "modal-backdrop d-none";
        editSlotModal.style.cssText = "position:fixed; inset:0; background:rgba(0,0,0,0.65); z-index:99999; display:flex; align-items:center; justify-content:center; backdrop-filter:blur(3px);";
        document.body.appendChild(editSlotModal);
    }

    container.querySelectorAll(".btn-edit-slot").forEach(btn => {
        btn.addEventListener("click", () => {
            const grp = btn.dataset.grp;
            const cleanG = grp.replace(/\s+/g, '_');
            
            let slotKey = `slot_${cleanG}_sec`;
            if (course.taSlots && !course.taSlots[slotKey] && course.taSlots[`slot_${cleanG}`]) {
                slotKey = `slot_${cleanG}`;
            }

            const curSlot = (course.taSlots && (course.taSlots[slotKey] || Object.values(course.taSlots).find(s => s.groupName === grp))) || {};
            const curTimeVal = curSlot.time || "12:40 – 3:10";
            const isEn = isEnglish();

            editSlotModal.innerHTML = `
                <div class="modal-card" style="background:#fff; border-radius:12px; width:95%; max-width:440px; padding:1.5rem; border:2px solid var(--muc-primary); box-shadow:0 15px 35px rgba(0,0,0,0.25);">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem; border-bottom:1.5px solid var(--border-color); padding-bottom:0.5rem;">
                        <h4 style="margin:0; font-size:1.05rem; font-weight:800; color:var(--muc-primary);">
                            <i class="fa-solid fa-clock"></i> ${isEn ? `Edit Schedule (${grp})` : `تعديل موعد وقاعة (${grp})`}
                        </h4>
                        <button type="button" id="btn-close-slot-modal" style="border:none; background:none; font-size:1.3rem; cursor:pointer; color:var(--text-sub);">✖</button>
                    </div>

                    <form id="form-save-slot" style="text-align:start;">
                        <div style="margin-bottom:10px;">
                            <label style="font-size:11.5px; font-weight:700; display:block; margin-bottom:3px;">${isEn ? "Weekly Day:" : "اليوم الأسبوعي:"}</label>
                            <select id="edit-slot-day" class="form-control" style="font-weight:700;">
                                <option value="الأحد" ${curSlot.day === "الأحد" ? "selected" : ""}>Sunday / الأحد</option>
                                <option value="الاثنين" ${curSlot.day === "الاثنين" || curSlot.day === "الإثنين" ? "selected" : ""}>Monday / الاثنين</option>
                                <option value="الثلاثاء" ${curSlot.day === "الثلاثاء" ? "selected" : ""}>Tuesday / الثلاثاء</option>
                                <option value="الأربعاء" ${curSlot.day === "الأربعاء" ? "selected" : ""}>Wednesday / الأربعاء</option>
                                <option value="الخميس" ${curSlot.day === "الخميس" ? "selected" : ""}>Thursday / الخميس</option>
                                <option value="السبت" ${curSlot.day === "السبت" ? "selected" : ""}>Saturday / السبت</option>
                            </select>
                        </div>

                        <div style="margin-bottom:12px;">
                            <label style="font-size:11.5px; font-weight:700; display:block; margin-bottom:3px;">${isEn ? "Session Timing:" : "توقيت الجلسة:"}</label>
                            
                            <select id="edit-slot-preset-select" class="form-control" style="font-weight:800; margin-bottom:8px; background:#FEF3C7; color:#92400E; border:1.5px solid #FDE68A; cursor:pointer;">
                                <option value="">-- ${isEn ? "Select Standard University Slot (Automatic)" : "اختر فترة معتمدة بالجامعة (تلقائي)"} --</option>
                                <option value="12:40 – 3:10">12:40 – 3:10 (فترة السكاشن والمعامل ظهراً)</option>
                                <option value="1:30 – 4:00">1:30 – 4:00 (فترة المعامل والسكاشن)</option>
                                <option value="11:40 – 2:20">11:40 – 2:20 (فترة السكاشن والمعامل)</option>
                                <option value="09:00 – 10:50">09:00 – 10:50 (الفترة الصباحية الأولى)</option>
                                <option value="11:00 – 12:50">11:00 – 12:50 (الفترة الصباحية الثانية)</option>
                                <option value="10:00 – 12:00">10:00 – 12:00 (فترة ساعتين صباحاً)</option>
                                <option value="12:00 – 2:00">12:00 – 2:00 (فترة ساعتين ظهراً)</option>
                                <option value="custom">⚙️ ${isEn ? "Custom Time (Clock)..." : "توقيت مخصص بالساعة..."}</option>
                            </select>

                            <div id="box-custom-time-inputs" style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                                <div>
                                    <small style="font-size:11px; font-weight:700; color:var(--text-sub); display:block; margin-bottom:2px;">${isEn ? "From:" : "من الساعة:"}</small>
                                    <input type="time" id="edit-slot-from" class="form-control" value="12:40" style="font-weight:700;">
                                </div>
                                <div>
                                    <small style="font-size:11px; font-weight:700; color:var(--text-sub); display:block; margin-bottom:2px;">${isEn ? "To:" : "إلى الساعة:"}</small>
                                    <input type="time" id="edit-slot-to" class="form-control" value="15:10" style="font-weight:700;">
                                </div>
                            </div>

                            <input type="hidden" id="edit-slot-time" value="${escapeHtml(curTimeVal)}">
                            <div style="margin-top:6px; font-size:12px; color:#15803D; font-weight:800; background:#F0FDF4; padding:5px 8px; border-radius:6px; border:1px solid #BBF7D0; text-align:center;">
                                <i class="fa-solid fa-clock"></i> ${isEn ? "Applied Time:" : "الموعد المعتمد:"} <span id="preview-slot-time-text" style="font-family:monospace; font-size:13px;">${escapeHtml(curTimeVal)}</span>
                            </div>
                        </div>

                        <div style="margin-bottom:14px;">
                            <label style="font-size:11.5px; font-weight:700; display:block; margin-bottom:3px;">${isEn ? "Hall / Room (Building A):" : "القاعة أو المعمل (مبنى A):"}</label>
                            <input type="text" id="edit-slot-room" class="form-control" value="${escapeHtml(curSlot.room || 'A306')}" required style="font-weight:800;">
                        </div>

                        <button type="submit" class="btn btn-primary btn-block" style="font-weight:800; padding:0.65rem; background:var(--muc-primary);">
                            <i class="fa-solid fa-check"></i> ${isEn ? "Save & Update Schedule" : "حفظ وتحديث الموعد فوراً"}
                        </button>
                    </form>
                </div>
            `;

            editSlotModal.classList.remove("d-none");
            document.getElementById("btn-close-slot-modal").onclick = () => editSlotModal.classList.add("d-none");

            function updateAutoFormattedTime() {
                const f = document.getElementById("edit-slot-from")?.value;
                const t = document.getElementById("edit-slot-to")?.value;
                if (!f || !t) return;

                const to12 = (val) => {
                    let [h, m] = val.split(":").map(Number);
                    h = h % 12 || 12;
                    return `${h}:${String(m).padStart(2, "0")}`;
                };

                const formatted = `${to12(f)} – ${to12(t)}`;
                const timeInput = document.getElementById("edit-slot-time");
                const preview = document.getElementById("preview-slot-time-text");
                if (timeInput) timeInput.value = formatted;
                if (preview) preview.innerText = formatted;
            }

            const presetSel = document.getElementById("edit-slot-preset-select");
            if (presetSel) {
                const matchOpt = Array.from(presetSel.options).find(o => o.value === curTimeVal);
                if (matchOpt) {
                    presetSel.value = curTimeVal;
                } else {
                    presetSel.value = "custom";
                }
            }

            document.getElementById("edit-slot-preset-select")?.addEventListener("change", (e) => {
                const val = e.target.value;
                if (!val) return;

                if (val === "12:40 – 3:10") {
                    document.getElementById("edit-slot-from").value = "12:40";
                    document.getElementById("edit-slot-to").value = "15:10";
                } else if (val === "1:30 – 4:00") {
                    document.getElementById("edit-slot-from").value = "13:30";
                    document.getElementById("edit-slot-to").value = "16:00";
                } else if (val === "11:40 – 2:20") {
                    document.getElementById("edit-slot-from").value = "11:40";
                    document.getElementById("edit-slot-to").value = "14:20";
                } else if (val === "09:00 – 10:50") {
                    document.getElementById("edit-slot-from").value = "09:00";
                    document.getElementById("edit-slot-to").value = "10:50";
                } else if (val === "11:00 – 12:50") {
                    document.getElementById("edit-slot-from").value = "11:00";
                    document.getElementById("edit-slot-to").value = "12:50";
                } else if (val === "10:00 – 12:00") {
                    document.getElementById("edit-slot-from").value = "10:00";
                    document.getElementById("edit-slot-to").value = "12:00";
                } else if (val === "12:00 – 2:00") {
                    document.getElementById("edit-slot-from").value = "12:00";
                    document.getElementById("edit-slot-to").value = "14:00";
                }

                if (val !== "custom") {
                    document.getElementById("edit-slot-time").value = val;
                    document.getElementById("preview-slot-time-text").innerText = val;
                } else {
                    updateAutoFormattedTime();
                }
            });

            document.getElementById("edit-slot-from")?.addEventListener("change", updateAutoFormattedTime);
            document.getElementById("edit-slot-to")?.addEventListener("change", updateAutoFormattedTime);

document.getElementById("form-save-slot").onsubmit = async (e) => {
                e.preventDefault();
                const submitBtn = e.target.querySelector("button[type='submit']");
                const origBtnHtml = submitBtn ? submitBtn.innerHTML : "";
                
                // تفاعل بصري فوري للمستخدم لمنع الشك في تعليق الشاشة
                if (submitBtn) {
                    submitBtn.disabled = true;
                    submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> <span>${isEn ? "Saving..." : "جاري الحفظ والتحديث..."}</span>`;
                }

                const newDay = document.getElementById("edit-slot-day").value;
                const newTime = document.getElementById("edit-slot-time").value.trim();
                const newRoom = autoFormatRoom(document.getElementById("edit-slot-room").value);

                try {
                    const slotUpdate = {
                        slotId: slotKey,
                        taId: (course.groupTAs && course.groupTAs[grp]) || "",
                        groupName: grp,
                        day: newDay,
                        time: newTime,
                        room: newRoom,
                        schedule: `${newDay} ${newTime}`
                    };

                    // 1. تحديث الكائن في الذاكرة الحية فوراً
                    if (!course.taSlots) course.taSlots = {};
                    course.taSlots[slotKey] = slotUpdate;

                    const targetCourseIds = (course.subCourseIds && course.subCourseIds.length > 0)
                        ? course.subCourseIds
                        : [course.id];

                    if (window.AppState?.courses) {
                        window.AppState.courses.forEach(c => {
                            if (c.id === course.id || targetCourseIds.includes(c.id)) {
                                if (!c.taSlots) c.taSlots = {};
                                c.taSlots[slotKey] = slotUpdate;
                            }
                        });
                        localStorage.setItem("muc_offline_courses", JSON.stringify(window.AppState.courses));
                    }

                    // 2. الحفظ في السحابة مع دمج آمن وحماية من التعليق
                    if (navigator.onLine) {
                        await Promise.race([
                            Promise.all(targetCourseIds.map(cid => 
                                setDoc(doc(db, "courses", cid), {
                                    taSlots: { [slotKey]: slotUpdate }
                                }, { merge: true })
                            )),
                            new Promise(resolve => setTimeout(resolve, 3500))
                        ]);
                    }

                    // 3. إخفاء النافذة وإعادة رسم السكاشن
                    editSlotModal.style.display = "none";
                    editSlotModal.classList.add("d-none");

                    notifyMgmt(isEn ? `✅ Schedule updated for (${grp})!` : `✅ تم تحديث موعد وقاعة (${grp}) بنجاح!`, "success");
                    
                    if (typeof window.populateDashboardUI === "function") {
                        window.populateDashboardUI();
                    }
                    renderSectionsTab(course);
                } catch (err) {
                    notifyMgmt("Error: " + err.message, "danger");
                } finally {
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        submitBtn.innerHTML = origBtnHtml;
                    }
                }
            };
        });
    });
}

function openGroupDetailsModal(course, grpName) {
    const modal = document.getElementById("modal-group-details");
    const body = document.getElementById("modal-group-body");
    const title = document.getElementById("modal-group-title");
    if (!modal || !body) return;

    const assignedTaId = (course.groupTAs || {})[grpName];
    const taName = assignedTaId ? ((course.taNames || {})[assignedTaId] || "TA") : t("notAssigned");

    // جلب طلاب المجموعة التابعين لمقرر براكسيس بكافة فتراته المدمجة
    const students = (window.AppState?.students || []).filter(s => {
        if (!isStudentInCourseMgmt(s, course)) return false;
        const sec = getStudentSectionMgmt(s, course);
        const stdG = normalizeGroup(typeof sec === "string" ? sec : (sec?.group || sec?.groupName || ""));
        return stdG === grpName;
    });

    title.innerHTML = `<i class="fa-solid fa-users"></i> ${escapeHtml(grpName)} — ${escapeHtml(course.courseCode)}`;

    let groupSchedule = course.schedule || "—";
    let groupRoom = course.room || "A306";
    if (course.taSlots) {
        const s = Object.values(course.taSlots).find(slot => 
            String(slot.groupName || slot.group || "").trim().toLowerCase() === String(grpName).trim().toLowerCase()
        );
        if (s) {
            groupRoom = s.room || groupRoom;
            groupSchedule = s.schedule || (s.day ? `${s.day}${s.time || ''}` : groupSchedule);
        }
    }

    body.innerHTML = `
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:12px; font-size:12px;">
            <div style="background:var(--bg-table-zebra); padding:8px; border-radius:6px;">
                <strong>Schedule:</strong> ${escapeHtml(groupSchedule)} (Room${escapeHtml(groupRoom)})
            </div>
            <div style="background:var(--bg-table-zebra); padding:8px; border-radius:6px;">
                <strong>${escapeHtml(t("assignedTA"))}</strong> ${escapeHtml(taName)}
            </div>
            <div style="background:var(--bg-table-zebra); padding:8px; border-radius:6px;">
<strong>${escapeHtml(t("capacityLabel"))}</strong> ${students.length} / ${students.length} Students
</div>
            <div style="background:var(--bg-table-zebra); padding:8px; border-radius:6px;">
                <strong>Distribution:</strong> ${students.length > 0 ? "Allocated" : "Empty"}
            </div>
        </div>

        <h5 style="margin:10px 0 6px; font-size:13px; font-weight:800;">Students in this Group (${students.length}):</h5>
        <div class="table-responsive" style="max-height:260px; overflow-y:auto; border:1px solid var(--border-color); border-radius:6px;">
            <table class="mgmt-table" style="width:100%; border-collapse:collapse;">
                <thead>
                    <tr>
                        <th style="width:35px;">#</th>
                        <th style="width:110px;">Academic ID</th>
                        <th>Student Name</th>
                    </tr>
                </thead>
                <tbody>
                    ${students.length === 0 ? `
                        <tr><td colspan="3" style="text-align:center; padding:1.5rem; color:var(--text-muted);">${escapeHtml(t("noStudents"))}</td></tr>
                    ` : students.map((std, i) => `
                        <tr>
                            <td style="text-align:center;">${i + 1}</td>
                            <td style="text-align:center; font-family:monospace; font-weight:800; color:var(--muc-primary);">${escapeHtml(std.studentId)}</td>
                            <td><strong>${escapeHtml(std.name)}</strong>${getDeptBadge(std.department)}</td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;

    modal.classList.remove("d-none");
}

// ========================================================
// 6. التبويب 5: شيت الطلاب والتوزيع التلقائي
// ========================================================
function renderStudentsTab(course) {
    const container = document.getElementById("mgmt-tab-content");
    if (!container || !course) return;

    // جلب جميع طلاب الدفعة المقيدين بالمقرر وفتراته المدمجة (440 طالباً)
    const allStudents = (window.AppState?.students || []).filter(s => isStudentInCourseMgmt(s, course));
    const groups = getCourseGroupNames(course);
    const groupTAs = course.groupTAs || {};
    const taNames = course.taNames || {};

    // احتساب طلاب كل مجموعة بدقة متناهية
    const countPerGroup = {};
    groups.forEach(g => countPerGroup[g] = 0);
    allStudents.forEach(s => {
        const sec = getStudentSectionMgmt(s, course);
        const gName = normalizeGroup(typeof sec === "string" ? sec : (sec?.group || sec?.groupName || ""));
        if (gName && countPerGroup[gName] !== undefined) {
            countPerGroup[gName]++;
        }
    });

    container.innerHTML = `
        <div>
            <!-- شريط بادجات المجموعات التفاعلية بنقرة زر -->
            <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:12px;" id="students-group-badges-bar">
                <button type="button" class="btn-filter-group-badge badge" data-group="ALL" style="background:var(--muc-primary); color:#fff; font-weight:800; padding:6px 14px; font-size:12px; cursor:pointer; border:none; border-radius:20px;">
                    Total: ${allStudents.length}
                </button>
                ${groups.map(g => `
                    <button type="button" class="btn-filter-group-badge badge" data-group="${g}" style="background:#E0E7FF; color:#1E3A8A; font-weight:700; padding:5px 12px; font-size:11.5px; cursor:pointer; border:1px solid #BFDBFE; border-radius:20px;">
${g}: ${countPerGroup[g] || 0} / ${countPerGroup[g] || 0}
</button>
                `).join("")}
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem; flex-wrap:wrap; gap:8px;">
                <div>
                    <h4 style="font-size:1.05rem; font-weight:800; color:var(--text-main); margin:0;">
                        ${escapeHtml(t("studentsHeading"))}
                    </h4>
                    <p style="font-size:0.83rem; color:var(--text-muted); margin:2px 0 0;">
                        ${escapeHtml(t("studentsSub"))}
                    </p>
                </div>

                <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                    <button type="button" id="btn-mgmt-add-student" class="btn btn-sm" style="background:var(--muc-primary,#7A0C16); color:#fff; font-weight:800; border:none; border-radius:6px; padding:0.45rem 0.95rem; cursor:pointer;">
                        <i class="fa-solid fa-user-plus"></i> ${isEnglish() ? "Add Student (+)" : "إضافة طالب للمقرر (+)"}
                    </button>


                    <input type="search" id="mgmt-student-search" class="form-control" placeholder="${escapeHtml(t("searchPh"))}" style="width:200px;">
                </div>
            </div>

            <div class="table-responsive" style="border:1px solid var(--border-color); border-radius:8px; overflow:hidden; background:var(--bg-card);">
                <table class="mgmt-table" id="table-mgmt-students" style="width:100%; border-collapse:collapse;">
                    <thead>
                        <tr>
                            <th style="width:35px; text-align:center;">#</th>
                            <th style="width:110px; text-align:center;">${escapeHtml(t("thId"))}</th>
                            <th>${escapeHtml(t("thStdName"))}</th>
                            <th style="width:180px; text-align:center;">${escapeHtml(t("thGroup"))}</th>
                            <th>${escapeHtml(t("assignedTA"))}</th>
                            <th style="width:90px; text-align:center;">${isEnglish() ? "Remove" : "حذف"}</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${allStudents.length === 0 ? `
                            <tr><td colspan="5" style="text-align:center; color:var(--text-muted); padding:2rem;">${escapeHtml(t("noStudents"))}</td></tr>
                        ` : allStudents.map((std, idx) => {
                            const curSec = getStudentSectionMgmt(std, course);
                            const currentGroup = normalizeGroup(typeof curSec === "string" ? curSec : (curSec?.group || curSec?.groupName || ""));
                            const assignedTaId = groupTAs[currentGroup] || (curSec?.taId);
                            const assignedTaName = assignedTaId ? (taNames[assignedTaId] || "TA") : `<span style="color:#DC2626;">${escapeHtml(t("notAssigned"))}</span>`;

                            return `
                                <tr data-sid="${escapeHtml(std.studentId)}" data-sname="${escapeHtml(std.name)}">
                                    <td style="text-align:center; color:var(--text-sub);">${idx + 1}</td>
                                    <td style="text-align:center; font-family:monospace; font-weight:800; color:var(--muc-primary);">${escapeHtml(std.studentId)}</td>
                                    <td><strong>${escapeHtml(std.name)}</strong>${getDeptBadge(std.department)}</td>
<td style="text-align:center;">
<select class="form-control select-mgmt-group" data-sid="${escapeHtml(std.id || std.studentId)}" data-student-id="${escapeHtml(std.studentId)}" style="font-weight:800; padding:3px 8px; border-radius:6px; border:1.5px solid var(--muc-primary); color:var(--muc-primary); background:#FDF2F2; cursor:pointer;">
                                            <option value="" ${!currentGroup ? "selected" : ""}>-- Not Assigned --</option>
                                            ${groups.map(g => `
                                                <option value="${g}" ${g === currentGroup ? "selected" : ""}>${g}</option>
                                            `).join("")}
                                        </select>
                                    </td>
                                    <td><strong style="color:var(--muc-primary);">${assignedTaName}</strong></td>
                                    <td style="text-align:center;">
                                        <button type="button" class="btn-mgmt-remove-student" data-docid="${escapeHtml(std.id || std.studentId)}" data-sid="${escapeHtml(std.studentId)}" data-sname="${escapeHtml(std.name)}" style="background:rgba(220,38,38,0.12); color:#dc2626; border:1px solid rgba(220,38,38,0.28); padding:4px 9px; border-radius:6px; font-size:11.5px; font-weight:800; cursor:pointer;" title="${isEnglish() ? "Remove student from this course" : "إزالة الطالب من هذا المقرر"}">
                                            <i class="fa-solid fa-trash-can"></i>
                                        </button>
                                    </td>
                                </tr>
                            `;
                        }).join("")}
                    </tbody>
                </table>
            </div>
        </div>
    `;

    // 1. تفعيل فلترة جدول الطلاب فور النقر على بادج أي مجموعة
    container.querySelectorAll(".btn-filter-group-badge").forEach(btn => {
        btn.addEventListener("click", () => {
            const grp = btn.dataset.group;
            container.querySelectorAll(".btn-filter-group-badge").forEach(b => {
                b.style.background = "#E0E7FF";
                b.style.color = "#1E3A8A";
            });
            btn.style.background = "var(--muc-primary)";
            btn.style.color = "#fff";

            const rows = container.querySelectorAll("#table-mgmt-students tbody tr");
            rows.forEach(tr => {
                const rowGrp = tr.querySelector(".select-mgmt-group")?.value || "";
                tr.style.display = (grp === "ALL" || rowGrp === grp) ? "" : "none";
            });
        });
    });

    // 1.5 إضافة طالب للمقرر أو حذف طالب من المقرر مباشرة
    document.getElementById("btn-mgmt-add-student")?.addEventListener("click", () => {
        const gSel = document.getElementById("grades-course-select");
        if (gSel && course.id) { gSel.value = course.id; gSel.dispatchEvent(new Event("change", { bubbles: true })); }
        document.getElementById("btn-add-student-to-course")?.click();
    });

    container.querySelectorAll(".btn-mgmt-remove-student").forEach((rmBtn) => {
        rmBtn.addEventListener("click", async () => {
            const docId = rmBtn.dataset.docid;
            const sid = rmBtn.dataset.sid;
            const sname = rmBtn.dataset.sname;
            const ok = typeof window.showCustomConfirm === "function"
                ? await window.showCustomConfirm({
                    title: isEnglish() ? "Remove Student from Course" : "حذف طالب من المقرر",
                    message: isEnglish()
                        ? `Remove ${sname} (${sid}) from ${course.courseName}?`
                        : `هل تريد إلغاء قيد الطالب "${sname}" (${sid}) من مقرر "${course.courseName}"؟`,
                    confirmText: isEnglish() ? "Remove" : "حذف من المقرر",
                    cancelText: isEnglish() ? "Cancel" : "إلغاء",
                    isDanger: true
                })
                : confirm(isEnglish() ? `Remove ${sname}?` : `حذف ${sname} من المقرر؟`);
            if (!ok) return;
            rmBtn.disabled = true;
            try {
                await updateDoc(doc(db, "students", docId), {
                    enrolledCourses: arrayRemove(course.id),
                    [`sections.${course.id}`]: deleteField()
                });
                const stObj = (window.AppState?.students || []).find(s => String(s.id || s.studentId) === String(docId));
                if (stObj && Array.isArray(stObj.enrolledCourses)) {
                    stObj.enrolledCourses = stObj.enrolledCourses.filter(c => String(c) !== String(course.id));
                    if (stObj.sections) delete stObj.sections[course.id];
                }
                showToast(isEnglish() ? `Removed ${sname} from course.` : `تم حذف الطالب ${sname} من المقرر بنجاح.`, "success");
                renderStudentsTab(course);
            } catch (e) {
                rmBtn.disabled = false;
                showToast((isEnglish() ? "Failed: " : "تعذر الحذف: ") + e.message, "danger");
            }
        });
    });

    // 2. البحث اللحظي بالاسم أو الرقم الجامعي
    document.getElementById("mgmt-student-search")?.addEventListener("input", (e) => {
        const val = e.target.value.toLowerCase().trim();
        document.querySelectorAll("#table-mgmt-students tbody tr").forEach(tr => {
            const sid = tr.dataset.sid || "";
            const sname = (tr.dataset.sname || "").toLowerCase();
            tr.style.display = (!val || sid.includes(val) || sname.includes(val)) ? "" : "none";
        });
    });

    // 3. التوزيع التلقائي الذكي للطلاب بالتساوي (مع نافذة تأكيد وتفاعل فوري)
    document.getElementById("btn-smart-distribute")?.addEventListener("click", async (e) => {
        const btn = e.currentTarget;
        const isEn = isEnglish();
        const confirmed = window.showCustomConfirm
            ? await window.showCustomConfirm({
                title: isEn ? "Auto-Distribute Students" : "توزيع الطلاب تلقائياً على المجموعات",
                message: isEn
                    ? `Distribute (${allStudents.length}) students evenly across (${groups.length}) groups?`
                    : `هل تريد توزيع (${allStudents.length}) طالب بالتساوي على (${groups.length}) مجموعات؟`,
                confirmText: isEn ? "Distribute Now" : "توزيع الآن",
                cancelText: isEn ? "Cancel" : "إلغاء",
                isDanger: false
            })
            : confirm(`Distribute ${allStudents.length} students across ${groups.length} groups?`);

        if (!confirmed) return;

        const origHtml = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> ${isEn ? "Distributing..." : "جاري التوزيع..."}`;

        try {
            const cIds = course.subCourseIds ? [...course.subCourseIds, course.id] : [course.id];
            const cloudPromises = [];

            for (let i = 0; i < allStudents.length; i++) {
                const std = allStudents[i];
                const docKey = String(std.id || std.studentId).trim();
                const targetGroup = groups[i % groups.length];
                const taId = groupTAs[targetGroup] || "";
                const secObj = { group: targetGroup, groupName: targetGroup, taId: taId };

                if (!std.sections) std.sections = {};
                const sectionsUpdate = {};
                cIds.forEach(cid => {
                    std.sections[cid] = { ...secObj };
                    sectionsUpdate[cid] = secObj;
                });

                if (navigator.onLine && docKey) {
                    cloudPromises.push(setDoc(doc(db, "students", docKey), { sections: sectionsUpdate }, { merge: true }));
                }
            }

            if (window.AppState?.students) {
                localStorage.setItem("muc_offline_students", JSON.stringify(window.AppState.students));
            }

            if (cloudPromises.length > 0) {
                await mgmtWithTimeout(Promise.all(cloudPromises), 5000);
            }

            notifyMgmt(isEn ? `✅ Distributed ${allStudents.length} students across ${groups.length} groups!` : `✅ تم توزيع ${allStudents.length} طالب على ${groups.length} مجموعات بنجاح!`, "success");
            renderStudentsTab(course);
        } catch (err) {
            notifyMgmt("Error: " + err.message, "danger");
            btn.disabled = false;
            btn.innerHTML = origHtml;
        }
    });

    // 4. نقل وتسكين الطالب في مجموعة أخرى بتفاعل لحظي
    container.querySelectorAll(".select-mgmt-group").forEach(sel => {
        sel.addEventListener("change", async () => {
            const docKey = String(sel.dataset.sid || sel.dataset.studentId || "").trim();
            const stdId = String(sel.dataset.studentId || docKey).trim();
            const newGroup = sel.value;
            const assignedTaId = groupTAs[newGroup] || "";

            sel.disabled = true;
            try {
                const cIds = course.subCourseIds ? [...course.subCourseIds, course.id] : [course.id];
                const secObj = { group: newGroup, groupName: newGroup, taId: assignedTaId };
                const sectionsUpdate = {};
                cIds.forEach(id => { sectionsUpdate[id] = secObj; });

                const localStd = (window.AppState?.students || []).find(s => String(s.id) === docKey || String(s.studentId) === stdId);
                if (localStd) {
                    if (!localStd.sections) localStd.sections = {};
                    cIds.forEach(id => { localStd.sections[id] = { ...secObj }; });
                    localStorage.setItem("muc_offline_students", JSON.stringify(window.AppState.students));
                }

                if (navigator.onLine && docKey && docKey !== "undefined") {
                    await mgmtWithTimeout(
                        setDoc(doc(db, "students", docKey), { sections: sectionsUpdate }, { merge: true }),
                        3500
                    );
                }

                notifyMgmt(isEnglish() ? `✅ Student moved to (${newGroup || 'Unassigned'})` : `✅ تم نقل الطالب إلى (${newGroup || 'بدون مجموعة'})`, "success");
                renderStudentsTab(course);
            } catch (err) {
                notifyMgmt("Error: " + err.message, "danger");
                sel.disabled = false;
            }
        });
    });
}
window.renderCourseMgmtView = renderCourseMgmtView;
// ========================================================
// محرك الحالة التأديبية (Event-Based Warning State Machine)
// ========================================================
export function evaluateStudentWarningState(student, course, courseSessions, courseRecords, courseWarnings) {
    const settings = course.warningSettings || {
        initialThreshold: 4,
        postFirstThreshold: 2,
        postSecondThreshold: 2
    };

    // 1. احتساب الجلسات المنعقدة فعلياً فقط (استبعاد الملغاة أو التي لم تنعقد)
    const validHeldSessions = (courseSessions || []).filter(s => 
        s.courseId === course.id && s.status !== "cancelled" && s.status !== "not_held" && !s.isCancelled
    );

    const secInfo = (student.sections || {})[course.id];
    const stdGrp = normalizeGroup(typeof secInfo === "string" ? secInfo : (secInfo ? (secInfo.group || secInfo.groupName) : ""));
    const stdGrpNum = (stdGrp.match(/\d+/) || [""])[0];

    const studentApplicableSessions = validHeldSessions.filter(sess => {
        const isSectionOrLab = sess.hostRole === "ta" || sess.sessionType === "section" || sess.sessionType === "lab";
        if (isSectionOrLab && sess.group) {
            const sessNum = (sess.group.match(/\d+/) || [""])[0];
            if (stdGrpNum && sessNum && stdGrpNum !== sessNum) return false;
        }
        return true;
    });

    const recMap = new Map();
    (courseRecords || []).filter(r => r.courseId === course.id && String(r.studentId) === String(student.studentId)).forEach(r => {
        recMap.set(r.sessionId, r);
    });

    const absentSessions = [];
    studentApplicableSessions.forEach(sess => {
        const rec = recMap.get(sess.id);
        const sDate = (sess.startTime && sess.startTime.seconds) ? (sess.startTime.seconds * 1000) : new Date(sess.startedAtDate || 0).getTime();
// لا يُحسب غياباً إلا ما لم يكن حاضراً ولا متأخراً ولا معذوراً رسمياً
        if (rec) {
            if (rec.status === "Absent") {
                absentSessions.push({ session: sess, dateMs: sDate });
            }
            // إذا كان Excused أو Present أو Late لا يُضاف إطلاقاً لغيابات الطالب
        } else if (sess.status === "closed") {
            absentSessions.push({ session: sess, dateMs: sDate });
        }
    });

    absentSessions.sort((a, b) => a.dateMs - b.dateMs);
    const totalAbsences = absentSessions.length;

    // 2. فحص الإنذارات التي سُلمت واعتُمدت فعلياً للطالب وتواريخها
    const issuedWarnings = (courseWarnings || [])
        .filter(w => String(w.studentId) === String(student.studentId))
        .sort((a, b) => {
            const tA = (a.issuedAt && a.issuedAt.seconds) ? a.issuedAt.seconds * 1000 : new Date(a.date || 0).getTime();
            const tB = (b.issuedAt && b.issuedAt.seconds) ? b.issuedAt.seconds * 1000 : new Date(b.date || 0).getTime();
            return tA - tB;
        });

    const warn1 = issuedWarnings.find(w => w.warningType === "FIRST_WARNING");
    const warn2 = issuedWarnings.find(w => w.warningType === "SECOND_WARNING");
    const warnFinal = issuedWarnings.find(w => w.warningType === "FINAL_WARNING");

    // المرحلة 1: لم يُسلم الإنذار الأول بعد (الحد الافتراضي 4)
    if (!warn1) {
        if (totalAbsences >= settings.initialThreshold) {
            return {
                state: "FIRST_WARNING_REQUIRED",
                badgeText: "1st Warning Required",
                badgeClass: "badge-danger",
                totalAbsences,
                postWarningAbsences: 0,
                baselineAbsences: totalAbsences,
                issuedWarnings
            };
        }
        return {
            state: "NORMAL",
            badgeText: "Regular Standing",
            badgeClass: "badge-success",
            totalAbsences,
            postWarningAbsences: 0,
            baselineAbsences: 0,
            issuedWarnings
        };
    }

    // المرحلة 2: تم تسليم الإنذار الأول -> العداد يبدأ حصراً من الجلسات التي تلت تاريخ تسليمه (+2)
    const warn1DateMs = (warn1.issuedAt && warn1.issuedAt.seconds) ? warn1.issuedAt.seconds * 1000 : new Date(warn1.date || 0).getTime();
    const absencesAfterWarn1 = absentSessions.filter(a => a.dateMs > warn1DateMs).length;

    if (!warn2) {
        if (absencesAfterWarn1 >= settings.postFirstThreshold) {
            return {
                state: "SECOND_WARNING_REQUIRED",
                badgeText: "2nd Warning Required",
                badgeClass: "badge-danger",
                totalAbsences,
                postWarningAbsences: absencesAfterWarn1,
                baselineAbsences: warn1.absenceBaseline,
                issuedWarnings
            };
        }
        return {
            state: "FIRST_WARNING_ISSUED",
            badgeText: "1st Warning Served",
            badgeClass: "badge-warning",
            totalAbsences,
            postWarningAbsences: absencesAfterWarn1,
            baselineAbsences: warn1.absenceBaseline,
            issuedWarnings
        };
    }

    // المرحلة 3: تم تسليم الإنذار الثاني -> الحرمان/السحب لا يتم إلا بعد (+2) غياب بعد تاريخ تسليم الثاني
    const warn2DateMs = (warn2.issuedAt && warn2.issuedAt.seconds) ? warn2.issuedAt.seconds * 1000 : new Date(warn2.date || 0).getTime();
    const absencesAfterWarn2 = absentSessions.filter(a => a.dateMs > warn2DateMs).length;

    if (!warnFinal) {
        if (absencesAfterWarn2 >= settings.postSecondThreshold) {
            return {
                state: "FINAL_WARNING_REQUIRED",
                badgeText: "Debarment Required",
                badgeClass: "badge-danger",
                totalAbsences,
                postWarningAbsences: absencesAfterWarn2,
                baselineAbsences: warn2.absenceBaseline,
                issuedWarnings
            };
        }
        return {
            state: "SECOND_WARNING_ISSUED",
            badgeText: "2nd Warning Served",
            badgeClass: "badge-warning",
            totalAbsences,
            postWarningAbsences: absencesAfterWarn2,
            baselineAbsences: warn2.absenceBaseline,
            issuedWarnings
        };
    }

    return {
        state: "FINAL_WARNING_ISSUED",
        badgeText: "Debarred / Dismissed",
        badgeClass: "badge-danger",
        totalAbsences,
        postWarningAbsences: absencesAfterWarn2,
        baselineAbsences: warn2.absenceBaseline,
        issuedWarnings
    };
}



// ==========================================
// التبويب 6: شاشة الإنذارات التأديبية والوثائق
// ==========================================
async function renderWarningsTab(course) {
    const container = document.getElementById("mgmt-tab-content");
    if (!container || !course) return;

    container.innerHTML = `<div style="text-align:center; padding:3rem;"><i class="fa-solid fa-spinner fa-spin" style="font-size:2rem; color:var(--muc-primary);"></i><p style="margin-top:10px; font-weight:700;">Loading Disciplinary Rosters...</p></div>`;

    const isEn = isEnglish();
    const currentDoc = window.AppState?.currentDoctor || {};
    const isTA = currentDoc.role === "ta";
    const resolvedTaMap = new Map();
    (course.taIds || []).forEach(id => { if (id) resolvedTaMap.set(id, (course.taNames || {})[id] || "Teaching Assistant"); });
    (course.tas || []).forEach(t => { const id = t.uid || t.id; if (id) resolvedTaMap.set(id, t.name || t.email || resolvedTaMap.get(id) || "Teaching Assistant"); });
    Object.values(course.groupTAs || {}).forEach(id => { if (id && !resolvedTaMap.has(id)) resolvedTaMap.set(id, (course.taNames || {})[id] || id); });
    Object.values(course.taSlots || {}).forEach(s => { if (s && s.taId && !resolvedTaMap.has(s.taId)) resolvedTaMap.set(s.taId, s.taName || (course.taNames || {})[s.taId] || "Teaching Assistant"); });
    const resolvedTaIds = Array.from(resolvedTaMap.keys());
    let taCanIssueWarn = !isTA;
    if (isTA) {
        try {
            const pList = await getCourseTAPermissions(course.id);
            taCanIssueWarn = pList.some(p =>
                (p.taUid === currentDoc.uid || (p.taEmail || "").toLowerCase() === (currentDoc.email || "").toLowerCase()) &&
                p.status !== "REVOKED" && p.status !== "EXPIRED" &&
                (p.module === "warnings" || p.module === "all") && (p.action === "issue" || p.action === "edit")
            );
        } catch {}
    }

    // 1. استدعاء مصفوفة حضور وجلسات المقرر الفعلية
    const { sessions: matrixSessions, rows: matrixRows } = (typeof window.buildCourseMatrix === "function")
        ? window.buildCourseMatrix(course)
        : { sessions: [], rows: [] };

    // جلب سجل الإنذارات السابقة لكافة الفترات المدمجة
    const courseIdsToQuery = course.subCourseIds ? [...course.subCourseIds, course.id] : [course.id];
    let courseWarnings = [];
    try {
        const warningsArrays = await Promise.all(courseIdsToQuery.map(cid => getCourseWarningsHistory(cid)));
        courseWarnings = warningsArrays.flat();
    } catch (e) {
        courseWarnings = [];
    }

    // 2. قراءة جميع طلاب الدفعة المقيدين (440 طالباً)
    let allStudents = (window.AppState?.students || []).filter(s => isStudentInCourseMgmt(s, course));

    if (isTA) {
        const mySlots = getStaffSlotsForCourse(course, currentDoc.uid);
        const myAllowedGroups = new Set(mySlots.map(s => String(s.groupName).trim().toLowerCase()));
        allStudents = allStudents.filter(s => {
            const sec = getStudentSectionMgmt(s, course);
            if (!sec) return false;
            const stdGrp = normalizeGroup(typeof sec === "string" ? sec : (sec?.group || sec?.groupName || "")).toLowerCase();
            return myAllowedGroups.has(stdGrp);
        });
    }

    // 3. احتساب الموقف الأكاديمي الحقيقي لكل طالب بدقة
    const evaluatedRoster = allStudents.map(std => {
        const sheetRow = matrixRows.find(r => String(r.student.studentId) === String(std.studentId));
        const actualAbsences = sheetRow ? sheetRow.absent : 0;

        const issuedWarnings = (courseWarnings || [])
            .filter(w => String(w.studentId) === String(std.studentId))
            .sort((a, b) => {
                const tA = (a.issuedAt && a.issuedAt.seconds) ? a.issuedAt.seconds * 1000 : new Date(a.date || 0).getTime();
                const tB = (b.issuedAt && b.issuedAt.seconds) ? b.issuedAt.seconds * 1000 : new Date(b.date || 0).getTime();
                return tA - tB;
            });

        const warn1 = issuedWarnings.find(w => w.warningType === "FIRST_WARNING");
        const warn2 = issuedWarnings.find(w => w.warningType === "SECOND_WARNING");
        const warnFinal = issuedWarnings.find(w => w.warningType === "FINAL_WARNING");

        let state = "NORMAL";
        let badgeText = isEn ? "Regular Standing" : "منتظم";
        let badgeClass = "badge-success";
        let postWarningAbsences = 0;

const docSettings = (currentDoc && currentDoc.settings) || {};
        const w1Limit = Number(docSettings.warn1At || 4);
        const w2Step = Number(docSettings.warn2Step || 2);
        const banStep = Number(docSettings.banStep || 2);

        if (!warn1) {
            if (actualAbsences >= w1Limit) {
                state = "FIRST_WARNING_REQUIRED";
                badgeText = isEn ? "1st Warning Required" : "مطلوب إنذار أول";
                badgeClass = "badge-danger";
            }
        } else if (!warn2) {
            postWarningAbsences = Math.max(0, actualAbsences - Number(warn1.absenceBaseline || w1Limit));
            if (postWarningAbsences >= w2Step) {
                state = "SECOND_WARNING_REQUIRED";
                badgeText = isEn ? "2nd Warning Required" : "مطلوب إنذار ثانٍ";
                badgeClass = "badge-danger";
            } else {
                state = "FIRST_WARNING_ISSUED";
                badgeText = isEn ? "1st Warning Served" : "تم تسليم إنذار 1";
                badgeClass = "badge-warning";
            }
        } else if (!warnFinal) {
            postWarningAbsences = Math.max(0, actualAbsences - Number(warn2.absenceBaseline || (w1Limit + w2Step)));
            if (postWarningAbsences >= banStep) {
                state = "FINAL_WARNING_REQUIRED";
                badgeText = isEn ? "Debarment Required" : "مطلوب حرمان نهائي";
                badgeClass = "badge-danger";
            } else {
                state = "SECOND_WARNING_ISSUED";
                badgeText = isEn ? "2nd Warning Served" : "تم تسليم إنذار 2";
                badgeClass = "badge-warning";
            }
        } else {
            state = "FINAL_WARNING_ISSUED";
            badgeText = isEn ? "Debarred / Dismissed" : "محروم / مسحوب";
            badgeClass = "badge-danger";
        }

        return {
            student: std,
            state,
            badgeText,
            badgeClass,
            totalAbsences: actualAbsences,
            postWarningAbsences,
            issuedWarnings
        };
    });

    const warn1ReqCount = evaluatedRoster.filter(r => r.state === "FIRST_WARNING_REQUIRED").length;
    const warn2ReqCount = evaluatedRoster.filter(r => r.state === "SECOND_WARNING_REQUIRED").length;
    const finalReqCount = evaluatedRoster.filter(r => r.state === "FINAL_WARNING_REQUIRED").length;

    container.innerHTML = `
        <div style="display:flex; flex-direction:column; gap:1.25rem;">
            
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
                <div>
                    <h4 style="margin:0; font-size:1.15rem; font-weight:800; color:var(--text-main);">
                        <i class="fa-solid fa-shield-halved" style="color:var(--muc-primary);"></i> ${escapeHtml(t("warningsHeading"))}
                    </h4>
                    <p style="font-size:0.83rem; color:var(--text-muted); margin:3px 0 0;">
                        ${escapeHtml(t("warningsSub"))}
                    </p>
                </div>
            </div>

<!-- مركز إدارة الصلاحيات والتفويض الأكاديمي -->
            ${!isTA ? `
            <div style="background:var(--bg-card, #fff); border:1px solid var(--border-color, #CBD5E1); border-top:4px solid var(--muc-primary, #7A0C16); border-radius:10px; padding:18px 20px; box-shadow:0 4px 12px rgba(15,23,42,0.04);">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; border-bottom:1px solid var(--border-color, #E2E8F0); padding-bottom:14px; margin-bottom:14px;">
                    <div style="display:flex; align-items:center; gap:12px;">
                        <div style="width:40px; height:40px; border-radius:8px; background:rgba(122,12,22,0.08); color:var(--muc-primary, #7A0C16); display:flex; align-items:center; justify-content:center; font-size:18px;">
                            <i class="fa-solid fa-user-shield"></i>
                        </div>
                        <div>
                            <h4 style="margin:0; font-size:1.08rem; font-weight:800; color:var(--text-main, #0F172A); letter-spacing:0.2px;">
                                ${isEn ? "Academic Delegation & Access Control" : "إدارة الصلاحيات والتفويض الأكاديمي"}
                            </h4>
                            <p style="margin:2px 0 0; font-size:12px; color:var(--text-muted, #64748B);">
                                ${isEn ? "Issue time-bound, group-restricted, or assessment-specific authorizations to Teaching Assistants." : "منح تفويضات زمنية محددة لمجموعات دراسية أو أعمدة تقييم معينة لأعضاء الهيئة المعاونة."}
                            </p>
                        </div>
                    </div>

                    <button type="button" id="btn-open-grant-perm-modal" class="btn btn-sm" style="background:var(--muc-primary, #7A0C16); color:#fff; font-weight:700; padding:8px 18px; border-radius:6px; border:1px solid var(--muc-accent, #C59B27); cursor:pointer; display:inline-flex; align-items:center; gap:8px; font-size:12.5px;">
                        <i class="fa-solid fa-sliders" style="color:var(--muc-accent, #C59B27);"></i>
                        <span>${isEn ? "Open Delegation Workspace" : "فتح شاشة التفويض الكاملة"}</span>
                    </button>
                </div>

                <div class="table-responsive" style="max-height:260px; overflow-y:auto; border:1px solid var(--border-color, #CBD5E1); border-radius:8px;">
                    <table class="mgmt-table" id="table-delegated-permissions" style="width:100%; border-collapse:collapse; font-size:12.5px;">
                        <thead>
                            <tr>
                                <th style="width:18%; text-align:start;">${isEn ? "Teaching Assistant" : "عضو الهيئة المعاونة"}</th>
                                <th style="width:14%; text-align:center;">${isEn ? "System Module" : "وحدة النظام"}</th>
                                <th style="width:20%; text-align:start;">${isEn ? "Authorized Scope" : "النطاق المسموح"}</th>
                                <th style="width:18%; text-align:start;">${isEn ? "Privilege & Target" : "الصلاحية والأعمدة"}</th>
                                <th style="width:14%; text-align:center;">${isEn ? "Validity Period" : "فترة السريان"}</th>
                                <th style="width:8%; text-align:center;">${isEn ? "Status" : "الحالة"}</th>
                                <th style="width:8%; text-align:center;">${isEn ? "Actions" : "الإجراءات"}</th>
                            </tr>
                        </thead>
                        <tbody id="tbody-delegated-perms">
                            <tr><td colspan="7" style="text-align:center; padding:1.5rem; color:var(--text-muted, #64748B);">${isEn ? "Loading authorization records..." : "جاري تحميل سجل التفويضات الأكاديمية..."}</td></tr>
                        </tbody>
                    </table>
                </div>
            </div>
            ` : `
            <div style="background:var(--bg-card, #fff); border:1px solid var(--border-color, #CBD5E1); border-top:4px solid #15803D; border-radius:10px; padding:16px 18px; box-shadow:0 4px 12px rgba(15,23,42,0.04);">
                <div style="display:flex; align-items:center; gap:10px; margin-bottom:10px;">
                    <div style="width:34px; height:34px; border-radius:6px; background:#DCFCE7; color:#15803D; display:flex; align-items:center; justify-content:center; font-size:16px;">
                        <i class="fa-solid fa-file-shield"></i>
                    </div>
                    <div>
                        <strong style="color:var(--text-main, #0F172A); font-size:13.5px; display:block;">
                            ${isEn ? "Active Academic Authorizations Granted by Course Instructor" : "التفويضات الأكاديمية النشطة الممنوحة من أستاذ المقرر"}
                        </strong>
                        <span style="font-size:11.5px; color:var(--text-muted, #64748B);">
                            ${isEn ? "Permissions listed below are automatically enforced across the Gradebook and Attendance modules." : "تُطبق هذه الصلاحيات تلقائياً في شيت رصد الدرجات وكشوف الحضور والإنذارات."}
                        </span>
                    </div>
                </div>
                <div id="ta-delegated-summary-text" style="font-size:12.5px; color:var(--text-main, #0F172A);">
                    ${isEn ? "Checking active authorizations..." : "جاري التحقق من التفويضات النشطة..."}
                </div>
            </div>
            `}

            <!-- كروت الفلترة السريعة للإجراءات المطلوبة -->
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:10px;">
                <div class="filter-card-warn" data-filter="WARN1_REQ" style="background:#FEF2F2; border:1.5px solid #FECACA; border-radius:10px; padding:12px; cursor:pointer;">
                    <span style="font-size:11px; font-weight:700; color:#991B1B; display:block;">${escapeHtml(t("statWarn1Req"))}</span>
                    <strong style="font-size:1.5rem; color:#DC2626;">${warn1ReqCount}</strong>
                </div>
                <div class="filter-card-warn" data-filter="WARN2_REQ" style="background:#FFF7ED; border:1.5px solid #FFEDD5; border-radius:10px; padding:12px; cursor:pointer;">
                    <span style="font-size:11px; font-weight:700; color:#9A3412; display:block;">${escapeHtml(t("statWarn2Req"))}</span>
                    <strong style="font-size:1.5rem; color:#EA580C;">${warn2ReqCount}</strong>
                </div>
                <div class="filter-card-warn" data-filter="FINAL_REQ" style="background:#450A0A; border:1.5px solid #7F1D1D; border-radius:10px; padding:12px; color:#fff; cursor:pointer;">
                    <span style="font-size:11px; font-weight:700; color:#FCA5A5; display:block;">${escapeHtml(t("statFinalReq"))}</span>
                    <strong style="font-size:1.5rem; color:#F87171;">${finalReqCount}</strong>
                </div>
                <div class="filter-card-warn" data-filter="ALL" style="background:#F8FAFC; border:1.5px solid var(--border-color); border-radius:10px; padding:12px; cursor:pointer;">
                    <span style="font-size:11px; font-weight:700; color:var(--text-muted); display:block;">${isEn ? "All Cohort Students" : "كافة الطلاب"}</span>
                    <strong style="font-size:1.5rem; color:var(--text-main);">${allStudents.length}</strong>
                </div>
            </div>

            <!-- جدول الطلاب والإنذارات المعتمدة -->
            <div class="table-responsive" style="border:1px solid var(--border-color); border-radius:8px; overflow:hidden; background:var(--bg-card);">
                <table class="mgmt-table" id="table-warnings-roster" style="width:100%; border-collapse:collapse; text-align:start;">
                    <thead>
                        <tr>
                            <th style="width:35px; text-align:center;">#</th>
                            <th style="width:110px; text-align:center;">${escapeHtml(t("thId"))}</th>
                            <th>${escapeHtml(t("thStdName"))}</th>
                            <th style="width:75px; text-align:center;">${escapeHtml(t("summaryGroups"))}</th>
                            <th style="width:90px; text-align:center;">${isEn ? "Total Absences" : "إجمالي الغياب"}</th>
                            <th style="width:160px; text-align:center;">${escapeHtml(t("thWarnStage"))}</th>
                            <th style="width:130px; text-align:center;">${escapeHtml(t("thPostAbs"))}</th>
                            <th style="width:180px; text-align:center;">${isEn ? "Disciplinary Action" : "الإجراء التأديبي"}</th>
                            <th style="width:120px; text-align:center;">${escapeHtml(t("btnViewDocs"))}</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${evaluatedRoster.length === 0 ? `
                            <tr><td colspan="9" style="text-align:center; padding:2rem; color:var(--text-muted);">${isEn ? "No students match this view." : "لا يوجد طلاب."}</td></tr>
                        ` : evaluatedRoster.map((item, idx) => {
                            const sec = getStudentSectionMgmt(item.student, course);
                            const grp = normalizeGroup(typeof sec === "string" ? sec : (sec?.group || sec?.groupName || "Group 1"));

                            let actionBtnHtml = `<span style="color:#16A34A; font-weight:700; font-size:11.5px;"><i class="fa-solid fa-check"></i> ${isEn ? "Regular" : "منضبط"}</span>`;

                            if (!taCanIssueWarn && item.state !== "NORMAL") { actionBtnHtml = `<span style="color:#94A3B8; font-size:11px; font-weight:700;"><i class="fa-solid fa-lock"></i> ${isEn ? "Requires Delegation" : "\u064a\u062a\u0637\u0644\u0628 \u062a\u0641\u0648\u064a\u0636"}</span>`; } else if (item.state === "FIRST_WARNING_REQUIRED") {
                                actionBtnHtml = `
                                    <button type="button" class="btn btn-sm btn-issue-warning" data-sid="${item.student.studentId}" data-sname="${escapeHtml(item.student.name)}" data-type="FIRST_WARNING" style="background:#DC2626; color:#fff; font-weight:800; border-radius:6px; padding:4px 10px; border:none; cursor:pointer;">
                                        <i class="fa-solid fa-paper-plane"></i> ${escapeHtml(t("btnSendWarn1"))}
                                    </button>
                                `;
                            } else if (item.state === "SECOND_WARNING_REQUIRED") {
                                actionBtnHtml = `
                                    <button type="button" class="btn btn-sm btn-issue-warning" data-sid="${item.student.studentId}" data-sname="${escapeHtml(item.student.name)}" data-type="SECOND_WARNING" style="background:#EA580C; color:#fff; font-weight:800; border-radius:6px; padding:4px 10px; border:none; cursor:pointer;">
                                        <i class="fa-solid fa-paper-plane"></i> ${escapeHtml(t("btnSendWarn2"))}
                                    </button>
                                `;
                            } else if (item.state === "FINAL_WARNING_REQUIRED") {
                                actionBtnHtml = `
                                    <button type="button" class="btn btn-sm btn-issue-warning" data-sid="${item.student.studentId}" data-sname="${escapeHtml(item.student.name)}" data-type="FINAL_WARNING" style="background:#7F1D1D; color:#fff; font-weight:800; border-radius:6px; padding:4px 10px; border:none; cursor:pointer;">
                                        <i class="fa-solid fa-gavel"></i> ${escapeHtml(t("btnSendFinal"))}
                                    </button>
                                `;
                            }

                            return `
                                <tr data-state="${item.state}">
                                    <td style="text-align:center; color:var(--text-sub);">${idx + 1}</td>
                                    <td style="text-align:center; font-family:monospace; font-weight:800; color:var(--muc-primary);">${item.student.studentId}</td>
                                    <td><strong>${escapeHtml(item.student.name)}</strong></td>
                                    <td style="text-align:center;"><span class="tag">${grp}</span></td>
                                    <td style="text-align:center; font-weight:800; font-size:13px; color:${item.totalAbsences > 0 ? '#DC2626' : '#16A34A'};">${item.totalAbsences}</td>
                                    <td style="text-align:center;">
                                        <span class="badge ${item.badgeClass}" style="font-weight:800;">${item.badgeText}</span>
                                    </td>
                                    <td style="text-align:center; font-weight:700;">
                                        ${item.issuedWarnings.length > 0 ? `<b style="color:#DC2626;">+${item.postWarningAbsences}</b> / 2` : "—"}
                                    </td>
                                    <td style="text-align:center;">${actionBtnHtml}</td>
                                    <td style="text-align:center;">
                                        <button type="button" class="btn btn-secondary btn-sm btn-open-dossier" data-sid="${item.student.studentId}" data-sname="${escapeHtml(item.student.name)}" style="font-size:11px; padding:3px 8px; font-weight:700;">
                                            <i class="fa-solid fa-folder-open"></i> ${isEn ? "Dossier" : "الملف"} (${item.issuedWarnings.length})
                                        </button>
                                    </td>
                                </tr>
                            `;
                        }).join("")}
                    </tbody>
                </table>
            </div>
        </div>

        <!-- مودال تأكيد إرسال الإنذار الرسمي -->
        <div id="modal-confirm-warning-issuance" class="modal-backdrop d-none" style="position:fixed; inset:0; background:rgba(0,0,0,0.65); z-index:99999; display:flex; align-items:center; justify-content:center; backdrop-filter:blur(3px);">
            <div class="modal-card" style="background:#fff; border-radius:12px; width:95%; max-width:480px; padding:1.5rem; border:2px solid #DC2626;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem; border-bottom:1px solid var(--border-color); padding-bottom:0.5rem;">
                    <h3 style="margin:0; font-size:1.15rem; font-weight:800; color:#DC2626;">
                        <i class="fa-solid fa-triangle-exclamation"></i> ${isEn ? "Confirm Official Warning Issuance" : "تأكيد تسليم وإصدار الإنذار"}
                    </h3>
                    <button type="button" id="btn-close-confirm-warn-modal" style="border:none; background:none; font-size:1.2rem; cursor:pointer;">✖</button>
                </div>
                <div id="confirm-warn-modal-body" style="font-size:12.5px; line-height:1.6; margin-bottom:1.25rem;"></div>
                <div style="display:flex; gap:8px;">
                    <button type="button" id="btn-cancel-warn-issuance" class="btn btn-secondary btn-sm" style="flex:1;">${escapeHtml(t("btnCancel"))}</button>
                    <button type="button" id="btn-execute-warn-issuance" class="btn btn-danger btn-sm" style="flex:1.5; font-weight:800;">
                        <i class="fa-solid fa-check"></i> ${isEn ? "Confirm & Serve Warning" : "تأكيد وتسليم الإنذار"}
                    </button>
                </div>
            </div>
        </div>

        <!-- مودال الملف التأديبي للطلاب -->
        <div id="modal-student-dossier" class="modal-backdrop d-none" style="position:fixed; inset:0; background:rgba(0,0,0,0.65); z-index:99999; display:flex; align-items:center; justify-content:center; backdrop-filter:blur(3px);">
            <div class="modal-card" style="background:#fff; border-radius:12px; width:95%; max-width:760px; max-height:90vh; overflow-y:auto; padding:1.5rem; border:2px solid var(--muc-primary);">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem; border-bottom:1px solid var(--border-color); padding-bottom:0.5rem;">
                    <h3 style="margin:0; font-size:1.15rem; font-weight:800; color:var(--muc-primary);">
                        <i class="fa-solid fa-file-contract"></i> ${isEn ? "Student Disciplinary Dossier & Letters" : "الملف التأديبي للإنذارات والوثائق الرسمية"}
                    </h3>
                    <button type="button" id="btn-close-dossier-modal" style="border:none; background:none; font-size:1.2rem; cursor:pointer;">✖</button>
                </div>
                <div id="dossier-modal-body"></div>
            </div>
        </div>

<!-- شاشة التفويض الأكاديمي الكاملة (Full-Screen Delegation Workspace) -->
        <div id="modal-grant-ta-permission" class="d-none" dir="${isEn ? 'ltr' : 'rtl'}" style="position:fixed; inset:0; width:100vw; height:100vh; background:var(--bg-base, #F1F5F9); z-index:2147483000; display:flex; flex-direction:column; overflow:hidden;">
            
            <!-- الشريط العلوي الرسمي -->
            <header style="background:var(--muc-primary, #7A0C16); color:#fff; padding:1rem 2.2rem; border-bottom:3px solid var(--muc-accent, #C59B27); display:flex; justify-content:space-between; align-items:center; flex-shrink:0; box-shadow:0 4px 12px rgba(0,0,0,0.12);">
                <div style="display:flex; align-items:center; gap:14px;">
                    <div style="width:42px; height:42px; border-radius:8px; background:rgba(255,255,255,0.12); border:1px solid rgba(197,155,39,0.5); display:flex; align-items:center; justify-content:center; color:var(--muc-accent, #C59B27); font-size:1.3rem;">
                        <i class="fa-solid fa-building-columns"></i>
                    </div>
                    <div>
                        <h3 style="margin:0; font-size:1.2rem; font-weight:800; letter-spacing:0.3px;">
                            ${isEn ? "Academic Delegation & Access Control Workspace" : "بوابة التفويض الأكاديمي وإدارة صلاحيات الهيئة المعاونة"}
                        </h3>
                        <span style="font-size:12px; color:#E2E8F0; display:block; margin-top:2px;">
                            ${escapeHtml(course.courseCode)} — ${escapeHtml(course.courseName)} | ${isEn ? "May University in Cairo" : "جامعة مايو بالقاهرة"}
                        </span>
                    </div>
                </div>

                <button type="button" id="btn-close-grant-perm-modal" style="background:rgba(255,255,255,0.12); color:#fff; border:1px solid rgba(255,255,255,0.28); padding:7px 16px; border-radius:6px; font-weight:700; font-size:12.5px; cursor:pointer; display:inline-flex; align-items:center; gap:8px;">
                    <i class="fa-solid fa-xmark"></i>
                    <span>${isEn ? "Close Workspace" : "إغلاق الشاشة"}</span>
                </button>
            </header>

            <!-- مساحة العمل المقسمة لـ 3 أعمدة هندسية -->
            <form id="form-submit-grant-perm" style="flex:1; overflow-y:auto; padding:1.75rem 2.2rem; display:flex; flex-direction:column;">
                <div style="max-width:1360px; width:100%; margin:0 auto; display:grid; grid-template-columns:repeat(auto-fit, minmax(360px, 1fr)); gap:1.5rem; flex:1; align-items:start;">
                    
                    <!-- العمود الأول: اختيار المعيد والقوالب القياسية -->
                    <div style="background:var(--bg-card, #fff); border:1px solid var(--border-color, #CBD5E1); border-radius:10px; padding:1.4rem; box-shadow:0 2px 8px rgba(0,0,0,0.03);">
                        <div style="border-bottom:1px solid var(--border-color, #E2E8F0); padding-bottom:10px; margin-bottom:14px;">
                            <span style="font-size:11px; font-weight:800; color:var(--muc-primary, #7A0C16); text-transform:uppercase; letter-spacing:0.8px; display:block;">
                                ${isEn ? "Step 01" : "الخطوة الأولى"}
                            </span>
                            <h4 style="margin:2px 0 0; font-size:1.05rem; font-weight:800; color:var(--text-main, #0F172A);">
                                ${isEn ? "Recipient & Standard Templates" : "تحديد المعيد والقوالب القياسية"}
                            </h4>
                        </div>

                        <div style="margin-bottom:18px;">
                            <label style="font-size:12px; font-weight:700; color:var(--text-main, #0F172A); display:block; margin-bottom:8px;">
                                ${isEn ? "Select Teaching Assistant *" : "اختر عضو الهيئة المعاونة *"}
                            </label>
                            <input type="hidden" id="perm-ta-select" required>
                            <div id="perm-ta-cards-list" style="display:flex; flex-direction:column; gap:8px; max-height:220px; overflow-y:auto;">
                                ${resolvedTaIds.length === 0 ? `
                                    <div style="padding:14px; border:1px dashed #CBD5E1; border-radius:8px; text-align:center; color:#64748B; font-size:12px;">
                                        ${isEn ? "No Teaching Assistants are currently assigned to this course." : "لا يوجد معيدون مسجلون في هذا المقرر حالياً."}
                                    </div>
                                ` : resolvedTaIds.map(id => {
                                    const tName = resolvedTaMap.get(id) || (course.taNames || {})[id] || (isEn ? "Teaching Assistant" : "معيد بالمقرر");
                                    const assignedGrps = Object.entries(course.groupTAs || {}).filter(([, tid]) => tid === id).map(([g]) => g);
                                    return `
                                        <div class="perm-ta-card" data-ta-id="${escapeHtml(id)}" data-ta-name="${escapeHtml(tName)}" style="border:1.5px solid #CBD5E1; border-radius:8px; padding:10px 12px; cursor:pointer; display:flex; align-items:center; justify-content:space-between; transition:all 0.15s ease; background:#fff;">
                                            <div style="display:flex; align-items:center; gap:10px;">
                                                <div style="width:34px; height:34px; border-radius:50%; background:#F1F5F9; color:#334155; display:flex; align-items:center; justify-content:center; font-weight:800; font-size:13px;">
                                                    <i class="fa-solid fa-user-tie"></i>
                                                </div>
                                                <div>
                                                    <strong style="font-size:13px; color:#0F172A; display:block;">${escapeHtml(tName)}</strong>
                                                    <span style="font-size:11px; color:#64748B;">
                                                        ${assignedGrps.length > 0 ? assignedGrps.join(", ") : (isEn ? "General Course TA" : "معيد عام بالمقرر")}
                                                    </span>
                                                </div>
                                            </div>
                                            <i class="fa-regular fa-circle check-indicator" style="color:#94A3B8; font-size:15px;"></i>
                                        </div>
                                    `;
                                }).join("")}
                            </div>
                        </div>

                        <div>
                            <label style="font-size:12px; font-weight:700; color:var(--text-main, #0F172A); display:block; margin-bottom:8px;">
                                ${isEn ? "Standard Authorization Profiles (Optional)" : "قوالب التفويض الأكاديمي القياسية (اختياري)"}
                            </label>
                            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                                <button type="button" class="btn-preset-perm" data-preset="quiz_grader" style="text-align:start; padding:10px 12px; border:1px solid #CBD5E1; border-radius:8px; background:#F8FAFC; cursor:pointer; transition:0.15s;">
                                    <div style="font-weight:800; font-size:12px; color:var(--muc-primary, #7A0C16); margin-bottom:3px;">
                                        <i class="fa-solid fa-file-pen"></i> ${isEn ? "Assessment Grader" : "رصد وتصحيح التقييمات"}
                                    </div>
                                    <div style="font-size:11px; color:#64748B; line-height:1.3;">
                                        ${isEn ? "Gradebook Edit • 18 Hours" : "تعديل الدرجات • 18 ساعة"}
                                    </div>
                                </button>

                                <button type="button" class="btn-preset-perm" data-preset="attendance_helper" style="text-align:start; padding:10px 12px; border:1px solid #CBD5E1; border-radius:8px; background:#F8FAFC; cursor:pointer; transition:0.15s;">
                                    <div style="font-weight:800; font-size:12px; color:var(--muc-primary, #7A0C16); margin-bottom:3px;">
                                        <i class="fa-solid fa-clipboard-user"></i> ${isEn ? "Attendance Registrar" : "مراجعة سجلات الحضور"}
                                    </div>
                                    <div style="font-size:11px; color:#64748B; line-height:1.3;">
                                        ${isEn ? "Attendance Edit • 24 Hours" : "تعديل الحضور • 24 ساعة"}
                                    </div>
                                </button>

                                <button type="button" class="btn-preset-perm" data-preset="grade_viewer" style="text-align:start; padding:10px 12px; border:1px solid #CBD5E1; border-radius:8px; background:#F8FAFC; cursor:pointer; transition:0.15s;">
                                    <div style="font-weight:800; font-size:12px; color:var(--muc-primary, #7A0C16); margin-bottom:3px;">
                                        <i class="fa-solid fa-eye"></i> ${isEn ? "Cohort Grade Auditor" : "الاطلاع العام على الشيت"}
                                    </div>
                                    <div style="font-size:11px; color:#64748B; line-height:1.3;">
                                        ${isEn ? "View All Groups • Permanent" : "عرض كل الدفعة • طوال الفصل"}
                                    </div>
                                </button>

                                <button type="button" class="btn-preset-perm" data-preset="materials_mgr" style="text-align:start; padding:10px 12px; border:1px solid #CBD5E1; border-radius:8px; background:#F8FAFC; cursor:pointer; transition:0.15s;">
                                    <div style="font-weight:800; font-size:12px; color:var(--muc-primary, #7A0C16); margin-bottom:3px;">
                                        <i class="fa-solid fa-cloud-arrow-up"></i> ${isEn ? "Materials Uploader" : "\u0631\u0641\u0639 \u0648\u0625\u062f\u0627\u0631\u0629 \u0627\u0644\u0645\u062d\u0627\u0636\u0631\u0627\u062a"}
                                    </div>
                                    <div style="font-size:11px; color:#64748B; line-height:1.3;">
                                        ${isEn ? "Upload & Edit Files \u2022 72 Hours" : "\u0631\u0641\u0639 \u0648\u062a\u0639\u062f\u064a\u0644 \u0627\u0644\u0645\u0644\u0641\u0627\u062a \u2022 72 \u0633\u0627\u0639\u0629"}
                                    </div>
                                </button>

                                <button type="button" class="btn-preset-perm" data-preset="quiz_mgr" style="text-align:start; padding:10px 12px; border:1px solid #CBD5E1; border-radius:8px; background:#F8FAFC; cursor:pointer; transition:0.15s;">
                                    <div style="font-weight:800; font-size:12px; color:var(--muc-primary, #7A0C16); margin-bottom:3px;">
                                        <i class="fa-solid fa-list-check"></i> ${isEn ? "Quiz Manager" : "\u0625\u0646\u0634\u0627\u0621 \u0648\u0625\u062f\u0627\u0631\u0629 \u0627\u0644\u0643\u0648\u064a\u0632\u0627\u062a"}
                                    </div>
                                    <div style="font-size:11px; color:#64748B; line-height:1.3;">
                                        ${isEn ? "Quizzes & Publish \u2022 72 Hours" : "\u0643\u0648\u064a\u0632\u0627\u062a \u0625\u0644\u0643\u062a\u0631\u0648\u0646\u064a\u0629 \u2022 72 \u0633\u0627\u0639\u0629"}
                                    </div>
                                </button>

                                <button type="button" class="btn-preset-perm" data-preset="warning_officer" style="text-align:start; padding:10px 12px; border:1px solid #CBD5E1; border-radius:8px; background:#F8FAFC; cursor:pointer; transition:0.15s;">
                                    <div style="font-weight:800; font-size:12px; color:var(--muc-primary, #7A0C16); margin-bottom:3px;">
                                        <i class="fa-solid fa-scale-balanced"></i> ${isEn ? "Disciplinary Deputy" : "مفوض متابعة الإنذارات"}
                                    </div>
                                    <div style="font-size:11px; color:#64748B; line-height:1.3;">
                                        ${isEn ? "Issue Warnings • 72 Hours" : "إصدار الإنذارات • 72 ساعة"}
                                    </div>
                                </button>
                            </div>
                        </div>
                    </div>

                    <!-- العمود الثاني: نطاق الصلاحية، المجموعات، والأعمدة -->
                    <div style="background:var(--bg-card, #fff); border:1px solid var(--border-color, #CBD5E1); border-radius:10px; padding:1.4rem; box-shadow:0 2px 8px rgba(0,0,0,0.03);">
                        <div style="border-bottom:1px solid var(--border-color, #E2E8F0); padding-bottom:10px; margin-bottom:14px;">
                            <span style="font-size:11px; font-weight:800; color:var(--muc-primary, #7A0C16); text-transform:uppercase; letter-spacing:0.8px; display:block;">
                                ${isEn ? "Step 02" : "الخطوة الثانية"}
                            </span>
                            <h4 style="margin:2px 0 0; font-size:1.05rem; font-weight:800; color:var(--text-main, #0F172A);">
                                ${isEn ? "Module, Privilege Level & Target Scope" : "وحدة النظام ومستوى الصلاحية والنطاق"}
                            </h4>
                        </div>

                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:14px;">
                            <div>
                                <label style="font-size:12px; font-weight:700; display:block; margin-bottom:5px;">
                                    ${isEn ? "Target System Module *" : "وحدة النظام المستهدفة *"}
                                </label>
                                <select id="perm-module-select" class="form-control" style="font-weight:700; font-size:12.5px;" required>
                                    <option value="grades">${isEn ? "Gradebook & Coursework" : "شيت الدرجات وأعمال السنة"}</option>
                                    <option value="attendance">${isEn ? "Attendance Records" : "سجلات الحضور والغياب"}</option>
                                    <option value="warnings">${isEn ? "Disciplinary Warnings" : "الإنذارات والقرارات التأديبية"}</option>
                                    <option value="materials">${isEn ? "Course Materials & Sections" : "\u0631\u0641\u0639 \u0648\u0625\u062f\u0627\u0631\u0629 \u0627\u0644\u0645\u062d\u0627\u0636\u0631\u0627\u062a \u0648\u0627\u0644\u0645\u0644\u0641\u0627\u062a"}</option>
                                    <option value="quizzes">${isEn ? "Online Quizzes & Grading" : "\u0627\u0644\u0627\u062e\u062a\u0628\u0627\u0631\u0627\u062a \u0627\u0644\u0625\u0644\u0643\u062a\u0631\u0648\u0646\u064a\u0629 (Quizzes)"}</option>
                                    <option value="announcements">${isEn ? "Course Announcements" : "\u0625\u0639\u0644\u0627\u0646\u0627\u062a \u0627\u0644\u0645\u0642\u0631\u0631 \u0627\u0644\u0641\u0648\u0631\u064a\u0629"}</option>
                                    <option value="students">${isEn ? "Student Roster & Groups" : "\u0642\u0648\u0627\u0626\u0645 \u0627\u0644\u0637\u0644\u0627\u0628 \u0648\u0627\u0644\u0645\u062c\u0645\u0648\u0639\u0627\u062a"}</option>
                                </select>
                            </div>

                            <div>
                                <label style="font-size:12px; font-weight:700; display:block; margin-bottom:5px;">
                                    ${isEn ? "Authorized Privilege *" : "مستوى الصلاحية الممنوح *"}
                                </label>
                                <select id="perm-action-select" class="form-control" style="font-weight:800; font-size:12.5px; color:var(--muc-primary, #7A0C16);" required>
                                    <option value="edit">${isEn ? "Edit & Record Data" : "تعديل ورصد البيانات"}</option>
                                    <option value="view">${isEn ? "Read-Only Access" : "اطلاع وعرض فقط بدون تعديل"}</option>
                                    <option value="issue" class="d-none" id="opt-action-issue">${isEn ? "Official Warning Issuance" : "اعتماد وإصدار الإنذارات"}</option>
                                </select>
                            </div>
                        </div>

                        <div style="margin-bottom:14px;">
                            <label style="font-size:12px; font-weight:700; display:block; margin-bottom:5px;">
                                ${isEn ? "Student Scope Coverage *" : "نطاق تغطية الطلاب *"}
                            </label>
                            <select id="perm-scope-select" class="form-control" style="font-weight:700; font-size:12.5px;" required>
                                <option value="specific_groups">${isEn ? "Specific Tutorial / Lab Groups" : "مجموعات وسكاشن دراسية محددة"}</option>
                                <option value="all_groups">${isEn ? "Full Course Cohort (All Groups)" : "الدفعة الدراسية بالكامل (كل المجموعات)"}</option>
                                <option value="specific_students">${isEn ? "Individual Students by Academic ID" : "طلاب محددون بالأرقام الجامعية"}</option>
                            </select>
                        </div>

                        <!-- أزرار اختيار المجموعات التفاعلية -->
                        <div id="perm-groups-box" style="margin-bottom:14px; background:#F8FAFC; padding:12px; border-radius:8px; border:1px solid #CBD5E1;">
                            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                                <label style="font-size:12px; font-weight:800; color:#0F172A;">
                                    ${isEn ? "Authorized Tutorial Groups:" : "المجموعات المشمولة بالتفويض:"}
                                </label>
                                <div style="display:flex; gap:8px;">
                                    <button type="button" id="btn-perm-select-all-grps" style="background:none; border:none; color:var(--muc-primary, #7A0C16); font-size:11px; font-weight:800; cursor:pointer; text-decoration:underline;">
                                        ${isEn ? "Select All" : "تحديد الكل"}
                                    </button>
                                    <button type="button" id="btn-perm-clear-all-grps" style="background:none; border:none; color:#64748B; font-size:11px; font-weight:700; cursor:pointer;">
                                        ${isEn ? "Clear" : "إلغاء التحديد"}
                                    </button>
                                </div>
                            </div>
                            <div style="display:flex; flex-wrap:wrap; gap:6px; max-height:130px; overflow-y:auto;">
                                ${getCourseGroupNames(course).map(grp => `
                                    <label class="perm-chip-label" style="display:inline-flex; align-items:center; gap:6px; padding:5px 11px; border-radius:6px; border:1px solid #CBD5E1; background:#fff; font-size:12px; font-weight:700; cursor:pointer; user-select:none; transition:0.15s;">
                                        <input type="checkbox" name="perm_target_groups" value="${escapeHtml(grp)}" style="accent-color:var(--muc-primary, #7A0C16);">
                                        <span>${escapeHtml(grp)}</span>
                                    </label>
                                `).join("")}
                            </div>
                        </div>

                        <!-- أزرار اختيار أعمدة التقييم التفاعلية -->
                        <div id="perm-columns-box" style="margin-bottom:14px; background:#F8FAFC; padding:12px; border-radius:8px; border:1px solid #CBD5E1;">
                            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                                <label style="font-size:12px; font-weight:800; color:#0F172A;">
                                    ${isEn ? "Authorized Gradebook Columns:" : "أعمدة التقييم المصرح برصدها:"}
                                </label>
                                <span style="font-size:11px; color:#64748B;">
                                    ${isEn ? "(Leave unchecked for all columns)" : "(اتركها بدون تحديد لتشمل كل الأعمدة)"}
                                </span>
                            </div>
                            <div id="perm-grade-cols-list" style="display:flex; flex-wrap:wrap; gap:6px; max-height:120px; overflow-y:auto;"></div>
                        </div>

                        <!-- إدخال أرقام جامعية محددة -->
                        <div id="perm-students-box" class="d-none" style="margin-bottom:14px;">
                            <label style="font-size:12px; font-weight:700; display:block; margin-bottom:5px;">
                                ${isEn ? "Academic IDs (Comma-separated):" : "الأرقام الجامعية للطلاب (مفصولة بفاصلة):"}
                            </label>
                            <input type="text" id="perm-student-ids" class="form-control" placeholder="26121158, 26121241" style="font-family:monospace; font-weight:700;">
                        </div>
                    </div>

                    <!-- العمود الثالث: الفترة الزمنية وملخص القرار والاعتماد -->
                    <div style="background:var(--bg-card, #fff); border:1px solid var(--border-color, #CBD5E1); border-radius:10px; padding:1.4rem; box-shadow:0 2px 8px rgba(0,0,0,0.03); display:flex; flex-direction:column; justify-content:space-between;">
                        <div>
                            <div style="border-bottom:1px solid var(--border-color, #E2E8F0); padding-bottom:10px; margin-bottom:14px;">
                                <span style="font-size:11px; font-weight:800; color:var(--muc-primary, #7A0C16); text-transform:uppercase; letter-spacing:0.8px; display:block;">
                                    ${isEn ? "Step 03" : "الخطوة الثالثة"}
                                </span>
                                <h4 style="margin:2px 0 0; font-size:1.05rem; font-weight:800; color:var(--text-main, #0F172A);">
                                    ${isEn ? "Validity Window & Official Summary" : "فترة السريان وملخص قرار التفويض"}
                                </h4>
                            </div>

                            <div style="margin-bottom:16px;">
                                <label style="font-size:12px; font-weight:700; display:block; margin-bottom:6px;">
                                    ${isEn ? "Authorization Duration *" : "مدة سريان التفويض *"}
                                </label>
                                <select id="perm-duration-select" class="form-control" style="font-weight:800; font-size:13px; color:#0F172A; border:1.5px solid var(--muc-accent, #C59B27);">
                                    <option value="1">${isEn ? "1 Hour" : "ساعة واحدة"}</option>
                                    <option value="6">${isEn ? "6 Hours" : "6 ساعات"}</option>
                                    <option value="12">${isEn ? "12 Hours" : "12 ساعة"}</option>
                                    <option value="18" selected>${isEn ? "18 Hours — Standard Grading Window" : "18 ساعة — نافذة التصحيح القياسية"}</option>
                                    <option value="24">${isEn ? "24 Hours (1 Full Day)" : "24 ساعة (يوم كامل)"}</option>
                                    <option value="72">${isEn ? "72 Hours (3 Days)" : "72 ساعة (3 أيام)"}</option>
                                    <option value="168">${isEn ? "7 Days (1 Academic Week)" : "7 أيام (أسبوع دراسي)"}</option>
                                    <option value="0">${isEn ? "Full Semester (No Automatic Expiration)" : "طوال الفصل الدراسي (بدون انتهاء تلقائي)"}</option>
                                </select>
                                <small style="display:block; font-size:11.5px; color:#64748B; margin-top:6px; line-height:1.4;">
                                    <i class="fa-solid fa-clock-rotate-left"></i>
                                    ${isEn ? "Access is automatically revoked by the server once the selected time window elapses." : "يقوم النظام تلقائياً بإغلاق الصلاحية وإعادة الخانات لوضع القراءة فقط فور انتهاء المدة المحددة."}
                                </small>
                            </div>

                            <!-- بطاقة المعاينة الرسمية قبل الاعتماد -->
                            <div style="background:#F8FAFC; border:1px solid #CBD5E1; border-inline-start:4px solid var(--muc-primary, #7A0C16); border-radius:8px; padding:14px; margin-bottom:18px;">
                                <div style="font-size:11.5px; font-weight:800; color:var(--muc-primary, #7A0C16); margin-bottom:8px; display:flex; align-items:center; gap:6px;">
                                    <i class="fa-solid fa-file-signature"></i>
                                    <span>${isEn ? "DELEGATION SUMMARY" : "ملخص قرار التفويض الأكاديمي"}</span>
                                </div>
                                <div id="perm-live-summary-box" style="font-size:12.5px; color:#1E293B; line-height:1.75;"></div>
                            </div>
                        </div>

                        <div style="display:flex; gap:10px; padding-top:12px; border-top:1px solid #E2E8F0;">
                            <button type="button" id="btn-cancel-grant-perm" class="btn btn-secondary" style="flex:1; font-weight:700; padding:10px;">
                                ${isEn ? "Cancel" : "إلغاء"}
                            </button>
                            <button type="submit" id="btn-submit-perm-action" class="btn btn-primary" style="flex:1.8; font-weight:800; background:var(--muc-primary, #7A0C16); padding:10px;">
                                <i class="fa-solid fa-shield-check"></i>
                                <span>${isEn ? "Issue Official Authorization" : "اعتماد وتفعيل الصلاحية"}</span>
                            </button>
                        </div>
                    </div>

                </div>
            </form>
        </div>
    `;

    // ========================================================
    // المنطق البرمجي لشاشة التفويض الأكاديمي وجدول الصلاحيات
    // ========================================================
    const permModal = document.getElementById("modal-grant-ta-permission");
    const tbodyPerms = document.getElementById("tbody-delegated-perms");
    const taSummaryBox = document.getElementById("ta-delegated-summary-text");

    const MODULE_LABELS = isEn ? {
        grades: "Gradebook & Coursework",
        attendance: "Attendance Records",
        warnings: "Disciplinary Warnings",
        materials: "Course Materials & Files",
        quizzes: "Online Quizzes",
        announcements: "Course Announcements",
        students: "Student Roster"
    } : {
        grades: "شيت الدرجات وأعمال السنة",
        attendance: "سجلات الحضور والغياب",
        warnings: "الإنذارات التأديبية",
        materials: "\u0627\u0644\u0645\u062d\u0627\u0636\u0631\u0627\u062a \u0648\u0627\u0644\u0645\u0644\u0641\u0627\u062a",
        quizzes: "\u0627\u0644\u0627\u062e\u062a\u0628\u0627\u0631\u0627\u062a \u0627\u0644\u0625\u0644\u0643\u062a\u0631\u0648\u0646\u064a\u0629",
        announcements: "\u0625\u0639\u0644\u0627\u0646\u0627\u062a \u0627\u0644\u0645\u0642\u0631\u0631",
        students: "\u0642\u0648\u0627\u0626\u0645 \u0627\u0644\u0637\u0644\u0627\u0628"
    };

    const ACTION_LABELS = isEn ? {
        edit: "Edit & Record",
        view: "Read-Only",
        issue: "Official Issuance"
    } : {
        edit: "تعديل ورصد",
        view: "اطلاع فقط",
        issue: "إصدار رسمي"
    };

    function resolveColumnTitles(colIds = []) {
        if (!Array.isArray(colIds) || colIds.length === 0) {
            return isEn ? "All Columns" : "جميع الأعمدة";
        }
        const gradesData = (window.getCourseGradesData && window.getCourseGradesData(course.id)) || {};
        const colsMap = new Map((gradesData.columns || []).map(c => [c.id, c.title]));
        return colIds.map(id => colsMap.get(id) || id).join(", ");
    }

    async function refreshDelegatedPermissionsTable() {
        try {
            const perms = await getCourseTAPermissions(course.id);
            if (window.AppState) {
                if (!window.AppState.taPermsCache) window.AppState.taPermsCache = {};
                window.AppState.taPermsCache[course.id] = perms;
            }

            // 1. إذا كان المستخدم معيداً: نعرض له جدول تفويضاته النشطة بوضوح
            if (isTA) {
                if (!taSummaryBox) return;
                const myPerms = perms.filter(p =>
                    (p.taUid === currentDoc.uid || (p.taEmail || "").toLowerCase() === (currentDoc.email || "").toLowerCase()) &&
                    p.status !== "REVOKED" && p.status !== "EXPIRED"
                );

                if (myPerms.length === 0) {
                    taSummaryBox.innerHTML = `<div style="padding:10px 12px; background:#F8FAFC; border:1px solid #E2E8F0; border-radius:6px; color:#64748B;">${isEn ? "No additional temporary delegations are currently active. You have standard access to your assigned tutorial groups." : "لا توجد تفويضات استثنائية إضافية حالياً. لديك الصلاحية الأساسية على مجموعاتك المسندة إليك."}</div>`;
                    return;
                }

                taSummaryBox.innerHTML = `<div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:10px;">` +
                    myPerms.map(p => {
                        let expText = isEn ? "Full Semester" : "طوال الفصل الدراسي";
                        if (p.expiresAt) {
                            const expMs = p.expiresAt.toMillis ? p.expiresAt.toMillis() : (p.expiresAt.seconds * 1000);
                            const remHrs = Math.max(0, Math.round((expMs - Date.now()) / 3600000));
                            expText = isEn ? `${remHrs}h remaining` : `متبقي ${remHrs} ساعة`;
                        }
                        const scopeStr = p.scopeType === "all_groups"
                            ? (isEn ? "Full Cohort" : "الدفعة بالكامل")
                            : (p.scopeType === "specific_students" ? `${(p.studentIds || []).length} ${isEn ? "Students" : "طلاب"}` : (p.groupIds || []).join(", "));
                        return `
                            <div style="background:#F0FDF4; border:1px solid #BBF7D0; border-radius:8px; padding:10px 12px;">
                                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                                    <strong style="color:#15803D; font-size:12.5px;">${escapeHtml(MODULE_LABELS[p.module] || p.module)}</strong>
                                    <span class="badge" style="background:#DCFCE7; color:#166534; font-weight:800; font-size:11px;">${escapeHtml( expText )}</span>
                                </div>
                                <div style="font-size:12px; color:#1E293B;">
                                    <div><strong>${isEn ? "Privilege:" : "الصلاحية:"}</strong> ${escapeHtml(ACTION_LABELS[p.action] || p.action)} ${(p.module === "grades") ? `(${escapeHtml(resolveColumnTitles(p.gradeColumnIds))})` : ""}</div>
                                    <div><strong>${isEn ? "Scope:" : "النطاق:"}</strong> ${escapeHtml(scopeStr)}</div>
                                </div>
                            </div>
                        `;
                    }).join("") + `</div>`;
                return;
            }

            // 2. إذا كان المستخدم هو دكتور المقرر: نعرض سجل التفويضات الكامل
            if (!tbodyPerms) return;
            if (perms.length === 0) {
                tbodyPerms.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:1.6rem; color:var(--text-muted, #64748B);">${isEn ? "No delegated authorizations have been issued for this course yet." : "لم يتم إصدار أي تفويضات استثنائية لمعيدي هذا المقرر حتى الآن."}</td></tr>`;
                return;
            }

            tbodyPerms.innerHTML = perms.map(p => {
                const isExpired = p.status === "EXPIRED";
                const isRevoked = p.status === "REVOKED";
                const isSoon = p.status === "EXPIRING_SOON";

                let badgeColor = "#DCFCE7"; let textCol = "#15803D";
                let stText = isEn ? "Active" : "سارية";
                if (isRevoked) { badgeColor = "#FEE2E2"; textCol = "#DC2626"; stText = isEn ? "Revoked" : "ملغاة"; }
                else if (isExpired) { badgeColor = "#F1F5F9"; textCol = "#64748B"; stText = isEn ? "Expired" : "منتهية"; }
                else if (isSoon) { badgeColor = "#FEF3C7"; textCol = "#B45309"; stText = isEn ? "Expiring Soon" : "تنتهي قريباً"; }

                let expTimeText = isEn ? "Full Semester" : "طوال الفصل";
                if (p.expiresAt) {
                    const expMs = p.expiresAt.toMillis ? p.expiresAt.toMillis() : (p.expiresAt.seconds * 1000);
                    const diffHours = Math.round((expMs - Date.now()) / (3600 * 1000));
                    if (diffHours > 0) {
                        expTimeText = isEn ? `${diffHours}h remaining` : `متبقي ${diffHours} ساعة`;
                    } else {
                        expTimeText = isEn ? "Expired" : "انتهت المدة";
                    }
                }

                const scopeLabel = p.scopeType === "all_groups"
                    ? (isEn ? "Full Cohort (All Groups)" : "الدفعة بالكامل")
                    : (p.scopeType === "specific_students"
                        ? `${(p.studentIds || []).length} ${isEn ? "Students" : "طلاب"}`
                        : (p.groupIds || []).join(", "));

                const privText = ACTION_LABELS[p.action] || p.action;
                const colsDetail = (p.module === "grades") ? ` — ${resolveColumnTitles(p.gradeColumnIds)}` : "";

                return `
                    <tr style="background:${isRevoked || isExpired ? '#F8FAFC' : '#fff'}; opacity:${isRevoked || isExpired ? '0.7' : '1'};">
                        <td style="text-align:start;"><strong>${escapeHtml(p.taName)}</strong></td>
                        <td style="text-align:center;"><span class="tag" style="background:#F1F5F9; color:#0F172A; font-weight:700;">${escapeHtml(MODULE_LABELS[p.module] || p.module)}</span></td>
                        <td style="text-align:start;">${escapeHtml(scopeLabel)}</td>
                        <td style="text-align:start;"><span style="font-weight:700; color:var(--muc-primary, #7A0C16);">${escapeHtml(privText)}</span><small style="color:#64748B; display:block;">${escapeHtml(colsDetail)}</small></td>
                        <td style="text-align:center; font-weight:700; font-size:11.5px;">${escapeHtml(expTimeText)}</td>
                        <td style="text-align:center;"><span class="badge" style="background:${badgeColor}; color:${textCol}; font-weight:800;">${stText}</span></td>
                        <td style="text-align:center; white-space:nowrap;">
                            ${(!isRevoked && !isExpired) ? `
                                <button type="button" class="btn-extend-perm btn btn-sm" data-pid="${p.id}" style="border:1px solid #FDE68A; background:#FEF3C7; color:#92400E; padding:3px 8px; border-radius:4px; font-weight:700; cursor:pointer; margin-inline-end:4px;" title="${isEn ? 'Extend by 12 Hours' : 'تمديد 12 ساعة إضافية'}">
                                    +12h
                                </button>
                                <button type="button" class="btn-revoke-perm btn btn-sm" data-pid="${p.id}" style="border:1px solid #FECACA; background:#FEE2E2; color:#DC2626; padding:3px 8px; border-radius:4px; font-weight:700; cursor:pointer;" title="${isEn ? 'Revoke Authorization' : 'سحب وإلغاء التفويض'}">
                                    <i class="fa-solid fa-ban"></i>
                                </button>
                            ` : `<span style="color:#94A3B8; font-size:11px;">—</span>`}
                        </td>
                    </tr>
                `;
            }).join("");

            tbodyPerms.querySelectorAll(".btn-revoke-perm").forEach(b => {
                b.onclick = async () => {
                    const pid = b.dataset.pid;
                    const ok = window.showCustomConfirm
                        ? await window.showCustomConfirm({
                            title: isEn ? "Revoke TA Authorization" : "سحب التفويض الأكاديمي",
                            message: isEn ? "Are you sure you want to immediately revoke this authorization?" : "هل أنت متأكد من سحب وإلغاء هذا التفويض فوراً؟",
                            confirmText: isEn ? "Revoke Now" : "سحب الصلاحية",
                            cancelText: isEn ? "Cancel" : "تراجع",
                            isDanger: true
                        })
                        : confirm(isEn ? "Revoke this authorization immediately?" : "هل تريد سحب هذه الصلاحية فوراً؟");
                    if (!ok) return;
                    await revokeTAPermission(course.id, pid, currentDoc);
                    notifyMgmt(isEn ? "Authorization revoked." : "تم سحب الصلاحية بنجاح.", "info");
                    refreshDelegatedPermissionsTable();
                };
            });

            tbodyPerms.querySelectorAll(".btn-extend-perm").forEach(b => {
                b.onclick = async () => {
                    const pid = b.dataset.pid;
                    await extendTAPermission(course.id, pid, 12, currentDoc);
                    notifyMgmt(isEn ? "Authorization extended by 12 hours." : "تم تمديد الصلاحية 12 ساعة إضافية.", "success");
                    refreshDelegatedPermissionsTable();
                };
            });
        } catch (err) {
            console.error("Permissions table error:", err);
        }
    }

    refreshDelegatedPermissionsTable();

    // دالة تحديث بطاقة الملخص اللحظي داخل شاشة التفويض
    function updateLiveDelegationSummary() {
        const summaryEl = document.getElementById("perm-live-summary-box");
        if (!summaryEl) return;

        const taUid = document.getElementById("perm-ta-select")?.value || "";
        const taName = taUid ? ((course.taNames || {})[taUid] || (isEn ? "Selected TA" : "المعيد المحدد")) : (isEn ? "Not selected yet" : "لم يتم الاختيار بعد");
        const modVal = document.getElementById("perm-module-select")?.value || "grades";
        const actVal = document.getElementById("perm-action-select")?.value || "edit";
        const scopeVal = document.getElementById("perm-scope-select")?.value || "specific_groups";
        const durHrs = parseInt(document.getElementById("perm-duration-select")?.value || "18", 10);

        const checkedGrps = Array.from(document.querySelectorAll("input[name='perm_target_groups']:checked")).map(cb => cb.value);
        const checkedCols = Array.from(document.querySelectorAll("input[name='perm_grade_cols']:checked")).map(cb => cb.dataset.title || cb.value);

        let scopeDesc = "";
        if (scopeVal === "all_groups") {
            scopeDesc = isEn ? "Full Cohort (All Groups)" : "الدفعة بالكامل (كل المجموعات)";
        } else if (scopeVal === "specific_students") {
            scopeDesc = isEn ? "Specific Academic IDs" : "طلاب محددون بالرقم الجامعي";
        } else {
            scopeDesc = checkedGrps.length > 0 ? checkedGrps.join(", ") : (isEn ? "No groups selected" : "لم يتم تحديد مجموعات");
        }

        const colsDesc = (modVal === "grades")
            ? (checkedCols.length > 0 ? checkedCols.join(", ") : (isEn ? "All Gradebook Columns" : "كافة أعمدة التقييم"))
            : "—";

        const expDesc = durHrs > 0
            ? (isEn ? `${durHrs} Hours from issuance` : `${durHrs} ساعة من لحظة الاعتماد`)
            : (isEn ? "Full Semester" : "طوال الفصل الدراسي");

        summaryEl.innerHTML = `
            <div><strong>${isEn ? "Recipient:" : "المفوض إليه:"}</strong> <span style="color:var(--muc-primary, #7A0C16); font-weight:800;">${escapeHtml(taName)}</span></div>
            <div><strong>${isEn ? "Module:" : "وحدة النظام:"}</strong> ${escapeHtml(MODULE_LABELS[modVal] || modVal)}</div>
            <div><strong>${isEn ? "Privilege:" : "مستوى الصلاحية:"}</strong> ${escapeHtml(ACTION_LABELS[actVal] || actVal)}</div>
            <div><strong>${isEn ? "Target Scope:" : "النطاق:"}</strong> ${escapeHtml(scopeDesc)}</div>
            ${modVal === "grades" ? `<div><strong>${isEn ? "Assessment Columns:" : "الأعمدة المسموحة:"}</strong> ${escapeHtml(colsDesc)}</div>` : ""}
            <div><strong>${isEn ? "Validity Window:" : "مدة السريان:"}</strong> ${escapeHtml(expDesc)}</div>
        `;
    }

    // تفاعل اختيار كارت المعيد
    document.querySelectorAll(".perm-ta-card").forEach(card => {
        card.addEventListener("click", () => {
            document.querySelectorAll(".perm-ta-card").forEach(c => {
                c.style.borderColor = "#CBD5E1";
                c.style.background = "#fff";
                const icon = c.querySelector(".check-indicator");
                if (icon) { icon.className = "fa-regular fa-circle check-indicator"; icon.style.color = "#94A3B8"; }
            });
            card.style.borderColor = "var(--muc-primary, #7A0C16)";
            card.style.background = "#FDF2F2";
            const activeIcon = card.querySelector(".check-indicator");
            if (activeIcon) { activeIcon.className = "fa-solid fa-circle-check check-indicator"; activeIcon.style.color = "var(--muc-primary, #7A0C16)"; }

            const hiddenInput = document.getElementById("perm-ta-select");
            if (hiddenInput) hiddenInput.value = card.dataset.taId;
            updateLiveDelegationSummary();
        });
    });

    // أزرار تحديد وإلغاء تحديد كل المجموعات
    document.getElementById("btn-perm-select-all-grps")?.addEventListener("click", () => {
        document.querySelectorAll("input[name='perm_target_groups']").forEach(cb => { cb.checked = true; });
        updateLiveDelegationSummary();
    });
    document.getElementById("btn-perm-clear-all-grps")?.addEventListener("click", () => {
        document.querySelectorAll("input[name='perm_target_groups']").forEach(cb => { cb.checked = false; });
        updateLiveDelegationSummary();
    });

    // فتح الشاشة الكاملة وتعبئة أعمدة التقييم الفعلية
    document.getElementById("btn-open-grant-perm-modal")?.addEventListener("click", () => {
        const colsBox = document.getElementById("perm-grade-cols-list");
        if (colsBox) {
            const gradesData = (window.getCourseGradesData && window.getCourseGradesData(course.id)) || {};
            const cols = (gradesData.columns && gradesData.columns.length > 0) ? gradesData.columns : [
                { id: "col_quiz_1", title: "Quiz 1" },
                { id: "col_quiz_2", title: "Quiz 2" },
                { id: "col_midterm", title: "Midterm" }
            ];
            colsBox.innerHTML = cols.map(c => `
                <label style="display:inline-flex; align-items:center; gap:6px; padding:5px 11px; border-radius:6px; border:1px solid #CBD5E1; background:#fff; font-size:12px; font-weight:700; cursor:pointer; user-select:none;">
                    <input type="checkbox" name="perm_grade_cols" value="${escapeHtml(c.id)}" data-title="${escapeHtml(c.title)}" style="accent-color:var(--muc-primary, #7A0C16);">
                    <span>${escapeHtml(c.title)}</span>
                </label>
            `).join("");

            colsBox.querySelectorAll("input[name='perm_grade_cols']").forEach(cb => {
                cb.addEventListener("change", updateLiveDelegationSummary);
            });
        }

        // اختيار أول معيد تلقائياً لتسهيل الإجراء
        const firstCard = document.querySelector(".perm-ta-card");
        if (firstCard && !document.getElementById("perm-ta-select")?.value) {
            firstCard.click();
        } else {
            updateLiveDelegationSummary();
        }

        permModal?.classList.remove("d-none");
    });

    document.getElementById("btn-close-grant-perm-modal")?.addEventListener("click", () => permModal?.classList.add("d-none"));
    document.getElementById("btn-cancel-grant-perm")?.addEventListener("click", () => permModal?.classList.add("d-none"));

    document.getElementById("perm-module-select")?.addEventListener("change", (e) => {
        const mod = e.target.value;
        const optIssue = document.getElementById("opt-action-issue");
        const colsBox = document.getElementById("perm-columns-box");
        if (optIssue) optIssue.classList.toggle("d-none", mod !== "warnings");
        if (mod !== "warnings" && document.getElementById("perm-action-select").value === "issue") {
            document.getElementById("perm-action-select").value = "edit";
        }
        if (colsBox) colsBox.style.display = (mod === "grades") ? "" : "none";
        updateLiveDelegationSummary();
    });

    document.getElementById("perm-action-select")?.addEventListener("change", updateLiveDelegationSummary);
    document.getElementById("perm-duration-select")?.addEventListener("change", updateLiveDelegationSummary);

    document.getElementById("perm-scope-select")?.addEventListener("change", (e) => {
        const sc = e.target.value;
        document.getElementById("perm-groups-box").style.display = (sc === "specific_groups") ? "" : "none";
        document.getElementById("perm-students-box").classList.toggle("d-none", sc !== "specific_students");
        updateLiveDelegationSummary();
    });

    document.querySelectorAll("input[name='perm_target_groups']").forEach(cb => {
        cb.addEventListener("change", updateLiveDelegationSummary);
    });

    // تفعيل القوالب القياسية بضغطة واحدة
    document.querySelectorAll(".btn-preset-perm").forEach(btn => {
        btn.onclick = () => {
            document.querySelectorAll(".btn-preset-perm").forEach(b => {
                b.style.borderColor = "#CBD5E1";
                b.style.background = "#F8FAFC";
            });
            btn.style.borderColor = "var(--muc-primary, #7A0C16)";
            btn.style.background = "#FDF2F2";

            const ps = btn.dataset.preset;
            if (ps === "quiz_grader") {
                document.getElementById("perm-module-select").value = "grades";
                document.getElementById("perm-action-select").value = "edit";
                document.getElementById("perm-duration-select").value = "18";
                document.getElementById("perm-columns-box").style.display = "";
            } else if (ps === "attendance_helper") {
                document.getElementById("perm-module-select").value = "attendance";
                document.getElementById("perm-action-select").value = "edit";
                document.getElementById("perm-duration-select").value = "24";
                document.getElementById("perm-columns-box").style.display = "none";
            } else if (ps === "grade_viewer") {
                document.getElementById("perm-module-select").value = "grades";
                document.getElementById("perm-action-select").value = "view";
                document.getElementById("perm-scope-select").value = "all_groups";
                document.getElementById("perm-duration-select").value = "0";
                document.getElementById("perm-groups-box").style.display = "none";
                document.getElementById("perm-columns-box").style.display = "";
            } else if (ps === "materials_mgr") {
                document.getElementById("perm-module-select").value = "materials";
                document.getElementById("perm-action-select").value = "edit";
                document.getElementById("perm-scope-select").value = "all_groups";
                document.getElementById("perm-duration-select").value = "72";
                document.getElementById("perm-groups-box").style.display = "none";
                document.getElementById("perm-columns-box").style.display = "none";
            } else if (ps === "quiz_mgr") {
                document.getElementById("perm-module-select").value = "quizzes";
                document.getElementById("perm-action-select").value = "edit";
                document.getElementById("perm-scope-select").value = "all_groups";
                document.getElementById("perm-duration-select").value = "72";
                document.getElementById("perm-groups-box").style.display = "none";
                document.getElementById("perm-columns-box").style.display = "none";
            } else if (ps === "warning_officer") {
                document.getElementById("perm-module-select").value = "warnings";
                document.getElementById("opt-action-issue")?.classList.remove("d-none");
                document.getElementById("perm-action-select").value = "issue";
                document.getElementById("perm-duration-select").value = "72";
                document.getElementById("perm-columns-box").style.display = "none";
            }
            updateLiveDelegationSummary();
        };
    });

    // حفظ واعتماد التفويض
    document.getElementById("form-submit-grant-perm")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const taUid = document.getElementById("perm-ta-select").value;
        if (!taUid) {
            notifyMgmt(isEn ? "Please select a Teaching Assistant first." : "يرجى اختيار عضو الهيئة المعاونة أولاً.", "danger");
            return;
        }

        const taName = resolvedTaMap.get(taUid) || (course.taNames || {})[taUid] || "Teaching Assistant";
        const module = document.getElementById("perm-module-select").value;
        const action = document.getElementById("perm-action-select").value;
        const scopeType = document.getElementById("perm-scope-select").value;
        const durationHours = parseInt(document.getElementById("perm-duration-select").value, 10);

        const groupIds = Array.from(document.querySelectorAll("input[name='perm_target_groups']:checked")).map(cb => cb.value);
        const gradeColumnIds = Array.from(document.querySelectorAll("input[name='perm_grade_cols']:checked")).map(cb => cb.value);
        const studentIds = document.getElementById("perm-student-ids").value.split(",").map(s => s.trim()).filter(Boolean);

        if (scopeType === "specific_groups" && groupIds.length === 0) {
            notifyMgmt(isEn ? "Please select at least one tutorial group." : "يرجى تحديد مجموعة دراسية واحدة على الأقل.", "danger");
            return;
        }

        const btn = document.getElementById("btn-submit-perm-action");
        const origHtml = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> <span>${isEn ? "Issuing Authorization..." : "جاري اعتماد التفويض..."}</span>`;

        try {
            await grantTAPermission(course.id, {
                taUid, taName, module, action, scopeType, groupIds, gradeColumnIds, studentIds, durationHours
            }, currentDoc);

            if (window.AppState?.taPermsCache) {
                delete window.AppState.taPermsCache[course.id];
            }

            permModal.classList.add("d-none");
            notifyMgmt(isEn ? `Authorization officially granted to ${taName}.` : `تم اعتماد وتفعيل التفويض الرسمي لـ ${taName}.`, "success");
            await refreshDelegatedPermissionsTable();
        } catch (err) {
            notifyMgmt("Error: " + err.message, "danger");
        } finally {
            btn.disabled = false;
            btn.innerHTML = origHtml;
        }
    });

    // فلترة الجدول بكروت الإحصائيات
    container.querySelectorAll(".filter-card-warn").forEach(card => {
        card.addEventListener("click", () => {
            const filter = card.dataset.filter;
            const rows = container.querySelectorAll("#table-warnings-roster tbody tr");
            rows.forEach(tr => {
                const st = tr.dataset.state;
                if (filter === "ALL") tr.style.display = "";
                else if (filter === "WARN1_REQ") tr.style.display = (st === "FIRST_WARNING_REQUIRED") ? "" : "none";
                else if (filter === "WARN2_REQ") tr.style.display = (st === "SECOND_WARNING_REQUIRED") ? "" : "none";
                else if (filter === "FINAL_REQ") tr.style.display = (st === "FINAL_WARNING_REQUIRED") ? "" : "none";
            });
        });
    });

    // معالج تسليم الإنذار
    let pendingIssuance = null;
    const confirmModal = document.getElementById("modal-confirm-warning-issuance");
    const confirmBody = document.getElementById("confirm-warn-modal-body");

    container.querySelectorAll(".btn-issue-warning").forEach(btn => {
        btn.addEventListener("click", () => {
            const sid = btn.dataset.sid;
            const sname = btn.dataset.sname;
            const wtype = btn.dataset.type;
            const rItem = evaluatedRoster.find(r => String(r.student.studentId) === String(sid));
            if (!rItem) return;

            pendingIssuance = { student: rItem.student, warningType: wtype, currentItem: rItem };

            confirmBody.innerHTML = `
                <div style="background:#F8FAFC; border:1px solid var(--border-color); padding:10px; border-radius:8px; margin-bottom:10px;">
                    <div><strong>Student:</strong> ${escapeHtml(sname)} (${sid})</div>
                    <div><strong>Course:</strong> ${escapeHtml(course.courseName)} (${course.courseCode})</div>
                    <div><strong>Action:</strong> <b style="color:#DC2626;">${wtype.replace("_", " ")}</b></div>
                    <div><strong>Current Total Absences (Baseline):</strong> ${rItem.totalAbsences}</div>
                </div>
                <p style="color:#B45309; font-weight:700; margin:0; font-size:12px;">
                    ⚠️ ${isEn 
                        ? `Once issued, a permanent baseline of (${rItem.totalAbsences}) absences is locked. The student will only trigger the next stage after (+2) NEW absences that occur after this timestamp.` 
                        : `بمجرد التسليم، يتم تثبيت (${rItem.totalAbsences}) غيابات كنقطة أساس (Baseline). ولن يدخل الطالب في المرحلة التالية إلا بعد (+2) غياب جديد يحدث بعد هذه اللحظة.`}
                </p>
            `;
            confirmModal.classList.remove("d-none");
        });
    });

    document.getElementById("btn-close-confirm-warn-modal")?.addEventListener("click", () => confirmModal.classList.add("d-none"));
    document.getElementById("btn-cancel-warn-issuance")?.addEventListener("click", () => confirmModal.classList.add("d-none"));

    document.getElementById("btn-execute-warn-issuance")?.addEventListener("click", async () => {
        if (!pendingIssuance) return;
        const btn = document.getElementById("btn-execute-warn-issuance");
        btn.disabled = true;
        btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Processing...`;

        const warningPayload = {
            studentId: pendingIssuance.student.studentId,
            studentName: pendingIssuance.student.name,
            courseId: course.id,
            courseName: course.courseName,
            courseCode: course.courseCode,
            warningType: pendingIssuance.warningType,
            absenceBaseline: pendingIssuance.currentItem.totalAbsences,
            postWarningAbsences: 0,
            issuedBy: currentDoc.name || currentDoc.email || "Faculty",
            issuerRole: currentDoc.role || "doctor",
            issuedAtDate: new Date().toLocaleDateString("ar-EG"),
            semester: CONFIG.semester.name
        };

        const auditPayload = {
            action: `SERVE_${pendingIssuance.warningType}`,
            performedBy: currentDoc.name || currentDoc.email,
            performedByUid: currentDoc.uid || "",
            role: currentDoc.role || "doctor",
            studentId: pendingIssuance.student.studentId,
            courseId: course.id
        };

        try {
            await issueAttendanceWarningRecord(warningPayload, auditPayload);
            confirmModal.classList.add("d-none");
            alert(isEn ? "Warning officially served and baseline locked! (+2 counter started)" : "تم تسليم الإنذار وتثبيت نقطة التصفير! بدأ عد (+2) غياب لاحق.");
            await renderWarningsTab(course);
        } catch (err) {
            alert("Error: " + err.message);
        } finally {
            btn.disabled = false;
        }
    });

    // معالج فتح الملف التأديبي
    const dossierModal = document.getElementById("modal-student-dossier");
    const dossierBody = document.getElementById("dossier-modal-body");

    container.querySelectorAll(".btn-open-dossier").forEach(btn => {
        btn.addEventListener("click", () => {
            const sid = btn.dataset.sid;
            const rItem = evaluatedRoster.find(r => String(r.student.studentId) === String(sid));
            if (!rItem) return;

            const warnings = rItem.issuedWarnings;

            let timelineHtml = "";
            if (warnings.length === 0) {
                timelineHtml = `
                    <div style="text-align:center; padding:2rem; background:#F8FAFC; border-radius:8px; border:1px dashed var(--border-color);">
                        <i class="fa-solid fa-shield-check" style="font-size:2rem; color:#16A34A; margin-bottom:8px;"></i>
                        <p style="margin:0; font-weight:700;">${isEn ? "No official warnings have been served to this student yet." : "لم يتم تسليم أي إنذارات رسمية لهذا الطالب حتى الآن."}</p>
                        <small style="color:var(--text-muted);">Current Absences: ${rItem.totalAbsences}</small>
                    </div>
                `;
            } else {
                timelineHtml = `
                    <div style="display:flex; flex-direction:column; gap:12px;">
                        ${warnings.map((w, idx) => {
                            const dateStr = w.issuedAtDate || (w.issuedAt?.toDate ? w.issuedAt.toDate().toLocaleString() : new Date().toLocaleString());
                            const isFinal = w.warningType === "FINAL_WARNING";
                            const isSecond = w.warningType === "SECOND_WARNING";
                            const borderCol = isFinal ? "#DC2626" : (isSecond ? "#EA580C" : "#F59E0B");

                            return `
                                <div style="border:1.5px solid #CBD5E1; border-inline-start:6px solid ${borderCol}; border-radius:8px; padding:12px; background:#fff;">
                                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                                        <strong style="font-size:1.05rem; color:#7A0C16;">
                                            #${idx + 1}${w.warningType.replace("_", " ")}
                                        </strong>
                                        <button type="button" class="btn btn-sm btn-print-single-warn" data-wtype="${w.warningType}" style="background:#7A0C16; color:#fff; border:none; padding:4px 10px; border-radius:4px; font-weight:700; cursor:pointer;">
                                            <i class="fa-solid fa-print"></i> ${isEn ? "Print Formal Notice" : "طباعة الوثيقة الرسمية"}
                                        </button>
                                    </div>
                                    <div style="font-size:12px; color:var(--text-main); margin-bottom:4px;">
Served by: <b>${escapeHtml(w.issuedBy)}</b> (${w.issuerRole.toUpperCase()}) | Date: <b>${dateStr}</b> | Baseline at issue: <b>${w.absenceBaseline}</b>
                                    </div>
                                </div>
                            `;
                        }).join("")}
                    </div>
                `;
            }

            dossierBody.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; background:#F8FAFC; padding:10px 14px; border-radius:8px; margin-bottom:14px; border:1px solid var(--border-color);">
                    <div>
                        <h4 style="margin:0; font-size:1.1rem; color:var(--muc-primary);">${escapeHtml(rItem.student.name)}</h4>
                        <span style="font-size:12px; color:var(--text-muted); font-family:monospace;">Academic ID: ${rItem.student.studentId}</span>
                    </div>
                    <span class="badge ${rItem.badgeClass}" style="font-size:12px; padding:6px 12px;">${rItem.badgeText}</span>
                </div>

                <h5 style="margin:0 0 10px; font-weight:800; color:var(--text-main);"><i class="fa-solid fa-clock-rotate-left"></i> ${isEn ? "Disciplinary Timeline & Official Documents:" : "التسلسل الزمني للإنذارات والوثائق المعتمدة:"}</h5>
                ${timelineHtml}
            `;

            dossierBody.querySelectorAll(".btn-print-single-warn").forEach(pBtn => {
                pBtn.onclick = () => {
                    const wType = pBtn.dataset.wtype;
                    printOfficialDisciplinaryLetter(rItem.student, course, wType, warnings);
                };
            });

            dossierModal.classList.remove("d-none");
        });
    });

    document.getElementById("btn-close-dossier-modal")?.addEventListener("click", () => dossierModal.classList.add("d-none"));
}

export function printOfficialDisciplinaryLetter(student, course, targetWarningType, allIssuedWarnings = []) {
    let printContainer = document.getElementById("official-warning-print-view");
    if (!printContainer) {
        printContainer = document.createElement("div");
        printContainer.id = "official-warning-print-view";
        document.body.appendChild(printContainer);
    }

    const warn1 = allIssuedWarnings.find(w => w.warningType === "FIRST_WARNING");
    const warn2 = allIssuedWarnings.find(w => w.warningType === "SECOND_WARNING");

    const warn1Date = warn1?.issuedAtDate || (warn1?.issuedAt?.seconds ? new Date(warn1.issuedAt.seconds * 1000).toLocaleDateString("ar-EG") : "....................");
    const warn2Date = warn2?.issuedAtDate || (warn2?.issuedAt?.seconds ? new Date(warn2.issuedAt.seconds * 1000).toLocaleDateString("ar-EG") : "....................");

    let docTitle = "إنذار غياب أول";
    let pctNotice = "15%";
    let absenceCount = 2; // أسبوعان غياب
    let footnote = "";

    if (targetWarningType === "SECOND_WARNING") {
        docTitle = "إنذار غياب ثانٍ";
        pctNotice = "20%";
        absenceCount = 3; // 3 أسابيع غياب
        footnote = `<div style="font-size:12px; font-weight:700; margin-top:20px; text-align:right;">*مرفق صورة من إنذار الغياب الأول بتاريخ ${warn1Date}</div>`;
    } else if (targetWarningType === "FINAL_WARNING") {
        docTitle = "سحب إجباري من مقرر دراسي";
        pctNotice = "25%";
        absenceCount = 4; // 4 أسابيع غياب (سحب وحرمان نهائي)
        footnote = `<div style="font-size:12px; font-weight:700; margin-top:20px; text-align:right;">*مرفق: 1- صورة من إنذار الغياب الأول بتاريخ ${warn1Date} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; 2- صورة من إنذار الغياب الثاني بتاريخ ${warn2Date}</div>`;
    }

    const legalParagraph = `الطالب المدرج إسمه أسفله تجاوز نسبة ${pctNotice} غياب من إجمالي حضور المادة.`;
    const todayDate = new Date().toLocaleDateString("ar-EG");

    // اسم أستاذ المقرر ديناميكي 100% حسب الدكتور المسجل للمادة في النظام (بدون أي تثبيت يدوي)
    const currentDoc = window.AppState?.currentDoctor || {};
    const instructorName = course.doctorName || currentDoc.name || currentDoc.email || "أستاذ المادة";

    // تنظيف اسم المقرر من عبارات (محاضرة 1 أو محاضرة 2) واعتماد كود CSE212
    let displayCourseName = String(course.courseName || "Praxis Programming").replace(/\s*[-–—]?\s*(محاضرة|Lecture|Lec)\s*[12]/gi, "").trim();
    let displayCourseCode = course.courseCode || "CSE212";
    if (String(displayCourseCode).toLowerCase().includes("praxis") || String(course.id || "").toLowerCase().includes("praxis")) {
        displayCourseCode = "CSE212";
    }

    printContainer.innerHTML = `
        <style>
            @media print {
                body > *:not(#official-warning-print-view) { display: none !important; }
                #official-warning-print-view { display: block !important; position: absolute; left: 0; top: 0; width: 100%; }
            }
        </style>
        <div class="notranslate" translate="no" style="width:100%; max-width:850px; margin:0 auto; padding:25px; font-family:'Cairo', 'Arial', sans-serif; direction:rtl; color:#000; background:#fff;">
            
            <!-- الهيدر الرسمي المزدوج: الهندسة يمين والجامعة شمال -->
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; direction:rtl;">
                <div style="border:1.5px solid #000; padding:4px 10px; display:inline-flex; align-items:center; gap:10px; direction:ltr;">
                    <img src="Engineering.png" alt="Engineering Logo" style="height:46px; object-fit:contain;">
                    <div style="text-align:left; font-family:sans-serif; line-height:1.15; color:#1E293B;">
                        <span style="font-size:10px; font-weight:700; display:block; letter-spacing:0.5px;">FACULTY OF</span>
                        <strong style="font-size:13.5px; font-weight:900; display:block; letter-spacing:0.5px;">ENGINEERING</strong>
                    </div>
                </div>

                <div style="border:1.5px solid #000; padding:4px 10px; display:inline-flex; align-items:center; gap:10px; direction:ltr;">
                    <img src="./assets/images/MUC.png" alt="MUC Logo" style="height:46px; object-fit:contain;">
                    <div style="text-align:left; font-family:'Times New Roman', serif; line-height:1.05; color:#7A0C16;">
                        <span style="font-size:11px; font-weight:700; letter-spacing:1px; display:block;">MAY</span>
                        <strong style="font-size:14px; font-weight:900; display:block;">UNIVERSITY</strong>
                        <span style="font-size:9.5px; font-weight:700; letter-spacing:1px; display:block;">IN CAIRO</span>
                    </div>
                </div>
            </div>

            <!-- خط فاصل مزدوج -->
            <div style="border-top:2px solid #000; border-bottom:1px solid #000; height:3px; margin-bottom:20px;"></div>

            <!-- عنوان الإنذار -->
            <div style="text-align:center; margin-bottom:22px;">
                <h2 style="display:inline-block; font-size:23px; font-weight:900; margin:0; border-bottom:2px solid #000; padding-bottom:3px; letter-spacing:0.5px;">
                    ${docTitle}
                </h2>
            </div>

            <!-- بيانات البرنامج والمقرر -->
            <div style="margin-bottom:18px; line-height:2; font-size:14px; font-weight:800; text-align:right;">
                <div>البرنامج : &nbsp; <span style="font-weight:700;">${course.department || "هندسة الحاسب"}</span></div>
                <div>المقرر : &nbsp; <span style="font-weight:700;">${displayCourseName}</span></div>
                <div>كود المقرر : &nbsp; <span style="font-weight:700; font-family:monospace;">${displayCourseCode}</span></div>
                <div>الفصل الدراسي : &nbsp; <span style="font-weight:700;">${course.semester || (CONFIG?.semester?.name) || 'الفصل الدراسي الأول 2026/2027'}</span></div>
                <div>التاريخ : &nbsp; <span style="font-weight:700;">${todayDate}</span></div>
            </div>

            <!-- صيغة القرار الأكاديمي -->
            <p style="font-size:14px; line-height:1.8; text-align:justify; margin-bottom:16px; font-weight:700;">
                ${legalParagraph}
            </p>

            <!-- جدول الطالب -->
            <table style="width:100%; border-collapse:collapse; margin-bottom:22px; text-align:center; font-size:13px; border:1.5px solid #000;">
                <thead>
                    <tr style="background:#f8fafc;">
                        <th style="border:1px solid #000; padding:8px 4px; width:45px;">م</th>
                        <th style="border:1px solid #000; padding:8px;">إسم الطالب</th>
                        <th style="border:1px solid #000; padding:8px; width:140px;">كود الطالب</th>
                        <th style="border:1px solid #000; padding:8px; width:120px;">عدد مرات الغياب</th>
                        <th style="border:1px solid #000; padding:8px; width:100px;">نسبة الغياب</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td style="border:1px solid #000; padding:8px;">1</td>
                        <td style="border:1px solid #000; padding:8px; font-weight:800;">${student.name}</td>
                        <td style="border:1px solid #000; padding:8px; font-family:monospace; font-weight:800;">${student.studentId}</td>
                        <td style="border:1px solid #000; padding:8px; font-weight:800;">${absenceCount}</td>
                        <td style="border:1px solid #000; padding:8px; font-weight:800;">${pctNotice}</td>
                    </tr>
                </tbody>
            </table>

            <!-- البند القانوني الإجباري الصادر عن المجلس الأعلى للجامعات -->
            <p style="font-size:13.5px; line-height:1.85; text-align:justify; margin-bottom:24px; font-weight:600;">
                علماً بأنه طبقاً لقواعد و قرارات المجلس الأعلي للجامعات و اللائحة الأكاديمية للكلية المعتمدة من المجلس الأعلي للجامعات فإن الطالب الذي يتجاوز نسبة غيابه 25 % من إجمالي حضور المادة يتم سحب إجباري لهذه المادة من المواد المسجل بها الطالب في هذا الترم و يحرم من دخول الامتحان النهائي للمادة ويعتبر راسباً في هذه المادة بتقدير (F).
            </p>

            <!-- التوقيعات -->
            <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-top:35px; text-align:center; font-size:13.5px; font-weight:800;">
                <div style="width:30%;">
                    <div>أستاذ المادة</div>
                    <div style="margin-top:28px; font-weight:700;">${instructorName}</div>
                </div>
                <div style="width:30%;">
                    <div>منسق البرنامج</div>
                    <div style="margin-top:28px;">...........................</div>
                </div>
                <div style="width:30%;">
                    <div>عميد الكلية</div>
                    <div style="margin-top:28px; font-weight:800;">أ.د/ محمد عبد السلام</div>
                </div>
            </div>

            ${footnote}

            <div style="margin-top:35px; border-top:1px solid #94A3B8; padding-top:6px; text-align:center; font-size:10px; color:#64748B; direction:ltr;">
                Faculty of Engineering, May University in Cairo, Block 39-38, Autostrad Road, 15th of May City, Cairo<br>
                كلية الهندسة جامعة مايو بالقاهرة, ق 38-39 طريق الأوتوستراد مدينة 15 مايو, القاهرة
            </div>
        </div>
    `;

const imgs = Array.from(printContainer.querySelectorAll("img"));
    Promise.all(imgs.map(img => {
        if (img.complete && img.naturalHeight !== 0) {
            return img.decode ? img.decode().catch(() => {}) : Promise.resolve();
        }
        return new Promise(resolve => {
            img.onload = () => {
                if (img.decode) img.decode().then(resolve).catch(resolve);
                else resolve();
            };
            img.onerror = resolve;
        });
    })).then(() => {
        setTimeout(() => {
            window.print();
        }, 120);
    });
}
window.printOfficialDisciplinaryLetter = printOfficialDisciplinaryLetter;
