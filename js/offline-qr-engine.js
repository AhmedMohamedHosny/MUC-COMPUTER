/**
 * MUC Master Offline Projector Engine
 * May University in Cairo (جامعة مايو بالقاهرة)
 */

import { subscribeToLiveAttendance, getCourseStudents, resolveStudentSection } from "./firebase.js";

async function generateHmacToken(secret, text) {
    const enc = new TextEncoder();
    const keyData = enc.encode(secret);
    const msgData = enc.encode(text);
    const key = await crypto.subtle.importKey(
        "raw", keyData, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
    );
    const signature = await crypto.subtle.sign("HMAC", key, msgData);
    return Array.from(new Uint8Array(signature)).map(b => b.toString(16).padStart(2, '0')).join('').substring(0, 16);
}

class MasterOfflineProjector {
    constructor() {
        this.intervalId = null;
        this.countdownId = null;
        this.secretKey = "MUC_KEY_" + (localStorage.getItem("muc_offline_secret") || (() => {
            const k = Math.random().toString(36).substring(2);
            localStorage.setItem("muc_offline_secret", k);
            return k;
        })());
        this.secondsRemaining = 15; // ضبط العداد على 10 ثوانٍ
        this.activeCourse = null;
        this.sessionId = null;
        this.lectureNumber = 1;
        this.choiceOpen = false;
    }

    get isArabic() {
        const lang = localStorage.getItem("muc_lang") || (document.documentElement.lang === "ar" ? "ar" : "en");
        return lang === "ar";
    }

    // 1. فتح نافذة الاختيار
    showChoiceModal(course, btnElement) {
        this.activeCourse = course;
        this.choiceOpen = true;
        this.lastButton = btnElement;

        this.sessionType = btnElement.dataset.type || "lecture";
        this.group = btnElement.dataset.group || "";
        this.room = btnElement.dataset.room || course.room || "قاعة السكشن";
// حساب رقم المحاضرة القادمة بدقة من مصفوفة الجلسات الفعلية
        let ln = parseInt(btnElement.dataset.lectureNo, 10);
        if (typeof window.nextLectureNumber === "function") {
            ln = window.nextLectureNumber(course, this.sessionType, this.group);
        } else if (!ln) {
            const card = btnElement.closest("[class*='card']") || btnElement.parentElement.parentElement;
            const m = (card ? card.textContent : "").match(/#\s*(\d+)/);
            ln = m ? parseInt(m[1], 10) : 1;
        }
        this.lectureNumber = ln;

        const modal = document.getElementById("modal-choose-offline-type");
        const titleEl = document.getElementById("choose-offline-course-title");
        const subEl = document.getElementById("choose-offline-course-sub");
        const qrBtnText = document.getElementById("btn-opt-qr-text");
        const manualBtnText = document.getElementById("btn-opt-manual-text");

        const isLab = this.sessionType === "lab";
        const isSec = this.sessionType === "section";
        const typeAr = isLab ? "معمل" : (isSec ? "سكشن" : "محاضرة");
        const typeEn = isLab ? "Lab" : (isSec ? "Section" : "Lecture");
        const grpSuffix = this.group ? ` [${this.group}]` : "";

        if (this.isArabic) {
            if (titleEl) titleEl.innerText = `حضور بدون نت: ${course.courseName} (${course.courseCode}) — ${typeAr}${grpSuffix}`;
            if (subEl) subEl.innerText = "اختر طريقة تسجيل الحضور في هذه القاعة:";
            if (qrBtnText) qrBtnText.innerText = "عرض باركود البروجيكتور (مسح بالكاميرا)";
            if (manualBtnText) manualBtnText.innerText = "كشف تحضير يدوي (اختيار بالأسماء)";
        } else {
            if (titleEl) titleEl.innerText = `Offline: ${course.courseName} (${course.courseCode}) — ${typeEn}${grpSuffix}`;
            if (subEl) subEl.innerText = "Select attendance mode for this hall:";
            if (qrBtnText) qrBtnText.innerText = "Projector Dynamic QR Code";
            if (manualBtnText) manualBtnText.innerText = "Manual Attendance Sheet";
        }

        if (modal) {
            modal.classList.remove("d-none");
            modal.style.display = "flex";
        }
    }

    closeChoiceModal() {
        this.choiceOpen = false;
        const modal = document.getElementById("modal-choose-offline-type");
        if (modal) {
            modal.classList.add("d-none");
            modal.style.display = "none";
        }
    }

    // 2. تشغيل شاشة البروجيكتور الأوفلاين
    async openProjector() {
        if (!this.choiceOpen) return;
        this.closeChoiceModal();
        const course = this.activeCourse;
        if (!course) return;

        const grpNum = (String(this.group).match(/\d+/) || ["0"])[0];
        const dayStr = new Date().toLocaleDateString("en-CA");
        this.sessionId = `offline_${course.id}_${this.sessionType}_g${grpNum}_L${this.lectureNumber}_${dayStr}`;
        const startKey = "muc_off_start_" + this.sessionId;
        this.startedAt = Number(localStorage.getItem(startKey)) || Date.now();
        localStorage.setItem(startKey, String(this.startedAt));

        const modal = document.getElementById("offline-projector-modal");
        const qrContainer = document.getElementById("off-qr-target");
        if (!modal || !qrContainer) return;

        modal.classList.remove("d-none");
        modal.style.display = "flex";

        const courseTitle = document.getElementById("off-projector-course-name");
        const metaInfo = document.getElementById("off-projector-meta-info");
        const badgeLabel = document.getElementById("off-badge-label");
        const refreshLabel = document.getElementById("off-refresh-label");
        const scanInstr = document.getElementById("off-scan-instr");
        const endBtnText = document.getElementById("btn-end-offline-text");
        const roomName = course.room || (this.isArabic ? "مدرج رئيسي" : "Main Hall");
        const creditEl = document.getElementById("off-projector-credit-text");

        if (this.isArabic) {
            if (courseTitle) courseTitle.innerText = `${course.courseName} (${course.courseCode})`;
            if (metaInfo) metaInfo.innerText = `قاعة ${roomName} — محاضرة #${this.lectureNumber} — جامعة مايو بالقاهرة`;
            if (badgeLabel) badgeLabel.innerText = "جلسة حضور مشفرة بدون إنترنت";
            if (refreshLabel) refreshLabel.innerText = "يتجدد الرمز تلقائياً خلال:";
            if (scanInstr) scanInstr.innerText = "وجّه كاميرا هاتفك نحو الرمز وسجل رقمك الجامعي لتثبيت الحضور";
            if (endBtnText) endBtnText.innerText = "إنهاء جلسة الحضور";
            if (creditEl) creditEl.innerText = "تم تصميم وتنفيذ البرنامج بواسطة فريق عمل من كلية الحاسبات والذكاء الاصطناعي جامعة مايو بالقاهرة";
        } else {
            if (courseTitle) courseTitle.innerText = `${course.courseName} (${course.courseCode})`;
            if (metaInfo) metaInfo.innerText = `Room: ${roomName} — Lecture #${this.lectureNumber} — May University in Cairo`;
            if (badgeLabel) badgeLabel.innerText = "Offline Time-Synced Session";
            if (refreshLabel) refreshLabel.innerText = "Code refreshes in:";
            if (scanInstr) scanInstr.innerText = "Point your phone camera at the code and submit your ID";
            if (endBtnText) endBtnText.innerText = "End Attendance Session";
            if (creditEl) creditEl.innerText = "Designed and developed by Faculty of Computers & AI, May University in Cairo";
        }

        const progressEl = document.getElementById("off-countdown-progress");
        const secondsEl = document.getElementById("off-countdown-seconds");

        // 10 ثوانٍ للتجديد
        const refreshDuration = 10;
        this.secondsRemaining = refreshDuration;

        const renderCode = async () => {
            try {
                const timeSlot = Math.floor(Date.now() / (refreshDuration * 1000));
                const rawSign = `${this.sessionId}_${timeSlot}_${this.lectureNumber}`;
                const tokenHash = await generateHmacToken(this.secretKey, rawSign);

                // كود رابط خفيف قياسي وسريع (Compact URL) لا يفيض ولا يكسر مكتبة qrcodejs
                const studentBaseUrl = (window.CONFIG && window.CONFIG.urls && window.CONFIG.urls.studentPortal) || window.location.origin;
                const qrText = `${studentBaseUrl}?session=${this.sessionId}&token=${tokenHash}&course=${course.id}&lec=${this.lectureNumber}&offline=1&ts=${Date.now()}`;

                qrContainer.innerHTML = "";
                new QRCode(qrContainer, {
                    text: qrText,
                    width: 250,
                    height: 250,
                    colorDark: "#000000",
                    colorLight: "#ffffff",
                    correctLevel: QRCode.CorrectLevel.M
                });

                this.secondsRemaining = refreshDuration;
                if (progressEl) progressEl.style.width = "100%";
            } catch (err) {
                console.error("خطأ توليد باركود الأوفلاين:", err);
            }
        };

        await renderCode();

        clearInterval(this.intervalId);
        clearInterval(this.countdownId);

        // تجديد الرمز كل 10 ثوانٍ
        this.intervalId = setInterval(renderCode, refreshDuration * 1000);
        this.countdownId = setInterval(() => {
            this.secondsRemaining--;

            if (this.secondsRemaining <= 0) {
                this.secondsRemaining = refreshDuration;
            }

            const pct = (this.secondsRemaining / refreshDuration) * 100;
            if (progressEl) {
                progressEl.style.width = `${pct}%`;
                if (this.secondsRemaining <= 3) progressEl.style.background = "#DC2626";
                else if (this.secondsRemaining <= 5) progressEl.style.background = "#F59E0B";
                else progressEl.style.background = "#C59B27";
            }

            if (secondsEl) {
                const secStr = this.secondsRemaining < 10 ? '0' + this.secondsRemaining : this.secondsRemaining;
                secondsEl.innerText = this.isArabic ? `${secStr} ثانية` : `${secStr}s`;
            }
        }, 1000);
    }

    // 3. إنهاء الجلسة وحفظ المحاضرة
    endSession() {
        clearInterval(this.intervalId);
        clearInterval(this.countdownId);

        const modal = document.getElementById("offline-projector-modal");
        if (modal) {
            modal.classList.add("d-none");
            modal.style.display = "none";
        }

        const course = this.activeCourse;
        if (!course || !this.sessionId) return;

        const doctorUid = (window.AppState && window.AppState.currentDoctor && window.AppState.currentDoctor.uid) || "";
        const doctorName = (window.AppState && window.AppState.currentDoctor && (window.AppState.currentDoctor.name || window.AppState.currentDoctor.email)) || "Faculty Member";
        const todayStr = new Date().toLocaleDateString("en-CA");

        const isTA = (window.AppState && window.AppState.currentDoctor && window.AppState.currentDoctor.role === "ta");
        const sessionObj = {
            id: this.sessionId,
            sessionId: this.sessionId,
            courseId: course.id,
            courseName: course.courseName,
            courseCode: course.courseCode,
            room: this.room || course.room || "Room A108",
            lectureNumber: this.lectureNumber,
            status: "closed",
            startedAtDate: todayStr,
            doctorId: doctorUid,
            doctorName: doctorName,
            hostRole: isTA ? "ta" : "doctor",
            sessionType: this.sessionType || (isTA ? "section" : "lecture"),
            group: this.group || "",
            startTime: { seconds: Math.floor((this.startedAt || Date.now()) / 1000) },
            qrOffline: true
        };

        if (!window.AppState.sessions) window.AppState.sessions = [];
        const si = window.AppState.sessions.findIndex(s => s.id === this.sessionId);
        if (si >= 0) window.AppState.sessions[si] = sessionObj;
        else window.AppState.sessions.push(sessionObj);
        localStorage.setItem("muc_offline_sessions", JSON.stringify(window.AppState.sessions));

        const queuePayload = {
            id: this.sessionId,
            offlineSecret: this.secretKey,
            courseId: course.id,
            courseName: course.courseName,
            courseCode: course.courseCode,
            room: course.room || "Room A108",
            lectureNumber: this.lectureNumber,
            presentStudents: [],
            kind: "qr",
            sessionType: this.sessionType || (isTA ? "section" : "lecture"),
            hostRole: isTA ? "ta" : "doctor",
            group: this.group || "",
            startedAt: this.startedAt || Date.now(),
            startedAtDate: todayStr,
            doctorId: doctorUid,
            doctorName: doctorName,
            savedAt: new Date().toISOString()
        };

        const queue = JSON.parse(localStorage.getItem("muc_offline_queue") || "[]");
        const qi = queue.findIndex(q => q.id === queuePayload.id);
        if (qi >= 0) queue[qi] = queuePayload; else queue.push(queuePayload);
        localStorage.setItem("muc_offline_queue", JSON.stringify(queue));

        if (window.populateDashboardUI) window.populateDashboardUI();
        if (window.renderCourseSheet) window.renderCourseSheet();

        const isEn = !this.isArabic;
        const typeLabel = this.sessionType === "lab" 
            ? (isEn ? "Lab" : "معمل") 
            : (this.sessionType === "section" ? (isEn ? "Section" : "سكشن") : (isEn ? "Lecture" : "محاضرة"));

        const successMsg = isEn
            ? `✅ ${typeLabel} #${this.lectureNumber} ended & saved! Records will sync automatically when students connect.`
            : `✅ تم إنهاء وحفظ ${typeLabel} #${this.lectureNumber} بنجاح! وسيرتفع حضور الطلاب تلقائياً عند اتصالهم بالإنترنت.`;

        if (typeof window.showToast === "function") {
            window.showToast(successMsg, "success");
        }

        if (navigator.onLine && window.syncOfflineQueue) {
            window.syncOfflineQueue();
        }

        // تم مسح كود الـ upload tracker نهائياً من هنا لعدم ظهوره مجدداً
        localStorage.removeItem("muc_trk_last");
    }
}

const projectorManager = new MasterOfflineProjector();

