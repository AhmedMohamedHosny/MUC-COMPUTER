/*
 * MUC Attendance Management System
 * Master Course Onboarding & Lifecycle Wizard (Full-Page Engine)
 * May University in Cairo (جامعة مايو بالقاهرة)
 */

import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { 
    getFirestore, 
    doc, 
    setDoc, 
    getDocs, 
    collection, 
    query, 
    where, 
    writeBatch, 
    serverTimestamp,
    arrayUnion 
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { 
    getAuth, 
    createUserWithEmailAndPassword, 
    signOut 
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { CONFIG } from "./config.js";

const defaultApp = getApps().find(a => a.name === "[DEFAULT]") || initializeApp(CONFIG.firebaseConfig);
const db = getFirestore(defaultApp);

const secApp = getApps().find(a => a.name === "WizardSecAuthApp") || initializeApp(CONFIG.firebaseConfig, "WizardSecAuthApp");
const secAuth = getAuth(secApp);

function isEn() {
    return (localStorage.getItem("muc_lang") || "en") === "en";
}

function generateRandomPassword() {
    return `Muc#${Math.floor(100000 + Math.random() * 900000)}`;
}
// نافذة تنبيه أنيقة مخصصة لجامعة مايو تمنع ظهور اسم الموقع بالكامل
function showWizardToast(message, isError = true) {
    let toast = document.getElementById("wizard-toast-box");
    if (!toast) {
        toast = document.createElement("div");
        toast.id = "wizard-toast-box";
        toast.style.cssText = "position:fixed; top:25px; left:50%; transform:translateX(-50%); z-index:10000000; padding:12px 24px; border-radius:8px; font-weight:800; font-size:13.5px; box-shadow:0 10px 25px rgba(0,0,0,0.25); display:flex; align-items:center; gap:8px; transition:all 0.3s ease;";
        document.body.appendChild(toast);
    }
    toast.style.background = isError ? "#DC2626" : "#16A34A";
    toast.style.color = "#FFFFFF";
    toast.innerHTML = `<i class="fa-solid ${isError ? 'fa-triangle-exclamation' : 'fa-circle-check'}"></i> <span>${message}</span>`;
    toast.style.opacity = "1";
    toast.style.display = "flex";
    clearTimeout(window._wizardToastTimer);
    window._wizardToastTimer = setTimeout(() => {
        toast.style.opacity = "0";
        setTimeout(() => { toast.style.display = "none"; }, 300);
    }, 3200);
}
// نافذة عرض ونسخ بيانات الدخول المؤقتة للمعيد لمرة واحدة فقط
function showTACredentialsModal(taList, onDone) {
    let modal = document.getElementById("wizard-ta-credentials-modal");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "wizard-ta-credentials-modal";
        modal.style.cssText = "position:fixed; inset:0; background:rgba(15,23,42,0.85); z-index:10000005; display:flex; align-items:center; justify-content:center; padding:1.2rem; backdrop-filter:blur(5px);";
        document.body.appendChild(modal);
    }

    const en = isEn();
    const copyPayload = taList.map(t => `جامعة مايو بالقاهرة | MUC Attendance\nحساب المعيد: ${t.name}\nالبريد: ${t.email}\nكلمة المرور المؤقتة: ${t.password}\n(يرجى تسجيل الدخول وتعيين كلمة مرورك الخاصة)`).join("\n\n---\n\n");

    modal.innerHTML = `
        <div style="background:#fff; border-radius:14px; width:100%; max-width:520px; padding:1.6rem; border:2px solid var(--muc-accent); box-shadow:0 20px 45px rgba(0,0,0,0.4);">
            <div style="text-align:center; margin-bottom:14px;">
                <div style="width:52px; height:52px; border-radius:50%; background:#FEF3C7; color:#B45309; display:flex; align-items:center; justify-content:center; margin:0 auto 8px; font-size:1.6rem;">
                    <i class="fa-solid fa-key"></i>
                </div>
                <h3 style="margin:0; font-size:1.2rem; font-weight:800; color:var(--muc-primary);">${en ? "New TA Temporary Credentials" : "بيانات حسابات المعيدين المؤقتة"}</h3>
                <p style="margin:4px 0 0; font-size:12px; color:var(--text-sub); line-height:1.5;">
                    ${en 
                        ? "⚠️ These credentials will NOT be saved in the database. Please copy and send them to the TAs now via WhatsApp."
                        : "⚠️ كلمات المرور هذه مؤقتة ولن تُحفظ نهائياً في قاعدة البيانات. انسخ البيانات وأرسلها للمعيدين الآن (واتساب)."}
                </p>
            </div>

            <div style="display:flex; flex-direction:column; gap:10px; max-height:260px; overflow-y:auto; margin-bottom:16px;">
                ${taList.map(t => `
                    <div style="background:#F8FAFC; border:1px solid #CBD5E1; border-radius:8px; padding:10px 12px; font-size:12.5px;">
                        <div><strong>${en ? "Name:" : "المعيد:"}</strong> ${t.name}</div>
                        <div><strong>${en ? "Email:" : "البريد:"}</strong> <span style="font-family:monospace; color:#1E3A8A;">${t.email}</span></div>
                        <div style="display:flex; align-items:center; justify-content:space-between; margin-top:4px;">
                            <span><strong>${en ? "Temp Password:" : "الباسوورد المؤقت:"}</strong> <b style="font-family:monospace; color:#B45309; background:#FEF3C7; padding:2px 6px; border-radius:4px;">${t.password}</b></span>
                        </div>
                    </div>
                `).join("")}
            </div>

            <div style="display:flex; gap:10px;">
                <button type="button" id="btn-copy-ta-creds" class="btn btn-secondary" style="flex:1; font-weight:800; background:#F1F5F9; color:#0F172A; border:1px solid #CBD5E1;">
                    <i class="fa-solid fa-copy"></i> ${en ? "Copy Credentials" : "نسخ البيانات"}
                </button>
                <button type="button" id="btn-done-ta-creds" class="btn btn-primary" style="flex:1.2; font-weight:800; background:var(--muc-primary);">
                    <i class="fa-solid fa-check"></i> ${en ? "Done & Continue" : "تم الإرسال والمتابعة"}
                </button>
            </div>
        </div>
    `;

    modal.style.display = "flex";

    document.getElementById("btn-copy-ta-creds").onclick = () => {
        navigator.clipboard.writeText(copyPayload).then(() => {
            const btn = document.getElementById("btn-copy-ta-creds");
            btn.innerHTML = `<i class="fa-solid fa-check-double" style="color:#16A34A;"></i> ${en ? "Copied!" : "تم النسخ بنجاح!"}`;
            setTimeout(() => { btn.innerHTML = `<i class="fa-solid fa-copy"></i> ${en ? "Copy Credentials" : "نسخ البيانات"}`; }, 2500);
        });
    };

    document.getElementById("btn-done-ta-creds").onclick = () => {
        modal.style.display = "none";
        if (onDone) onDone();
    };
}
// نافذة تأكيد منبثقة أنيقة ومخصصة (Yes / No) تمنع ظهور رابط المتصفح
function showWizardConfirmDialog(title, message, confirmText, cancelText) {
    return new Promise((resolve) => {
        let modal = document.getElementById("wizard-confirm-dialog-modal");
        if (!modal) {
            modal = document.createElement("div");
            modal.id = "wizard-confirm-dialog-modal";
            modal.style.cssText = "position:fixed; inset:0; background:rgba(15,23,42,0.8); z-index:10000002; display:flex; align-items:center; justify-content:center; padding:1rem; backdrop-filter:blur(3px);";
            document.body.appendChild(modal);
        }

        modal.innerHTML = `
            <div style="background:#fff; border-radius:12px; width:100%; max-width:440px; padding:1.5rem; border:2px solid var(--muc-primary); text-align:center; box-shadow:0 15px 35px rgba(0,0,0,0.3);">
                <div style="width:50px; height:50px; border-radius:50%; background:#FEF3C7; color:#B45309; display:flex; align-items:center; justify-content:center; margin:0 auto 12px; font-size:1.6rem;">
                    <i class="fa-solid fa-triangle-exclamation"></i>
                </div>
                <h4 style="margin:0 0 8px; font-size:1.15rem; font-weight:800; color:var(--text-main);">${title}</h4>
                <p style="margin:0 0 18px; font-size:13px; color:var(--text-sub); line-height:1.6;">${message}</p>
                <div style="display:flex; gap:10px; justify-content:center;">
                    <button type="button" id="btn-w-dialog-cancel" class="btn btn-secondary" style="font-weight:700; padding:6px 18px; min-width:90px;">${cancelText}</button>
                    <button type="button" id="btn-w-dialog-confirm" class="btn btn-primary" style="font-weight:800; background:var(--muc-primary); padding:6px 20px; min-width:110px;">${confirmText}</button>
                </div>
            </div>
        `;
        modal.style.display = "flex";

        document.getElementById("btn-w-dialog-confirm").onclick = () => {
            modal.style.display = "none";
            resolve(true);
        };
        document.getElementById("btn-w-dialog-cancel").onclick = () => {
            modal.style.display = "none";
            resolve(false);
        };
    });
}
function autoFormatRoom(value) {
    if (!value) return "";
    let clean = String(value).trim().toUpperCase();
    clean = clean.replace(/^A\s*/i, "").replace(/\s*A$/i, "").replace(/^LECTURE ROOM\s*/i, "").trim();
    return clean ? `${clean} A` : "";
}

const format12h = (t) => {
    if (!t) return "--:--";
    let [h, m] = t.split(":").map(Number);
    const p = isEn() ? (h >= 12 ? "PM" : "AM") : (h >= 12 ? "م" : "ص");
    h = h % 12 || 12;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")} ${p}`;
};

// حالة المعالج المركزية الشاملة
const WizardState = {
    currentStep: 1,
    existingTAs: [],
    data: {
        courseName: "",
        courseCode: "",
        academicYear: "1",
        department: "هندسة الحاسب",
        nature: "practical", // theory | practical
        room: "108 A",
        day: "الإثنين",
        startTime: "09:00",
        endTime: "10:50",
        groups: ["Comp 1", "Comp 2"],
        autoEnrollCohort: true,
        selectedStudentGroup: "Comp 1",
        groupStudents: {}, // groupName -> Array of { studentId, name }
        taAssignments: {}, // groupName -> { taMode, taId, taEmail, taName, taPassword, secDay, secStart, secEnd, secRoom, labDay, labStart, labEnd, labRoom }
        grading: {
            quizCount: 3,
            quizWeight: 10,
            assignCount: 3,
            assignWeight: 10,
            midtermWeight: 15,
            labExamWeight: 15,
            labPartWeight: 10,
            attendWeight: 0,
            finalWeight: 40
        }
    }
};

export async function openCourseWizard() {
    WizardState.currentStep = 1;
    
    // تحميل قائمة المعيدين المسجلين مسبقاً
try {
        const snap = await getDocs(query(collection(db, "doctors"), where("role", "==", "ta")));
        const rawList = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        const seen = new Set();
        WizardState.existingTAs = [];
        
        rawList.forEach(t => {
            const emailKey = (t.email || t.id).toLowerCase().trim();
            if (!seen.has(emailKey)) {
                seen.add(emailKey);
                // إزالة Eng المكررة وتنظيف الاسم تماماً
                const cleanName = (t.name || "TA").replace(/^(Eng\.?\s*)+/i, "").trim();
                WizardState.existingTAs.push({ ...t, name: `Eng. ${cleanName}` });
            }
        });
    } catch (e) {
        WizardState.existingTAs = [];
    }

    renderWizardPage();
}
window.openCourseWizard = openCourseWizard;

function renderWizardPage() {
    let container = document.getElementById("muc-course-wizard-fullscreen");
    if (!container) {
        container = document.createElement("div");
        container.id = "muc-course-wizard-fullscreen";
        // واجهة Full Page كاملة الشاشة
        container.style.cssText = "position:fixed; inset:0; width:100vw; height:100vh; background:var(--bg-base, #F8FAFC); z-index:999999; display:flex; flex-direction:column; overflow:hidden;";
        document.body.appendChild(container);
    }

    const en = isEn();
    const s = WizardState.currentStep;

    const stepsTitles = en 
        ? ["Course Profile", "Groups & Cohort", "Teaching Assistants", "Grading Scheme", "Review & Launch"]
        : ["بيانات المقرر والمحاضرة", "المجموعات والطلاب", "هيئة المعيدين والسكاشن", "توزيع الدرجات", "المراجعة والاعتماد"];

    container.innerHTML = `
        <!-- الهيدر الأكاديمي الرئيسي لجامعة مايو -->
        <header style="background:var(--muc-primary, #7A0C16); color:#fff; padding:0.9rem 2rem; border-bottom:3.5px solid var(--muc-accent, #C59B27); display:flex; justify-content:space-between; align-items:center; flex-shrink:0;">
            <div style="display:flex; align-items:center; gap:12px;">
                <div style="width:40px; height:40px; border-radius:8px; background:rgba(255,255,255,0.12); display:flex; align-items:center; justify-content:center; color:var(--muc-accent, #C59B27); font-size:1.35rem;">
                    <i class="fa-solid fa-graduation-cap"></i>
                </div>
                <div>
                    <h2 style="margin:0; font-size:1.15rem; font-weight:800; letter-spacing:0.3px;">
                        ${en ? "Course Onboarding & Master Setup Wizard" : "معالج إنشاء وتكوين المقرر الدراسي الماستر"}
                    </h2>
                    <span style="font-size:11.5px; opacity:0.85;">
                        ${en ? "May University in Cairo — Faculty of Engineering" : "جامعة مايو بالقاهرة — كلية الهندسة"}
                    </span>
                </div>
            </div>

            <div style="display:flex; align-items:center; gap:10px;">
                <button type="button" id="btn-wizard-exit-top" class="btn btn-sm" style="background:rgba(255,255,255,0.15); color:#fff; border:1px solid rgba(255,255,255,0.3); font-weight:700; padding:5px 12px; border-radius:6px; cursor:pointer;">
                    <i class="fa-solid fa-xmark"></i> ${en ? "Exit Setup" : "خروج وإلغاء"}
                </button>
            </div>
        </header>

        <!-- شريط التقدم بين الخطوات الـ 5 -->
        <div style="background:var(--bg-card, #fff); border-bottom:1px solid var(--border-color, #CBD5E1); padding:0.85rem 2.5rem; flex-shrink:0;">
            <div style="max-width:980px; margin:0 auto; display:flex; justify-content:space-between; align-items:center; position:relative;">
                ${stepsTitles.map((title, idx) => {
                    const stepNum = idx + 1;
                    const isDone = s > stepNum;
                    const isCurrent = s === stepNum;
                    const circleBg = isCurrent ? "var(--muc-primary, #7A0C16)" : (isDone ? "#16A34A" : "var(--bg-table-header, #E2E8F0)");
                    const circleCol = (isCurrent || isDone) ? "#fff" : "var(--text-sub, #64748B)";
                    return `
                        <div style="display:flex; align-items:center; gap:8px; z-index:2;">
                            <div style="width:32px; height:32px; border-radius:50%; background:${circleBg}; color:${circleCol}; display:flex; align-items:center; justify-content:center; font-weight:800; font-size:13px; box-shadow:0 2px 6px rgba(0,0,0,0.1);">
                                ${isDone ? '<i class="fa-solid fa-check"></i>' : stepNum}
                            </div>
                            <span style="font-size:12.5px; font-weight:${isCurrent ? '800' : '600'}; color:${isCurrent ? 'var(--muc-primary, #7A0C16)' : 'var(--text-main, #1E293B)'};">
                                ${title}
                            </span>
                        </div>
                    `;
                }).join("")}
            </div>
        </div>

        <!-- مساحة النموذج الكاملة للشاشة -->
        <main style="flex:1; overflow-y:auto; padding:1.8rem 2rem;">
            <div style="max-width:980px; margin:0 auto; background:var(--bg-card, #fff); border:1px solid var(--border-color, #CBD5E1); border-radius:12px; padding:2rem; box-shadow:0 4px 16px rgba(0,0,0,0.03);">
                ${renderStepContent(s, en)}
            </div>
        </main>

        <!-- الفوتر وشريط التنقل الثابت بالأسفل -->
        <footer style="background:var(--bg-card, #fff); border-top:1.5px solid var(--border-color, #CBD5E1); padding:0.9rem 2.5rem; display:flex; justify-content:space-between; align-items:center; flex-shrink:0;">
            <button type="button" id="btn-wizard-prev" class="btn btn-secondary" style="font-weight:700; padding:0.55rem 1.4rem; ${s === 1 ? 'visibility:hidden;' : ''}">
                <i class="fa-solid fa-arrow-right"></i> ${en ? "Previous" : "السابق"}
            </button>
            
            <div style="display:flex; gap:12px; align-items:center;">
                <button type="button" id="btn-wizard-cancel" class="btn btn-secondary" style="font-weight:700; padding:0.55rem 1.2rem;">
                    ${en ? "Cancel" : "إلغاء"}
                </button>
                ${s < 5 ? `
                    <button type="button" id="btn-wizard-next" class="btn btn-primary" style="font-weight:800; background:var(--muc-primary, #7A0C16); padding:0.55rem 1.8rem;">
                        ${en ? "Next Step" : "الخطوة التالية"} <i class="fa-solid fa-arrow-left"></i>
                    </button>
                ` : `
                    <button type="button" id="btn-wizard-finish" class="btn btn-success" style="font-weight:900; background:#16A34A; color:#fff; border:none; padding:0.65rem 2.2rem; font-size:14px; border-radius:6px; cursor:pointer;">
                        <i class="fa-solid fa-cloud-arrow-up"></i> ${en ? "Launch & Save Course" : "اعتماد وإطلاق المقرر رسمياً"}
                    </button>
                `}
            </div>
        </footer>
    `;

    bindWizardEvents();
}

function renderStepContent(step, en) {
    const d = WizardState.data;

    if (step === 1) {
        return `
            <div style="display:flex; flex-direction:column; gap:16px;">
                <div style="border-bottom:1.5px solid var(--border-color); padding-bottom:8px;">
                    <h3 style="margin:0; font-size:1.2rem; font-weight:800; color:var(--muc-primary);">
                        <i class="fa-solid fa-book-bookmark"></i> ${en ? "1. Course Identity & Doctor's Lecture" : "1. هوية المقرر ومحاضرة عضو هيئة التدريس"}
                    </h3>
                    <p style="margin:3px 0 0; font-size:12.5px; color:var(--text-sub);">
                        ${en ? "Specify academic course metadata and configure doctor lecture room and time." : "حدد بيانات المقرر الأكاديمية وموعد وقاعة محاضرة أستاذ المقرر."}
                    </p>
                </div>

                <div style="display:grid; grid-template-columns:1.6fr 1fr; gap:16px;">
                    <div>
                        <label style="font-size:13px; font-weight:700; display:block; margin-bottom:5px;">${en ? "Course Name *" : "اسم المقرر الدراسي *"}</label>
                        <input type="text" id="w-cname" class="form-control" value="${d.courseName}" placeholder="${en ? 'e.g. Praxis Programming' : 'مثال: برمجة تطبيقية (Praxis Programming)'}" required style="font-weight:700; font-size:14px;">
                    </div>
                    <div>
                        <label style="font-size:13px; font-weight:700; display:block; margin-bottom:5px;">${en ? "Course Code (e.g. CS50) *" : "كود المقرر (مثل CS50 أو PRAXIS-L1) *"}</label>
                        <input type="text" id="w-ccode" class="form-control" value="${d.courseCode}" placeholder="CS50" required style="font-weight:800; font-family:monospace; font-size:14px; text-transform:uppercase;">
                    </div>
                </div>

                <div style="display:grid; grid-template-columns:1fr 1fr 1.3fr; gap:16px;">
                    <div>
                        <label style="font-size:13px; font-weight:700; display:block; margin-bottom:5px;">${en ? "Academic Level *" : "الفرقة الدراسية *"}</label>
                        <select id="w-cyear" class="form-control" style="font-weight:700;">
                            <option value="1" ${d.academicYear === "1" ? "selected" : ""}>${en ? "Level 1" : "الفرقة الأولى"}</option>
                            <option value="2" ${d.academicYear === "2" ? "selected" : ""}>${en ? "Level 2" : "الفرقة الثانية"}</option>
                            <option value="3" ${d.academicYear === "3" ? "selected" : ""}>${en ? "Level 3" : "الفرقة الثالثة"}</option>
                            <option value="4" ${d.academicYear === "4" ? "selected" : ""}>${en ? "Level 4" : "الفرقة الرابعة"}</option>
                        </select>
                    </div>
                    <div>
                        <label style="font-size:13px; font-weight:700; display:block; margin-bottom:5px;">${en ? "Academic Department *" : "القسم الأكاديمي *"}</label>
                        <select id="w-cdept" class="form-control" style="font-weight:700;">
                            <option value="هندسة الحاسب" ${d.department === "هندسة الحاسب" ? "selected" : ""}>${en ? "Computer Engineering (CCE)" : "هندسة الحاسب"}</option>
                            <option value="هندسة كهربية وإلكترونية" ${d.department === "هندسة كهربية وإلكترونية" ? "selected" : ""}>${en ? "Electrical Engineering (EEE)" : "هندسة كهربية وإلكترونية"}</option>
                            <option value="هندسة معمارية" ${d.department === "هندسة معمارية" ? "selected" : ""}>${en ? "Architectural Engineering (ARCH)" : "هندسة معمارية"}</option>
                            <option value="هندسة الروبوتات" ${d.department === "هندسة الروبوتات" ? "selected" : ""}>${en ? "Robotics Engineering (ROBO)" : "هندسة الروبوتات"}</option>
                        </select>
                    </div>
                    <div>
                        <label style="font-size:13px; font-weight:800; display:block; margin-bottom:5px; color:var(--muc-primary);">${en ? "Course Nature *" : "طبيعة المقرر الأكاديمية *"}</label>
                        <select id="w-cnature" class="form-control" style="font-weight:800; border:2px solid var(--muc-primary); color:var(--muc-primary);">
                            <option value="practical" ${d.nature === "practical" ? "selected" : ""}>${en ? "Theory + Practical / Lab (Section + Lab)" : "نظري + عملي / معمل (سكشن وتمارين + معمل)"}</option>
                            <option value="theory" ${d.nature === "theory" ? "selected" : ""}>${en ? "Theory Only (Section Only)" : "نظري فقط (سكاشن تمارين بدون معمل)"}</option>
                        </select>
                    </div>
                </div>

                <!-- جدول المحاضرة مع اختيار الأوقات بالساعة والدقيقة -->
                <div style="background:var(--bg-table-zebra); padding:16px; border-radius:10px; border:1.5px solid var(--border-color); margin-top:8px;">
                    <div style="display:flex; align-items:center; gap:8px; margin-bottom:12px;">
                        <i class="fa-solid fa-chalkboard-user" style="color:var(--muc-primary); font-size:1.15rem;"></i>
                        <strong style="font-size:13px; color:var(--muc-primary);">${en ? "Doctor's Weekly Lecture Schedule" : "موعد وقاعة محاضرة عضو هيئة التدريس الأسبوعية:"}</strong>
                    </div>
                    <div style="display:grid; grid-template-columns:1fr 1.2fr 1.2fr 1.2fr; gap:12px;">
                        <div>
                            <label style="font-size:12px; font-weight:700; display:block; margin-bottom:4px;">${en ? "Lecture Hall *" : "المدرج / القاعة *"}</label>
                            <input type="text" id="w-croom" class="form-control" value="${d.room}" placeholder="A108" required style="font-weight:800; text-align:center;">
                        </div>
                        <div>
                            <label style="font-size:12px; font-weight:700; display:block; margin-bottom:4px;">${en ? "Weekly Day *" : "اليوم الأسبوعي *"}</label>
                            <select id="w-cday" class="form-control" style="font-weight:700;">
                                ${["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس"].map(day => `
                                    <option value="${day}" ${d.day === day ? "selected" : ""}>${day}</option>
                                `).join("")}
                            </select>
                        </div>
                        <div>
                            <label style="font-size:12px; font-weight:700; display:block; margin-bottom:4px;">${en ? "Start Time *" : "وقت البدء *"}</label>
                            <input type="time" id="w-cstart" class="form-control" value="${d.startTime}" required style="font-weight:700; cursor:pointer;">
                        </div>
                        <div>
                            <label style="font-size:12px; font-weight:700; display:block; margin-bottom:4px;">${en ? "End Time *" : "وقت الانتهاء *"}</label>
                            <input type="time" id="w-cend" class="form-control" value="${d.endTime}" required style="font-weight:700; cursor:pointer;">
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    if (step === 2) {
        return `
            <div style="display:flex; flex-direction:column; gap:16px;">
                <div style="border-bottom:1.5px solid var(--border-color); padding-bottom:8px;">
                    <h3 style="margin:0; font-size:1.2rem; font-weight:800; color:var(--muc-primary);">
                        <i class="fa-solid fa-users-rectangle"></i> ${en ? "2. Groups Architecture & Students Cohort" : "2. هيكلة مجموعات السكاشن وقيد الطلاب"}
                    </h3>
                    <p style="margin:3px 0 0; font-size:12.5px; color:var(--text-sub);">
                        ${en ? "Set total groups, customize individual names, and configure enrollment." : "حدد عدد المجموعات، وخصص أسماءها بحرية، واضبط قيد وتسكين الطلاب."}
                    </p>
                </div>

                <div style="background:#EFF6FF; border:1.5px solid #BFDBFE; padding:16px; border-radius:10px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
                    <div>
                        <strong style="font-size:13px; color:#1E3A8A; display:block;">
                            ${en ? "Number of Section Groups for this course:" : "عدد مجموعات السكاشن المقررة لهذا المقرر:"}
                        </strong>
                        <span style="font-size:11.5px; color:#3B82F6;">
                            ${en ? "Enter count (1 to 14) and click update to generate group slots." : "أدخل العدد (من 1 إلى 14) واضغط تحديث لتوليد المجموعات."}
                        </span>
                    </div>
                    <div style="display:flex; gap:10px; align-items:center;">
                        <input type="number" id="w-groups-count" class="form-control" min="1" max="14" value="${d.groups.length}" style="width:90px; font-weight:800; font-size:15px; text-align:center;">
                        <button type="button" id="btn-rebuild-groups" class="btn btn-primary" style="font-weight:700; padding:6px 14px;">
                            <i class="fa-solid fa-arrows-rotate"></i> ${en ? "Update Groups" : "تحديث المجموعات"}
                        </button>
                    </div>
                </div>

                <div>
                    <label style="font-size:13px; font-weight:800; display:block; margin-bottom:8px; color:var(--text-main);">
                        ${en ? "Customize Group Names (Click to edit any name):" : "تخصيص أسماء المجموعات (يمكنك كتابة أي اسم مخصص لكل مجموعة):"}
                    </label>
                    <div id="w-groups-inputs-grid" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(140px, 1fr)); gap:10px;">
                        ${d.groups.map((grp, i) => `
                            <div style="display:flex; align-items:center; background:var(--bg-table-zebra); border:1px solid var(--border-color); border-radius:6px; padding:3px 6px;">
                                <span style="font-size:11px; font-weight:700; color:var(--text-sub); margin-inline-end:4px;">#${i + 1}</span>
                                <input type="text" class="form-control w-grp-input" data-index="${i}" value="${grp}" style="font-weight:800; text-align:center; border:none; background:transparent;">
                            </div>
                        `).join("")}
                    </div>
                </div>

                <div style="background:var(--bg-table-zebra); border:1.5px solid var(--border-color); border-radius:10px; padding:14px; margin-top:10px;">
                    <label style="display:flex; align-items:center; gap:10px; cursor:pointer; font-weight:800; font-size:13px; color:var(--text-main);">
                        <input type="checkbox" id="w-auto-cohort" ${d.autoEnrollCohort ? "checked" : ""} style="width:18px; height:18px;">
                        <span>${en ? "Automatically distribute registered department cohort students evenly across these groups" : "توزيع وتسكين طلاب الدفعة المقيدين بالقسم والفرقة تلقائياً بالتساوي على هذه المجموعات"}</span>
                    </label>
                </div>
<!-- لوحة تسكين وإدارة طلاب المجموعات -->
                <div style="background:#fff; border:1.5px solid var(--muc-primary); border-radius:10px; padding:16px; margin-top:10px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; border-bottom:1px solid var(--border-color); padding-bottom:8px;">
                        <div>
                            <strong style="color:var(--muc-primary); font-size:14px;"><i class="fa-solid fa-user-graduate"></i> ${en ? "Student Roster per Group" : "تسكين وإدارة طلاب المجموعة:"}</strong>
                            <span style="font-size:12px; color:var(--text-sub); display:block;">${en ? `Assign students manually or pull from Level ${d.academicYear} groups` : `أدخل الطلاب يدوياً أو اسحب من مجموعات الفرقة ${d.academicYear}`}</span>
                        </div>
                        <select id="w-active-group-select" class="form-control" style="width:auto; font-weight:800; color:var(--muc-primary); border:2px solid var(--muc-primary);">
                            ${d.groups.map(g => `<option value="${g}" ${d.selectedStudentGroup === g ? 'selected' : ''}>${g} (${(d.groupStudents[g] || []).length} طلاب)</option>`).join("")}
                        </select>
                    </div>

                    <!-- شريط أدوات: سحب بحسب السنة المختارة + إضافة يدوية -->
                    <div style="display:grid; grid-template-columns:1.5fr 2fr; gap:12px; margin-bottom:12px; background:var(--bg-table-zebra); padding:10px; border-radius:8px;">
                        <div style="display:flex; gap:6px; align-items:center;">
                            <select id="w-predefined-group-pick" class="form-control" style="font-weight:700;">
                                <option value="">-- ${en ? `Pull from Level ${d.academicYear} Groups` : `سحب من مجموعات الفرقة ${d.academicYear}`} --</option>
                                ${d.academicYear === "1" 
                                    ? ["Comp 1","Comp 2","Comp 3","Comp 4","Comp 5","Comp 6","Comp 7","Comp 8","Comp 9","Comp 10","Robo A","Robo B","Robo C","EEE"].map(g => `<option value="${g}">${g}</option>`).join("")
                                    : ["جروب 1", "جروب 2", "جروب 3", "جروب 4", "جروب 5"].map(g => `<option value="${g}">${g}</option>`).join("")
                                }
                            </select>
                            <button type="button" id="btn-pull-predefined-students" class="btn btn-sm btn-primary" style="white-space:nowrap; font-weight:700;">
                                <i class="fa-solid fa-cloud-arrow-down"></i> ${en ? "Pull" : "سحب"}
                            </button>
                        </div>

                        <div style="display:flex; gap:6px;">
                            <input type="text" id="w-manual-std-id" class="form-control" placeholder="${en ? 'ID (e.g. 26121158)' : 'الرقم الجامعي'}" style="font-weight:700; width:130px; text-align:center;">
                            <input type="text" id="w-manual-std-name" class="form-control" placeholder="${en ? 'Student Full Name' : 'اسم الطالب رباعي'}" style="font-weight:700;">
                            <button type="button" id="btn-add-manual-student" class="btn btn-sm btn-success" style="font-weight:800; white-space:nowrap; background:#16A34A; color:#fff; border:none;">
                                + ${en ? "Add" : "إضافة"}
                            </button>
                        </div>
                    </div>

                    <!-- جدول الطلاب بتنسيق أبعاد متطابق يمنع انزياح الاسم -->
                    <div style="max-height:220px; overflow-y:auto; border:1px solid var(--border-color); border-radius:6px;">
                        <table style="width:100%; border-collapse:collapse; font-size:13px; table-layout:fixed;">
                            <thead style="background:var(--bg-table-header, #E2E8F0); position:sticky; top:0; z-index:1;">
                                <tr>
                                    <th style="padding:8px 6px; width:45px; text-align:center; border:1px solid var(--border-color);">#</th>
                                    <th style="padding:8px 10px; width:130px; text-align:center; border:1px solid var(--border-color);">${en ? "Academic ID" : "الرقم الجامعي"}</th>
                                    <th style="padding:8px 14px; text-align:start; border:1px solid var(--border-color);">${en ? "Student Name" : "اسم الطالب"}</th>
                                    <th style="padding:8px 6px; width:65px; text-align:center; border:1px solid var(--border-color);">${en ? "Delete" : "حذف"}</th>
                                </tr>
                            </thead>
                            <tbody id="w-group-students-tbody">
                                ${((d.groupStudents[d.selectedStudentGroup || d.groups[0]] || []).length === 0)
                                    ? `<tr><td colspan="4" style="text-align:center; padding:1.8rem; color:#94A3B8; font-weight:700;">${en ? "No students assigned to this group yet." : "لا يوجد طلاب مسجلون في هذه المجموعة حالياً."}</td></tr>`
                                    : (d.groupStudents[d.selectedStudentGroup || d.groups[0]] || []).map((std, idx) => `
                                        <tr style="border-bottom:1px solid var(--border-color);">
                                            <td style="text-align:center; padding:8px 6px; color:#64748B;">${idx + 1}</td>
                                            <td style="text-align:center; padding:8px 10px; font-family:monospace; font-weight:800; color:var(--muc-primary);">${std.studentId}</td>
                                            <td style="text-align:start; padding:8px 14px; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${std.name}</td>
                                            <td style="text-align:center; padding:8px 6px;">
                                                <button type="button" class="btn-remove-wizard-std" data-sid="${std.studentId}" style="border:none; background:#FEE2E2; color:#DC2626; width:26px; height:26px; border-radius:4px; cursor:pointer; font-weight:800;" title="${en ? 'Remove Student' : 'حذف الطالب'}">✖</button>
                                            </td>
                                        </tr>
                                    `).join("")
                                }
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
            `;
    }

    if (step === 3) {
        const isPrac = d.nature === "practical";
        return `
            <div style="display:flex; flex-direction:column; gap:16px;">
                <div style="border-bottom:1.5px solid var(--border-color); padding-bottom:8px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
                    <div>
                        <h3 style="margin:0; font-size:1.2rem; font-weight:800; color:var(--muc-primary);">
                            <i class="fa-solid fa-user-tie"></i> ${en ? "3. Assign Teaching Assistants & Group Schedules" : "3. تعيين المعيدين وجداول السكاشن والمعامل"}
                        </h3>
                        <p style="margin:3px 0 0; font-size:12.5px; color:var(--text-sub);">
                            ${en ? "Select existing TAs or register new TAs on the fly with custom time pickers." : "اختر معيداً مسجلاً أو سجل معيداً جديداً، وحدد مواعيد السكاشن باختيار الوقت بالساعة والدقيقة 🕒"}
                        </p>
                    </div>
                    <span class="tag" style="background:${isPrac ? '#DCFCE7' : '#E0E7FF'}; color:${isPrac ? '#15803D' : '#1E3A8A'}; font-weight:800; padding:6px 12px; font-size:12px;">
                        ${isPrac ? (en ? "Theory Section + Practical Lab" : "سكشن نظري + معمل عملي") : (en ? "Theory Section Only" : "سكشن نظري فقط")}
                    </span>
                </div>

                <div style="display:flex; flex-direction:column; gap:14px; max-height:480px; overflow-y:auto; padding-inline-end:6px;">
                    ${d.groups.map(grp => {
                        const assign = d.taAssignments[grp] || {};
                        const taMode = assign.taMode || "existing";
                        return `
                            <div style="border:1.5px solid var(--border-color); border-radius:10px; padding:14px; background:#fff; box-shadow:0 2px 6px rgba(0,0,0,0.02);">
                                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; border-bottom:1px solid var(--border-color); padding-bottom:6px;">
                                    <strong style="color:var(--muc-primary); font-size:15px;">
                                        <i class="fa-solid fa-layer-group"></i> ${grp}
                                    </strong>
                                    <div style="display:flex; gap:14px; font-size:12.5px;">
                                        <label style="cursor:pointer; display:flex; align-items:center; gap:5px; font-weight:700;">
                                            <input type="radio" name="ta_mode_${grp}" value="existing" class="w-ta-mode-radio" data-grp="${grp}" ${taMode === 'existing' ? 'checked' : ''}>
                                            <span>${en ? "Existing Registered TA" : "معيد مسجل مسبقاً"}</span>
                                        </label>
                                        <label style="cursor:pointer; display:flex; align-items:center; gap:5px; font-weight:800; color:#B45309;">
                                            <input type="radio" name="ta_mode_${grp}" value="new" class="w-ta-mode-radio" data-grp="${grp}" ${taMode === 'new' ? 'checked' : ''}>
                                            <span>${en ? "+ Register New TA" : "+ تسجيل معيد جديد"}</span>
                                        </label>
                                    </div>
                                </div>

                                <!-- حقول المعيد -->
                                <div id="ta-box-${grp}" style="margin-bottom:12px;">
                                    ${renderTAInputFields(grp, taMode, assign, en)}
                                </div>

                                <!-- جدول السكشن النظري مع تايم بيكر بالساعة والدقيقة -->
                                <div style="background:var(--bg-table-zebra); padding:10px 14px; border-radius:8px; margin-bottom:8px; border:1px solid var(--border-color);">
                                    <strong style="font-size:12px; display:block; margin-bottom:6px; color:#1E293B;">
                                        <i class="fa-solid fa-chalkboard"></i> ${en ? "Tutorial Section Schedule (Theory):" : "موعد وقاعة السكشن النظري:"}
                                    </strong>
                                    <div style="display:grid; grid-template-columns:1fr 1fr 1fr 1fr; gap:10px;">
                                        <div>
                                            <label style="font-size:11px; font-weight:700; display:block; margin-bottom:2px;">${en ? "Section Room *" : "القاعة *"}</label>
                                            <input type="text" class="form-control w-sec-room" data-grp="${grp}" value="${assign.secRoom || 'A306'}" placeholder="A306" style="font-weight:800; text-align:center;">
                                        </div>
                                        <div>
                                            <label style="font-size:11px; font-weight:700; display:block; margin-bottom:2px;">${en ? "Weekly Day *" : "اليوم *"}</label>
                                            <select class="form-control w-sec-day" data-grp="${grp}" style="font-weight:700;">
                                                ${["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس"].map(day => `
                                                    <option value="${day}" ${assign.secDay === day ? "selected" : ""}>${day}</option>
                                                `).join("")}
                                            </select>
                                        </div>
                                        <div>
                                            <label style="font-size:11px; font-weight:700; display:block; margin-bottom:2px;">${en ? "Start Time *" : "وقت البدء 🕒"}</label>
                                            <input type="time" class="form-control w-sec-start" data-grp="${grp}" value="${assign.secStart || '12:40'}" style="font-weight:700; cursor:pointer;">
                                        </div>
                                        <div>
                                            <label style="font-size:11px; font-weight:700; display:block; margin-bottom:2px;">${en ? "End Time *" : "وقت الانتهاء 🕒"}</label>
                                            <input type="time" class="form-control w-sec-end" data-grp="${grp}" value="${assign.secEnd || '15:10'}" style="font-weight:700; cursor:pointer;">
                                        </div>
                                    </div>
                                </div>

                                <!-- جدول المعمل التطبيقي مع تايم بيكر بالساعة والدقيقة (فقط للمقرر العملي) -->
                                ${isPrac ? `
                                    <div style="background:#FEF3C7; padding:10px 14px; border-radius:8px; border:1px solid #FDE68A;">
                                        <strong style="font-size:12px; display:block; margin-bottom:6px; color:#92400E;">
                                            <i class="fa-solid fa-flask"></i> ${en ? "Practical Lab Schedule (Lab):" : "موعد ومعمل العملي (Lab):"}
                                        </strong>
                                        <div style="display:grid; grid-template-columns:1fr 1fr 1fr 1fr; gap:10px;">
                                            <div>
                                                <label style="font-size:11px; font-weight:700; display:block; margin-bottom:2px;">${en ? "Lab Room *" : "المعمل *"}</label>
                                                <input type="text" class="form-control w-lab-room" data-grp="${grp}" value="${assign.labRoom || 'A407'}" placeholder="A407" style="font-weight:800; text-align:center;">
                                            </div>
                                            <div>
                                                <label style="font-size:11px; font-weight:700; display:block; margin-bottom:2px;">${en ? "Weekly Day *" : "اليوم *"}</label>
                                                <select class="form-control w-lab-day" data-grp="${grp}" style="font-weight:700;">
                                                    ${["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس"].map(day => `
                                                        <option value="${day}" ${assign.labDay === day ? "selected" : ""}>${day}</option>
                                                    `).join("")}
                                                </select>
                                            </div>
                                            <div>
                                                <label style="font-size:11px; font-weight:700; display:block; margin-bottom:2px;">${en ? "Start Time *" : "وقت البدء 🕒"}</label>
                                                <input type="time" class="form-control w-lab-start" data-grp="${grp}" value="${assign.labStart || '13:30'}" style="font-weight:700; cursor:pointer;">
                                            </div>
                                            <div>
                                                <label style="font-size:11px; font-weight:700; display:block; margin-bottom:2px;">${en ? "End Time *" : "وقت الانتهاء 🕒"}</label>
                                                <input type="time" class="form-control w-lab-end" data-grp="${grp}" value="${assign.labEnd || '16:00'}" style="font-weight:700; cursor:pointer;">
                                            </div>
                                        </div>
                                    </div>
                                ` : ''}
                            </div>
                        `;
                    }).join("")}
                </div>
            </div>
        `;
    }

    if (step === 4) {
        const isPrac = d.nature === "practical";
        const g = d.grading;
        const total = g.quizWeight + g.assignWeight + g.midtermWeight + (isPrac ? (g.labExamWeight + g.labPartWeight) : g.attendWeight) + g.finalWeight;
        const isBalanced = total === 100;

        return `
            <div style="display:flex; flex-direction:column; gap:16px;">
                <div style="border-bottom:1.5px solid var(--border-color); padding-bottom:8px;">
                    <h3 style="margin:0; font-size:1.2rem; font-weight:800; color:var(--muc-primary);">
                        <i class="fa-solid fa-calculator"></i> ${en ? "4. Academic Grading Scheme (100 Marks Distribution)" : "4. توزيع درجات أعمال السنة والامتحانات (100 درجة)"}
                    </h3>
                    <p style="margin:3px 0 0; font-size:12.5px; color:var(--text-sub);">
                        ${en ? "Configure assessment weights. System automatically validates total equals exactly 100." : "اضبط أوزان التقييمات. يتحقق النظام تلقائياً من أن المجموع يساوي 100 درجة بالضبط."}
                    </p>
                </div>

                <div style="background:${isBalanced ? '#F0FDF4' : '#FEF2F2'}; border:1.5px solid ${isBalanced ? '#BBF7D0' : '#FECACA'}; padding:16px; border-radius:10px; display:flex; justify-content:space-between; align-items:center;">
                    <div>
                        <strong style="color:${isBalanced ? '#15803D' : '#DC2626'}; font-size:1.25rem;">
                            ${en ? "Total Configured:" : "المجموع الكلي:"} ${total} / 100
                        </strong>
                        <span style="display:block; font-size:12px; margin-top:2px;">
                            ${isBalanced ? (en ? "Academic grading scheme is perfectly balanced (100 Marks)." : "توزيع الدرجات متزن ومعتمد بالكامل (100 درجة).") : (en ? "Total grading components must equal exactly 100 marks!" : "مجموع بنود التقييم يجب أن يساوي 100 درجة بالضبط للمتابعة!")}
                        </span>
                    </div>
                </div>

                <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
                    <div style="background:#fff; border:1px solid var(--border-color); padding:12px; border-radius:8px;">
                        <label style="font-weight:700; font-size:12.5px; display:block; margin-bottom:4px;">${en ? "Quizzes Total Weight" : "مجموع درجات الكويزات"}</label>
                        <input type="number" id="w-quiz-weight" class="form-control" value="${g.quizWeight}" style="font-weight:800; font-size:14px;">
                    </div>
                    <div style="background:#fff; border:1px solid var(--border-color); padding:12px; border-radius:8px;">
                        <label style="font-weight:700; font-size:12.5px; display:block; margin-bottom:4px;">${en ? "Assignments Total Weight" : "مجموع درجات التكليفات"}</label>
                        <input type="number" id="w-assign-weight" class="form-control" value="${g.assignWeight}" style="font-weight:800; font-size:14px;">
                    </div>
                    <div style="background:#fff; border:1px solid var(--border-color); padding:12px; border-radius:8px;">
                        <label style="font-weight:700; font-size:12.5px; display:block; margin-bottom:4px;">${en ? "Midterm Exam (15 Marks)" : "امتحان الميدتيرم (15 درجة)"}</label>
                        <input type="number" id="w-midterm-weight" class="form-control" value="${g.midtermWeight}" style="font-weight:800; font-size:14px;">
                    </div>
                    ${isPrac ? `
                        <div style="background:#fff; border:1px solid var(--border-color); padding:12px; border-radius:8px;">
                            <label style="font-weight:700; font-size:12.5px; display:block; margin-bottom:4px;">${en ? "Practical Lab Exam" : "امتحان العملي (Lab Exam)"}</label>
                            <input type="number" id="w-labexam-weight" class="form-control" value="${g.labExamWeight}" style="font-weight:800; font-size:14px;">
                        </div>
                        <div style="background:#fff; border:1px solid var(--border-color); padding:12px; border-radius:8px;">
                            <label style="font-weight:700; font-size:12.5px; display:block; margin-bottom:4px;">${en ? "Lab Participation" : "مشاركة المعمل وتجاربه"}</label>
                            <input type="number" id="w-labpart-weight" class="form-control" value="${g.labPartWeight}" style="font-weight:800; font-size:14px;">
                        </div>
                    ` : `
                        <div style="background:#fff; border:1px solid var(--border-color); padding:12px; border-radius:8px;">
                            <label style="font-weight:700; font-size:12.5px; display:block; margin-bottom:4px;">${en ? "Attendance & Discipline" : "الحضور والانضباط"}</label>
<input type="number" id="w-attend-weight" class="form-control" value="${g.attendWeight || 10}" style="font-weight:800; font-size:14px;">
</div>
                    `}
                    <div style="background:#fff; border:1px solid var(--border-color); padding:12px; border-radius:8px;">
                        <label style="font-weight:700; font-size:12.5px; display:block; margin-bottom:4px; color:#DC2626;">${en ? "Final Written Exam" : "الامتحان النهائي التحريري"}</label>
                        <input type="number" id="w-final-weight" class="form-control" value="${g.finalWeight}" style="font-weight:900; color:#DC2626; font-size:14px;">
                    </div>
                </div>
            </div>
        `;
    }

    if (step === 5) {
        return `
            <div style="display:flex; flex-direction:column; gap:16px;">
                <div style="border-bottom:1.5px solid var(--border-color); padding-bottom:8px; text-align:center;">
                    <h3 style="margin:0; font-size:1.3rem; font-weight:800; color:#16A34A;">
                        <i class="fa-solid fa-circle-check"></i> ${en ? "5. Final Review & System Launch" : "5. المراجعة الشاملة واعتماد المقرر"}
                    </h3>
                    <p style="margin:4px 0 0; font-size:12.5px; color:var(--text-sub);">
                        ${en ? "Review all parameters before launching course to university network." : "راجع كافة بيانات المقرر قبل الإطلاق والربط بالسحابة."}
                    </p>
                </div>

                <div style="background:var(--bg-table-zebra); border:1.5px solid var(--border-color); border-radius:10px; padding:18px;">
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:16px; font-size:13.5px; line-height:1.8;">
                        <div>
                            <div><strong>${en ? "Course Title:" : "اسم المقرر:"}</strong> ${d.courseName}</div>
                            <div><strong>${en ? "Course Code:" : "كود المقرر:"}</strong> <span style="font-family:monospace; font-weight:800;">${d.courseCode}</span></div>
                            <div><strong>${en ? "Level & Dept:" : "الفرقة والقسم:"}</strong> الفرقة ${d.academicYear} — ${d.department}</div>
                            <div><strong>${en ? "Course Nature:" : "طبيعة المقرر:"}</strong> ${d.nature === 'practical' ? 'نظري + عملي (معمل)' : 'نظري فقط'}</div>
                            <div><strong>${en ? "Lecture Schedule:" : "موعد المحاضرة:"}</strong> ${d.day} (${format12h(d.startTime)} – ${format12h(d.endTime)}) — قاعة ${d.room}</div>
                        </div>
                        <div>
                            <div><strong>${en ? "Groups Count:" : "عدد المجموعات:"}</strong> ${d.groups.length} مجموعات (${d.groups.join(", ")})</div>
                            <div><strong>${en ? "Cohort Enrollment:" : "قيد الطلاب:"}</strong> ${d.autoEnrollCohort ? (en ? "Automatic distribution across groups" : "توزيع الدفعة تلقائياً بالتساوي") : "يدوي"}</div>
                            <div><strong>${en ? "Grading Total:" : "اتزان الدرجات:"}</strong> 100 / 100 درجة معتمدة</div>
                        </div>
                    </div>
                </div>

                <div style="background:#EFF6FF; border:1px solid #BFDBFE; padding:14px; border-radius:8px; font-size:12.5px; color:#1E3A8A; line-height:1.6;">
                    <i class="fa-solid fa-circle-info"></i> ${en 
                        ? "Upon clicking launch, the course profile, TA group allocations, student enrollment links, and gradebook assessment columns will be atomically synchronized across the university network."
                        : "بمجرد الضغط على اعتماد، سيتم إطلاق المقرر فوراً، وإنشاء حسابات المعيدين، وتسكين الطلاب بمجموعاتهم، وتوليد أعمدة الدرجات في الجريدبوك بشكل لحظي."}
                </div>
            </div>
        `;
    }
}

function renderTAInputFields(grp, taMode, assign, en) {
    if (taMode === "existing") {
        return `
            <select class="form-control w-ta-select" data-grp="${grp}" style="font-weight:700;">
                <option value="">${en ? "-- Select Registered TA --" : "-- اختر المعيد المسجل مسبقاً --"}</option>
                ${WizardState.existingTAs.map(t => `
<option value="${t.id}" ${assign.taId === t.id ? "selected" : ""}>${t.name} (${t.email})</option>
`).join("")}
            </select>
        `;
    } else {
        const autoPass = assign.taPassword || generateRandomPassword();
        assign.taPassword = autoPass;
        return `
            <div style="display:grid; grid-template-columns:1.2fr 1.5fr 1fr; gap:8px; background:#FEF3C7; padding:8px; border-radius:8px; border:1px solid #FDE68A;">
                <input type="text" class="form-control w-new-ta-name" data-grp="${grp}" value="${assign.taName || ''}" placeholder="${en ? 'TA Name' : 'اسم المعيد'}" style="font-weight:700;">
                <input type="email" class="form-control w-new-ta-email" data-grp="${grp}" value="${assign.taEmail || ''}" placeholder="ta@muc.edu.eg" style="font-weight:700;">
                <input type="text" class="form-control w-new-ta-pass" data-grp="${grp}" value="${autoPass}" readonly style="font-family:monospace; font-weight:800; background:#fff; text-align:center;">
            </div>
        `;
    }
}

function bindWizardEvents() {
    const s = WizardState.currentStep;
    const en = isEn();

    document.getElementById("btn-close-wizard")?.addEventListener("click", closeWizard);
    document.getElementById("btn-wizard-exit-top")?.addEventListener("click", closeWizard);
    document.getElementById("btn-wizard-cancel")?.addEventListener("click", closeWizard);

    document.getElementById("btn-wizard-prev")?.addEventListener("click", () => {
        saveCurrentStepData(s);
        if (WizardState.currentStep > 1) {
            WizardState.currentStep--;
            renderWizardPage();
        }
    });

document.getElementById("btn-wizard-next")?.addEventListener("click", async () => {
        const isValid = await validateStep(s, en);
        if (!isValid) return;
        saveCurrentStepData(s);
        if (WizardState.currentStep < 5) {
            WizardState.currentStep++;
            renderWizardPage();
        }
    });

    document.getElementById("btn-wizard-finish")?.addEventListener("click", executeLaunchCourse);

    // أحداث الخطوة 2
    if (s === 2) {
        document.getElementById("btn-rebuild-groups")?.addEventListener("click", () => {
            const count = parseInt(document.getElementById("w-groups-count").value, 10) || 2;
            const newGrps = [];
            for (let i = 1; i <= count; i++) newGrps.push(`Comp ${i}`);
            WizardState.data.groups = newGrps;
            renderWizardPage();
        });
    }
// تبديل الجروب النشط لعرض طلابه
        document.getElementById("w-active-group-select")?.addEventListener("change", (e) => {
            WizardState.data.selectedStudentGroup = e.target.value;
            renderWizardPage();
        });

        // إضافة طالب يدوياً للجروب المختار
        document.getElementById("btn-add-manual-student")?.addEventListener("click", () => {
            const curGrp = WizardState.data.selectedStudentGroup || WizardState.data.groups[0];
            const sid = document.getElementById("w-manual-std-id")?.value.trim();
            const sname = document.getElementById("w-manual-std-name")?.value.trim();
            if (!sid || !sname) return alert("يرجى إدخال الرقم الجامعي واسم الطالب.");

            if (!WizardState.data.groupStudents[curGrp]) WizardState.data.groupStudents[curGrp] = [];
            if (WizardState.data.groupStudents[curGrp].some(s => s.studentId === sid)) return alert("الطالب مضاف مسبقاً في هذه المجموعة.");

            WizardState.data.groupStudents[curGrp].push({ studentId: sid, name: sname });
            renderWizardPage();
        });

document.getElementById("btn-pull-predefined-students")?.addEventListener("click", async () => {
            const curGrp = WizardState.data.selectedStudentGroup || WizardState.data.groups[0];
            const targetPreGrp = document.getElementById("w-predefined-group-pick")?.value;
            const currentYear = WizardState.data.academicYear;

            if (!targetPreGrp) {
                showWizardToast(en ? `Please choose a group from Level ${currentYear} first.` : `يرجى اختيار المجموعة المراد سحب طلابها أولاً.`);
                return;
            }

            try {
                // فحص طلاب الفرقة المحددة على السيرفر
                const snap = await getDocs(query(collection(db, "students"), where("academicYear", "==", currentYear)));
                
                if (snap.empty) {
                    showWizardToast(en ? `No student records found for Level ${currentYear} on the system!` : `لا توجد بيانات طلاب للفرقة ${currentYear} على السيستم!`);
                    return;
                }

                const matched = [];
                snap.docs.forEach(docSnap => {
                    const st = docSnap.data();
                    const sections = st.sections || {};
                    const hasGrp = Object.values(sections).some(sec => (sec.group === targetPreGrp || sec.groupName === targetPreGrp)) || st.group === targetPreGrp || st.section === targetPreGrp;
                    if (hasGrp) {
                        matched.push({ studentId: String(st.studentId || docSnap.id), name: st.name });
                    }
                });

                if (matched.length === 0) {
                    showWizardToast(en ? `No students found registered in (${targetPreGrp}) for Level ${currentYear}.` : `لم يتم العثور على طلاب مسجلين في (${targetPreGrp}) للفرقة ${currentYear}.`);
                    return;
                }

                if (!WizardState.data.groupStudents[curGrp]) WizardState.data.groupStudents[curGrp] = [];
                const existingIds = new Set(WizardState.data.groupStudents[curGrp].map(s => s.studentId));
                matched.forEach(m => {
                    if (!existingIds.has(m.studentId)) WizardState.data.groupStudents[curGrp].push(m);
                });

                showWizardToast(en ? `Successfully pulled (${matched.length}) students into ${curGrp}!` : `تم سحب (${matched.length}) طالب وتسكينهم في (${curGrp}) بنجاح!`, false);
                renderWizardPage();
            } catch (err) {
                showWizardToast("Error: " + err.message);
            }
        });

        // حذف طالب من الجروب
        document.querySelectorAll(".btn-remove-wizard-std").forEach(btn => {
            btn.addEventListener("click", () => {
                const curGrp = WizardState.data.selectedStudentGroup || WizardState.data.groups[0];
                const sid = btn.dataset.sid;
                if (WizardState.data.groupStudents[curGrp]) {
                    WizardState.data.groupStudents[curGrp] = WizardState.data.groupStudents[curGrp].filter(s => s.studentId !== sid);
                    renderWizardPage();
                }
            });
        });
    // أحداث الخطوة 3
    if (s === 3) {
        document.querySelectorAll(".w-ta-mode-radio").forEach(radio => {
            radio.addEventListener("change", (e) => {
                const grp = e.target.dataset.grp;
                if (!WizardState.data.taAssignments[grp]) WizardState.data.taAssignments[grp] = {};
                WizardState.data.taAssignments[grp].taMode = e.target.value;
                const box = document.getElementById(`ta-box-${grp}`);
                if (box) box.innerHTML = renderTAInputFields(grp, e.target.value, WizardState.data.taAssignments[grp], en);
            });
        });
    }
}

function saveCurrentStepData(step) {
    const d = WizardState.data;

    if (step === 1) {
        d.courseName = document.getElementById("w-cname").value.trim();
        d.courseCode = document.getElementById("w-ccode").value.trim().toUpperCase();
        d.academicYear = document.getElementById("w-cyear").value;
        d.department = document.getElementById("w-cdept").value;
        d.nature = document.getElementById("w-cnature").value;
        d.room = autoFormatRoom(document.getElementById("w-croom").value);
        d.day = document.getElementById("w-cday").value;
        d.startTime = document.getElementById("w-cstart").value;
        d.endTime = document.getElementById("w-cend").value;
        // ضبط أوزان الدرجات تلقائياً بناءً على طبيعة المقرر
        if (d.nature === "theory") {
            d.grading.quizWeight = 25;       // كويزات النظري 25 تلقائياً
            d.grading.attendWeight = 10;     // حضور وانضباط 10
            d.grading.assignWeight = 10;     // تكليفات 10
            d.grading.midtermWeight = 15;    // ميدتيرم 15
            d.grading.finalWeight = 40;      // فاينال 40 (المجموع = 100)
            d.grading.labExamWeight = 0;
            d.grading.labPartWeight = 0;
        } else {
            d.grading.quizWeight = 10;       // كويزات العملي 10
            d.grading.labExamWeight = 15;    // امتحان عملي 15
            d.grading.labPartWeight = 10;    // مشاركة معمل 10
            d.grading.attendWeight = 0;
            d.grading.assignWeight = 10;
            d.grading.midtermWeight = 15;
            d.grading.finalWeight = 40;      // المجموع = 100
        }
    }

    if (step === 2) {
        const grpInputs = document.querySelectorAll(".w-grp-input");
        const customGrps = [];
        grpInputs.forEach(inp => {
            const val = inp.value.trim();
            if (val) customGrps.push(val);
        });
        if (customGrps.length > 0) d.groups = customGrps;
        d.autoEnrollCohort = document.getElementById("w-auto-cohort")?.checked ?? true;
    }

    if (step === 3) {
        d.groups.forEach(grp => {
            if (!d.taAssignments[grp]) d.taAssignments[grp] = {};
            const a = d.taAssignments[grp];
            const mode = document.querySelector(`input[name="ta_mode_${grp}"]:checked`)?.value || "existing";
            a.taMode = mode;

            if (mode === "existing") {
                const sel = document.querySelector(`.w-ta-select[data-grp="${grp}"]`);
                a.taId = sel ? sel.value : "";
                const found = WizardState.existingTAs.find(t => t.id === a.taId);
                a.taName = found ? found.name : "";
                a.taEmail = found ? found.email : "";
            } else {
                a.taName = document.querySelector(`.w-new-ta-name[data-grp="${grp}"]`)?.value.trim() || "";
                a.taEmail = document.querySelector(`.w-new-ta-email[data-grp="${grp}"]`)?.value.trim().toLowerCase() || "";
                a.taPassword = document.querySelector(`.w-new-ta-pass[data-grp="${grp}"]`)?.value.trim() || generateRandomPassword();
            }

            a.secRoom = autoFormatRoom(document.querySelector(`.w-sec-room[data-grp="${grp}"]`)?.value) || "A306";
            a.secDay = document.querySelector(`.w-sec-day[data-grp="${grp}"]`)?.value || "الإثنين";
            a.secStart = document.querySelector(`.w-sec-start[data-grp="${grp}"]`)?.value || "12:40";
            a.secEnd = document.querySelector(`.w-sec-end[data-grp="${grp}"]`)?.value || "15:10";

            if (d.nature === "practical") {
                a.labRoom = autoFormatRoom(document.querySelector(`.w-lab-room[data-grp="${grp}"]`)?.value) || "A407";
                a.labDay = document.querySelector(`.w-lab-day[data-grp="${grp}"]`)?.value || "الأحد";
                a.labStart = document.querySelector(`.w-lab-start[data-grp="${grp}"]`)?.value || "13:30";
                a.labEnd = document.querySelector(`.w-lab-end[data-grp="${grp}"]`)?.value || "16:00";
            }
        });
    }

    if (step === 4) {
        d.grading.quizWeight = parseFloat(document.getElementById("w-quiz-weight")?.value) || 0;
        d.grading.assignWeight = parseFloat(document.getElementById("w-assign-weight")?.value) || 0;
        d.grading.midtermWeight = parseFloat(document.getElementById("w-midterm-weight")?.value) || 0;
        d.grading.finalWeight = parseFloat(document.getElementById("w-final-weight")?.value) || 0;

        if (d.nature === "practical") {
            d.grading.labExamWeight = parseFloat(document.getElementById("w-labexam-weight")?.value) || 0;
            d.grading.labPartWeight = parseFloat(document.getElementById("w-labpart-weight")?.value) || 0;
            d.grading.attendWeight = 0;
        } else {
            d.grading.attendWeight = parseFloat(document.getElementById("w-attend-weight")?.value) || 0;
            d.grading.labExamWeight = 0;
            d.grading.labPartWeight = 0;
        }
    }
}

const toMin = (t) => {
    if (!t) return 0;
    const [h, m] = t.split(":").map(Number);
    return (h * 60) + (m || 0);
};

const isTimeClash = (s1, e1, s2, e2) => toMin(s1) < toMin(e2) && toMin(e1) > toMin(s2);

async function validateStep(step, en) {
    const d = WizardState.data;

    // 1. التحقق من الخطوة الأولى
    if (step === 1) {
        const name = document.getElementById("w-cname").value.trim();
        const code = document.getElementById("w-ccode").value.trim();
        const room = document.getElementById("w-croom").value.trim();
        if (!name || !code || !room) {
            showWizardToast(en ? "Please complete Course Name, Code, and Lecture Hall." : "يرجى استكمال اسم المقرر، الكود، وقاعة المحاضرة.");
            return false;
        }
    }

    // 2. التحقق من الخطوة الثانية (فحص عدد الطلاب وتأكيد المتابعة لو بصفر)
    if (step === 2) {
        saveCurrentStepData(2);
        const totalEnteredStudents = Object.values(d.groupStudents || {}).reduce((sum, list) => sum + (list ? list.length : 0), 0);
        
        if (totalEnteredStudents === 0) {
            const confirmed = await showWizardConfirmDialog(
                en ? "No Students Assigned!" : "لم تقم بتسكين أي طالب!",
                en 
                    ? "Are you sure you want to proceed without adding any students to the groups? (You can still enroll students later from the course dashboard)."
                    : "أنت لم تقم بإدخال أو تسكين أي طالب في المجموعات حتى الآن، هل أنت متأكد أنك تريد المتابعة بدون طلاب؟",
                en ? "Yes, Proceed" : "نعم، تابع",
                en ? "No, Stay" : "لا، تراجع"
            );
            if (!confirmed) return false;
        }
    }

    // 3. التحقق من الخطوة الثالثة (إجبار تعيين معيد لكل سكشن + كشف تعارض الأوقات والقاعات)
    if (step === 3) {
        saveCurrentStepData(3);
        const isPrac = d.nature === "practical";
        const newSlotsList = [];

        // أ) التحقق من اكتمال المعيدين والبيانات لكل مجموعة
        for (const grp of d.groups) {
            const a = d.taAssignments[grp] || {};
            
            // التحقق من تعيين المعيد
            if (a.taMode === "existing" && !a.taId) {
                showWizardToast(en ? `Please select a registered TA for group (${grp}).` : `يرجى اختيار المعيد المسند لمجموعة (${grp}).`);
                return false;
            }
            if (a.taMode === "new" && (!a.taName || !a.taEmail)) {
                showWizardToast(en ? `Please enter TA Name and Email for group (${grp}).` : `يرجى كتابة اسم وإيميل المعيد الجديد لمجموعة (${grp}).`);
                return false;
            }

            const taIdentifier = a.taMode === "existing" ? a.taId : a.taEmail;
            const taDisplayName = a.taName || "TA";

            // فحص السكشن النظري
            if (!a.secRoom || !a.secStart || !a.secEnd) {
                showWizardToast(en ? `Please complete Tutorial Section schedule for (${grp}).` : `يرجى إكمال وقت وقاعة السكشن لمجموعة (${grp}).`);
                return false;
            }
            newSlotsList.push({
                group: grp,
                type: "section",
                typeTitle: en ? "Section" : "سكشن",
                taId: taIdentifier,
                taName: taDisplayName,
                room: a.secRoom,
                day: a.secDay,
                start: a.secStart,
                end: a.secEnd
            });

            // فحص المعمل العملي لو المقرر عملي
            if (isPrac) {
                if (!a.labRoom || !a.labStart || !a.labEnd) {
                    showWizardToast(en ? `Please complete Practical Lab schedule for (${grp}).` : `يرجى إكمال وقت ومعمل العملي لمجموعة (${grp}).`);
                    return false;
                }
                newSlotsList.push({
                    group: grp,
                    type: "lab",
                    typeTitle: en ? "Lab" : "معمل",
                    taId: taIdentifier,
                    taName: taDisplayName,
                    room: a.labRoom,
                    day: a.labDay,
                    start: a.labStart,
                    end: a.labEnd
                });
            }
        }

        // ب) فحص التعارض الداخلي بين مجموعات المقرر الجديد
        for (let i = 0; i < newSlotsList.length; i++) {
            for (let j = i + 1; j < newSlotsList.length; j++) {
                const s1 = newSlotsList[i];
                const s2 = newSlotsList[j];

                if (s1.day === s2.day && isTimeClash(s1.start, s1.end, s2.start, s2.end)) {
                    // تعارض المعيد
                    if (s1.taId === s2.taId) {
                        showWizardToast(en 
                            ? `Conflict: Eng. ${s1.taName} has overlapping sessions for (${s1.group}) and (${s2.group}) on ${s1.day}!`
                            : `تعارض: المعيد م. ${s1.taName} مسند له (${s1.typeTitle} ${s1.group}) و (${s2.typeTitle} ${s2.group}) في نفس اليوم والوقت!`);
                        return false;
                    }
                    // تعارض القاعة
                    if (s1.room.toLowerCase() === s2.room.toLowerCase()) {
                        showWizardToast(en 
                            ? `Conflict: Hall (${s1.room}) is assigned to both (${s1.group}) and (${s2.group}) on ${s1.day} at the same time!`
                            : `تعارض: القاعة (${s1.room}) محجوزة لـ (${s1.group}) و (${s2.group}) في نفس اليوم والوقت!`);
                        return false;
                    }
                }
            }
        }

        // ج) فحص التعارض مع باقي مقررات الكلية المسجلة في النظام
        const existingCourses = window.AppState?.courses || [];
        for (const slot of newSlotsList) {
            for (const crs of existingCourses) {
                const existingSlots = Object.values(crs.taSlots || {});
                for (const ex of existingSlots) {
                    if (ex.day === slot.day && isTimeClash(slot.start, slot.end, ex.startTime, ex.endTime)) {
                        // تعارض المعيد مع مادة تانية
                        const exTa = (ex.taId || "").toLowerCase();
                        if (exTa && exTa === slot.taId.toLowerCase()) {
                            showWizardToast(en 
                                ? `Conflict: Eng. ${slot.taName} already has a session in (${crs.courseCode}) on ${slot.day} (${ex.startTime} - ${ex.endTime})!`
                                : `تعارض: المعيد م. ${slot.taName} لديه سكشن بالفعل في مقرر (${crs.courseCode}) يوم ${slot.day} في نفس الموعد!`);
                            return false;
                        }
                        // تعارض القاعة مع مادة تانية
                        if (ex.room && ex.room.toLowerCase() === slot.room.toLowerCase()) {
                            showWizardToast(en 
                                ? `Conflict: Hall (${slot.room}) is already booked for (${crs.courseCode}) on ${slot.day} at this time!`
                                : `تعارض: القاعة (${slot.room}) محجوزة بالفعل لمقرر (${crs.courseCode}) يوم ${slot.day} في هذا الوقت!`);
                            return false;
                        }
                    }
                }
            }
        }
    }

    // 4. التحقق من الخطوة الرابعة (100 درجة)
    if (step === 4) {
        saveCurrentStepData(4);
        const g = d.grading;
        let tot = g.quizWeight + g.assignWeight + g.midtermWeight + g.finalWeight + (d.nature === "practical" ? (g.labExamWeight + g.labPartWeight) : g.attendWeight);
        if (tot !== 100) {
            showWizardToast(en ? `Grading scheme must sum to exactly 100 marks! Current sum: ${tot}` : `يجب أن يكون مجموع درجات المقرر 100 درجة بالضبط! المجموع الحالي: ${tot}`);
            return false;
        }
    }

    return true;
}
async function executeLaunchCourse() {
    const btn = document.getElementById("btn-wizard-finish");
    btn.disabled = true;
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> ${isEn() ? "Launching Course..." : "جاري حفظ وإطلاق المقرر..."}`;

    const d = WizardState.data;
    const courseId = d.courseCode.toLowerCase().replace(/[^a-z0-9]/g, "_");
    const currentDoc = window.AppState?.currentDoctor || {};

    try {
        const taIds = [];
        const taNames = {};
        const groupTAs = {};
        const taSlots = {};
        const newlyCreatedTAs = [];

        // 1. معالجة وتعيين المعيدين
        for (const grp of d.groups) {
            const assign = d.taAssignments[grp] || {};
            let taUid = assign.taId;

            // إذا كان المعيد جديداً نقوم بإنشاء حسابه في Auth فقط وتعيين شرط تغيير الباسوورد
            if (assign.taMode === "new" && assign.taEmail) {
                taUid = `ta_${assign.taEmail.split("@")[0]}`;
                try {
                    const cred = await createUserWithEmailAndPassword(secAuth, assign.taEmail, assign.taPassword);
                    taUid = cred.user.uid;
                    await signOut(secAuth);
                } catch (e) {
                    console.warn("TA Auth creation notice:", e);
                }

                await setDoc(doc(db, "doctors", taUid), {
                    uid: taUid,
                    name: assign.taName || "Eng. TA",
                    email: assign.taEmail,
                    role: "ta",
                    department: d.department,
                    mustChangePassword: true,
                    authProvider: "password",
                    createdAt: serverTimestamp()
                }, { merge: true });

                newlyCreatedTAs.push({
                    name: assign.taName || "Eng. TA",
                    email: assign.taEmail,
                    password: assign.taPassword
                });
            }

            if (taUid) {
                if (!taIds.includes(taUid)) taIds.push(taUid);
                taNames[taUid] = assign.taName || (WizardState.existingTAs.find(t => t.id === taUid)?.name) || "Eng. TA";
                groupTAs[grp] = taUid;

                // سكشن نظري
                const secKey = `slot_${grp.replace(/\s+/g, '_')}_sec`;
                const secSchedule = `${assign.secDay || 'الإثنين'} ${format12h(assign.secStart || '12:40')} - ${format12h(assign.secEnd || '15:10')}`;
                taSlots[secKey] = {
                    slotId: secKey,
                    taId: taUid,
                    taName: taNames[taUid],
                    taEmail: assign.taEmail,
                    groupName: grp,
                    type: "section",
                    day: assign.secDay || "الإثنين",
                    startTime: assign.secStart || "12:40",
                    endTime: assign.secEnd || "15:10",
                    room: assign.secRoom || "A306",
                    schedule: secSchedule
                };

                // معمل عملي
                if (d.nature === "practical") {
                    const labKey = `slot_${grp.replace(/\s+/g, '_')}_lab`;
                    const labSchedule = `${assign.labDay || 'الأحد'} ${format12h(assign.labStart || '13:30')} - ${format12h(assign.labEnd || '16:00')}`;
                    taSlots[labKey] = {
                        slotId: labKey,
                        taId: taUid,
                        taName: taNames[taUid],
                        taEmail: assign.taEmail,
                        groupName: grp,
                        type: "lab",
                        day: assign.labDay || "الأحد",
                        startTime: assign.labStart || "13:30",
                        endTime: assign.labEnd || "16:00",
                        room: assign.labRoom || "A407",
                        schedule: labSchedule
                    };
                }
            }
        }

        // 2. إنشاء وثيقة المقرر في Firestore
        const coursePayload = {
            id: courseId,
            courseName: d.courseName,
            courseCode: d.courseCode,
            academicYear: d.academicYear,
            department: d.department,
            nature: d.nature,
            room: d.room,
            schedule: `${d.day} ${format12h(d.startTime)} - ${format12h(d.endTime)}`,
            startTime: d.startTime,
            endTime: d.endTime,
            doctorId: currentDoc.uid || "",
            doctorName: currentDoc.name || currentDoc.email || "Faculty",
            doctorEmail: currentDoc.email || "",
            semester: CONFIG.semester.name,
            groupTAs,
            taIds,
            taNames,
            taSlots,
            warningSettings: {
                initialThreshold: 4,
                postFirstThreshold: 2,
                postSecondThreshold: 2
            },
            createdAt: serverTimestamp()
        };

        await setDoc(doc(db, "courses", courseId), coursePayload);

        // 3. إنشاء شيت الدرجات المعتمد
        const initialCols = [
            { id: `col_quiz_final`, title: "QUIZ", max: d.grading.quizWeight },
            { id: `col_assignment_final`, title: "ASSIGNMENT", max: d.grading.assignWeight },
            { id: `col_midterm`, title: "Midterm", max: d.grading.midtermWeight },
            ...(d.nature === "practical" ? [
                { id: `col_lab_exam`, title: "Lab Exam", max: d.grading.labExamWeight },
                { id: `col_lab_part`, title: "Lab Part", max: d.grading.labPartWeight }
            ] : [
                { id: `col_attendance`, title: "Attendance", max: d.grading.attendWeight }
            ]),
            { id: `col_final_exam`, title: "Final Exam", max: d.grading.finalWeight }
        ];

        await setDoc(doc(db, "course_grades", courseId), {
            columns: initialCols,
            scores: {},
            rules: []
        });

        // 4. تسكين الطلاب المسجلين في المجموعات المخصصة
        const customGroupEntries = Object.entries(d.groupStudents || {});
        for (const [grpName, stdList] of customGroupEntries) {
            const assignedTaUid = groupTAs[grpName] || "";
            for (const std of (stdList || [])) {
                const sRef = doc(db, "students", String(std.studentId));
                await setDoc(sRef, {
                    studentId: String(std.studentId),
                    name: std.name,
                    academicYear: d.academicYear,
                    department: d.department,
                    enrolledCourses: arrayUnion(courseId),
                    sections: {
                        [courseId]: {
                            group: grpName,
                            groupName: grpName,
                            taId: assignedTaUid
                        }
                    }
                }, { merge: true });
            }
        }

        // 5. قيد وتسكين طلاب الدفعة تلقائياً إن اختار ذلك
        if (d.autoEnrollCohort) {
            const stdSnap = await getDocs(query(collection(db, "students"), where("academicYear", "==", d.academicYear)));
            const cohort = stdSnap.docs.filter(sDoc => {
                const dat = sDoc.data();
                return !dat.department || dat.department === d.department;
            });

            const CHUNK_SIZE = 100;
            for (let i = 0; i < cohort.length; i += CHUNK_SIZE) {
                const chunk = cohort.slice(i, i + CHUNK_SIZE);
                const batch = writeBatch(db);

                chunk.forEach((sDoc, idx) => {
                    const assignedGrp = d.groups[(i + idx) % d.groups.length];
                    const assignedTaUid = groupTAs[assignedGrp] || "";

                    batch.update(sDoc.ref, {
                        enrolledCourses: arrayUnion(courseId),
                        [`sections.${courseId}`]: {
                            group: assignedGrp,
                            groupName: assignedGrp,
                            taId: assignedTaUid
                        }
                    });
                });
                await batch.commit();
            }
        }

        if (window.AppState?.courses) {
            window.AppState.courses.push(coursePayload);
        }

        const finishAction = () => {
            closeWizard();
            showWizardToast(isEn() ? `🎉 Course (${d.courseName}) launched successfully!` : `🎉 تم بنجاح إطلاق مقرر (${d.courseName}) وتسكين كافة المجموعات والسكاشن!`, false);
            if (window.renderCourseMgmtView) window.renderCourseMgmtView();
            else location.reload();
        };

        // عرض نافذة نسخ الباسووردات المؤقتة إن وُجد معيدون جدد
        if (newlyCreatedTAs.length > 0) {
            showTACredentialsModal(newlyCreatedTAs, finishAction);
        } else {
            finishAction();
        }

    } catch (err) {
        showWizardToast("Error launching course: " + err.message);
        btn.disabled = false;
    }
}

function closeWizard() {
    const el = document.getElementById("muc-course-wizard-fullscreen");
    if (el) el.remove();
}
