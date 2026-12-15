/**
 * MUC — Faculty of Computers & Artificial Intelligence (CSAI)
 * Cloudflare Workers + D1 Production Configuration
 */
export const CONFIG = {
  apiBaseUrl: "https://muc-csai-api.ahmedmohamedhosny100.workers.dev",
  firebaseConfig: { projectId: "muc-csai-cloudflare" },
  faculty: {
    nameAr: "كلية الحاسبات والذكاء الاصطناعي",
    nameEn: "Faculty of Computers & Artificial Intelligence",
    shortCode: "CSAI",
    defaultDepartment: "البرنامج العام — حاسبات وذكاء اصطناعي",
    departments: ["البرنامج العام — حاسبات وذكاء اصطناعي"]
  },
  geofence: {
    enabled: true,
    lat: 29.8437400,
    lng: 31.3613829,
    radiusMeters: 450
  },
  urls: {
    studentPortal: "https://muc-csai-student.pages.dev/"
  },
  semester: {
    name: "الفصل الدراسي الأول 2026/2027"
  },
  attendance: {
    qrRefreshIntervalMs: 10000,
    pinRefreshIntervalMs: 10000,
    pulseRefreshIntervalMs: 2500,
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
