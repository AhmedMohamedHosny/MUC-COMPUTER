/**
 * MUC Attendance System - Service Worker (Full Offline Engine v9.0)
 * May University in Cairo (MUC)
 */

const CACHE_NAME = "muc-csai-v17.13.1";

// جميع ملفات النظام بدون استثناء لضمان تشغيل الأوفلاين 100%  
const ASSETS_TO_CACHE = [
    "./",
    "./index.html",
    "./assets/css/style.css",
    "./js/script.js",
    "./js/firebase.js",
    "./js/config.js",
    "./js/course-mgmt.js",
    "./js/offline-qr-engine.js",
    "./assets/images/logo.jpg",
    "./manifest.json",
    "./assets/images/MUC.png",
    "./assets/images/may.jpg",
    "./js/cf-app.js",
    "./js/cf-auth.js",
    "./js/cf-firestore.js",
    "./js/csai-anticheat.js",
    "./js/csai-doctor-lms.js",
    "./js/csai-doctor-workspace.js",
    "./js/csai-portal-experience.js",
    "./js/csai-console-shield.js",
    "./js/csai-doctor-ui-polish.js",
    "./js/csai-export-guard.js",
    "./js/csai-admin-monitor.js",
    "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css",
    "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js",
    "https://cdn.jsdelivr.net/npm/chart.js",
    "https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js"
];

// 1. تثبيت الكاش وتحميل كافة الملفات فوراً في الخلفية
self.addEventListener("install", (e) => {
    e.waitUntil(
        caches.open(CACHE_NAME).then(async (cache) => {
            for (const asset of ASSETS_TO_CACHE) {
                try {
                    await cache.add(asset);
                } catch (err) {
                    console.warn(`تخطي كاش ملف: ${asset}`);
                }
            }
        })
    );
    self.skipWaiting();
});

// 2. تفعيل السيرفس وركر ومسح الكاشات القديمة
self.addEventListener("activate", (e) => {
    e.waitUntil(
        caches.keys().then((keys) => {
            return Promise.all(
                keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
            );
        })
    );
    self.clients.claim();
});

// 3. اعتراض الطلبات وتوفير الموقع أوفلاين بدون أي شاشة خطأ نهائياً
self.addEventListener("fetch", (e) => {
    const url = e.request.url;

    // استثناء سيرفرات قواعد البيانات والـ API السحابية (فايربيز يديرها بكاشه الخاص)
    const isFirebaseApi = url.includes("firestore.googleapis.com") || 
                          url.includes("identitytoolkit.googleapis.com") || 
                          url.includes("securetoken.googleapis.com");

    if (isFirebaseApi || url.includes("/api/") || url.includes("workers.dev") || e.request.method !== "GET") {
        return;
    }

    // أ) في حالة فتح الموقع أو عمل ريفريش (Navigation Request)
    if (e.request.mode === "navigate") {
        e.respondWith(
            fetch(e.request, { cache: "no-cache" })
                .then((res) => {
                    if (res && res.status === 200) {
                        const resClone = res.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(e.request, resClone));
                    }
                    return res;
                })
                .catch(async () => {
                    // لو النت فاصل: نُرجع index.html بكود 200 OK فوراً لمنع شاشة You're offline
                    const cachedNav = await caches.match(e.request);
                    if (cachedNav) return cachedNav;

                    return (await caches.match("./index.html")) || 
                           (await caches.match("./")) || 
                           (await caches.match("/index.html"));
                })
        );
        return;
    }

    // ب) في حالة طلب الملفات (CSS, JS, صور, مكاتب)
    e.respondWith(
        caches.match(e.request).then((cachedResponse) => {
            // لو الملف موجود في الكاش نُرجعه فوراً بدون انتظار
            if (cachedResponse) {
                // تحديث صامت في الخلفية لو وُجد اتصال بالإنترنت
                fetch(e.request).then((networkRes) => {
                    if (networkRes && networkRes.status === 200) {
                        caches.open(CACHE_NAME).then((cache) => cache.put(e.request, networkRes));
                    }
                }).catch(() => {});
                return cachedResponse;
            }

            // لو لم يوجد في الكاش، نطلبه من الشبكة ونخزنه للمرات القادمة
            return fetch(e.request)
                .then((networkRes) => {
                    if (networkRes && networkRes.status === 200) {
                        const resClone = networkRes.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(e.request, resClone));
                    }
                    return networkRes;
                })
                .catch(() => {
                    return new Response("", { status: 408, statusText: "Offline" });
                });
        })
    );
});
