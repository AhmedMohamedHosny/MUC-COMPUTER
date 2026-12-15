/**
 * MUC Attendance Management System
 * Production Configuration
 */
export const CONFIG = {
    firebaseConfig: {
        apiKey: "AIzaSyCGnV3fa6ztAR5tpeXBmXHSwt3-eG1sqyc",
        authDomain: "muc-attend.firebaseapp.com",
        projectId: "muc-attend",
        storageBucket: "muc-attend.firebasestorage.app",
        messagingSenderId: "330133047470",
        appId: "1:330133047470:web:6ceb94e6ebd9cc11d5453f",
        measurementId: "G-JM1GF1VYK6"
    },
    // الروابط الرسمية للمنظومة على Vercel
    urls: {
        studentPortal: "https://attendance-muc-student.vercel.app/" // رابط بوابة الطالب على Vercel
    },
    semester: {
        name: "الفصل الدراسي الأول 2026/2027"
    },
    attendance: {
        qrRefreshIntervalMs: 15000, // 15 ثانية (مانع الغش عبر واتساب)
        lateThresholdMinutes: 15,
        statuses: {
            PRESENT: "Present",
            LATE: "Late",
            ABSENT: "Absent",
            EXCUSED: "Excused"
        }
    },
    preferences: {
        defaultLanguage: "ar",
        defaultTheme: "light",
        autoLockSessionAfterHours: 4
    }
};
