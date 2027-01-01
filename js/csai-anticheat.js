import { CONFIG } from "./config.js";
import { getStoredToken } from "./cf-auth.js";

const API = CONFIG.apiBaseUrl;

const SHAPE_SVGS = {
  triangle: (c) => `<svg viewBox="0 0 64 64" width="44" height="44"><polygon points="32,6 60,56 4,56" fill="${c}" stroke="#fff" stroke-width="3"/></svg>`,
  circle: (c) => `<svg viewBox="0 0 64 64" width="44" height="44"><circle cx="32" cy="32" r="25" fill="${c}" stroke="#fff" stroke-width="3"/></svg>`,
  star: (c) => `<svg viewBox="0 0 64 64" width="44" height="44"><polygon points="32,4 40,22 60,24 45,37 49,57 32,47 15,57 19,37 4,24 24,22" fill="${c}" stroke="#fff" stroke-width="3"/></svg>`,
  square: (c) => `<svg viewBox="0 0 64 64" width="44" height="44"><rect x="10" y="10" width="44" height="44" rx="8" fill="${c}" stroke="#fff" stroke-width="3"/></svg>`,
  diamond: (c) => `<svg viewBox="0 0 64 64" width="44" height="44"><polygon points="32,4 60,32 32,60 4,32" fill="${c}" stroke="#fff" stroke-width="3"/></svg>`,
  heart: (c) => `<svg viewBox="0 0 64 64" width="44" height="44"><path d="M32 56S8 41 8 22a13 13 0 0 1 24-7 13 13 0 0 1 24 7c0 19-24 34-24 34z" fill="${c}" stroke="#fff" stroke-width="3"/></svg>`,
  hexagon: (c) => `<svg viewBox="0 0 64 64" width="44" height="44"><polygon points="32,4 56,18 56,46 32,60 8,46 8,18" fill="${c}" stroke="#fff" stroke-width="3"/></svg>`,
  moon: (c) => `<svg viewBox="0 0 64 64" width="44" height="44"><path d="M44 48A22 22 0 1 1 32 8a17 17 0 0 0 18 32 22 22 0 0 1-6 8z" fill="${c}" stroke="#fff" stroke-width="3"/></svg>`,
  pentagon: (c) => `<svg viewBox="0 0 64 64" width="44" height="44"><polygon points="32,5 59,24 49,56 15,56 5,24" fill="${c}" stroke="#fff" stroke-width="3"/></svg>`,
  shield: (c) => `<svg viewBox="0 0 64 64" width="44" height="44"><path d="M32 5L54 14v17c0 15-10 24-22 28C20 55 10 46 10 31V14z" fill="${c}" stroke="#fff" stroke-width="3"/></svg>`
};

let activeSessionId = null;
let pollTimer = null;
let lastPin = "";
let lastPulseId = "";
let currentGeoEnforced = true;

function authHeaders() {
  const token = getStoredToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

function speakDigits(pin) {
  if (!pin || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(pin).split("").join(" "));
    u.lang = "en-US";
    u.rate = 0.85;
    window.speechSynthesis.speak(u);
  } catch {}
}

function ensureAntiCheatUI(target) {
  let pinBox = document.getElementById("qr-dynamic-pin");
  if (!pinBox) {
    pinBox = document.createElement("div");
    pinBox.id = "qr-dynamic-pin";
    pinBox.style.cssText =
      "font-size:34px;font-weight:900;color:#F59E0B;letter-spacing:10px;text-align:center;margin-bottom:8px;background:rgba(15,23,42,0.92);padding:10px 18px;border-radius:12px;border:2px dashed #F59E0B;font-family:monospace;cursor:pointer;user-select:none;";
    pinBox.title = "اضغط لسماع الـ PIN صوتياً";
    pinBox.onclick = () => speakDigits(lastPin);
    target.parentNode.insertBefore(pinBox, target);
  }

  let pulseBox = document.getElementById("csai-pulse-box");
  if (!pulseBox) {
    pulseBox = document.createElement("div");
    pulseBox.id = "csai-pulse-box";
    pulseBox.style.cssText =
      "display:flex;align-items:center;justify-content:center;gap:14px;padding:10px 16px;margin-bottom:10px;border-radius:12px;background:#0f172a;border:2px solid #334155;color:#fff;font-family:inherit;flex-wrap:wrap;";
    target.parentNode.insertBefore(pulseBox, target);
  }

  let geoBar = document.getElementById("csai-geo-bar");
  if (!geoBar) {
    geoBar = document.createElement("div");
    geoBar.id = "csai-geo-bar";
    geoBar.style.cssText =
      "display:flex;align-items:center;justify-content:center;gap:10px;margin-bottom:10px;flex-wrap:wrap;";
    geoBar.innerHTML = `
      <button type="button" id="csai-geo-toggle-btn" style="padding:6px 14px;border-radius:999px;border:none;font-weight:700;font-size:13px;cursor:pointer;background:#16A34A;color:#fff;">
        📍 نطاق جامعة مايو (450م): مفعّل
      </button>
      <span style="font-size:12px;color:#94a3b8;font-weight:600;">⚡ PIN كل 10ث • نبض بصري كل 2.5ث</span>
    `;
    target.parentNode.insertBefore(geoBar, target);
    document.getElementById("csai-geo-toggle-btn").onclick = () => toggleGeo();
  }
  let timingBar = document.getElementById("csai-timing-bar");
  if (!timingBar) {
    currentPinWindowSec = readDoctorQrIntervalSec();
    timingBar = document.createElement("div");
    timingBar.id = "csai-timing-bar";
    timingBar.style.cssText = "display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;margin:6px auto 10px;font-size:12px;color:#cbd5e1;direction:rtl;";
    const pinOpts = [10, 15, 20, 25, 30, 45, 60];
    if (!pinOpts.includes(currentPinWindowSec)) pinOpts.push(currentPinWindowSec);
    pinOpts.sort((a, b) => a - b);
    const pulseOpts = [2.5, 4, 5, 8, 10, 15, 20];
    if (!pulseOpts.includes(currentPulseWindowSec)) pulseOpts.push(currentPulseWindowSec);
    pulseOpts.sort((a, b) => a - b);

    timingBar.innerHTML = `
      <label style="display:inline-flex;align-items:center;gap:5px;background:#1e293b;border:1px solid #334155;padding:4px 9px;border-radius:999px;">
        <span>⏱️ مدة الـ PIN والـ QR:</span>
        <select id="csai-pin-sec-sel" style="background:#0f172a;color:#f59e0b;border:1px solid #475569;border-radius:6px;padding:2px 6px;font-weight:800;cursor:pointer;">
          ${pinOpts.map((v) => `<option value="${v}" ${v === currentPinWindowSec ? "selected" : ""}>${v} ثانية</option>`).join("")}
        </select>
      </label>
      <label style="display:inline-flex;align-items:center;gap:5px;background:#1e293b;border:1px solid #334155;padding:4px 9px;border-radius:999px;">
        <span>🎨 مدة الشكل واللون:</span>
        <select id="csai-pulse-sec-sel" style="background:#0f172a;color:#38bdf8;border:1px solid #475569;border-radius:6px;padding:2px 6px;font-weight:800;cursor:pointer;">
          ${pulseOpts.map((v) => `<option value="${v}" ${v === currentPulseWindowSec ? "selected" : ""}>${v} ثانية</option>`).join("")}
        </select>
      </label>`;
    target.parentNode.insertBefore(timingBar, target);
    document.getElementById("csai-pin-sec-sel").onchange = (e) => updateTiming(Number(e.target.value), currentPulseWindowSec);
    document.getElementById("csai-pulse-sec-sel").onchange = (e) => updateTiming(currentPinWindowSec, Number(e.target.value));
  }
  return { pinBox, pulseBox };
}

function updateGeoButton() {
  const btn = document.getElementById("csai-geo-toggle-btn");
  if (!btn) return;
  if (currentGeoEnforced) {
    btn.style.background = "#16A34A";
    btn.textContent = "📍 نطاق جامعة مايو (450م): مفعّل";
  } else {
    btn.style.background = "#DC2626";
    btn.textContent = "⚠️ التحقق من الموقع: متوقف مؤقتاً";
  }
}


let currentPinWindowSec = 15;
let currentPulseWindowSec = Number(localStorage.getItem("muc_csai_pulse_sec") || "5");
let timingSyncedForSession = "";
let lastLiveData = null;

function readDoctorQrIntervalSec() {
  const inp = document.getElementById("setting-qr-interval");
  if (inp && Number(inp.value) >= 5) return Number(inp.value);
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !/setting|config|pref/i.test(k)) continue;
      const parsed = JSON.parse(localStorage.getItem(k) || "null");
      if (parsed && Number(parsed.qrIntervalSec) >= 5) return Number(parsed.qrIntervalSec);
    }
  } catch {}
  return 15;
}

async function updateTiming(pinSec, pulseSec) {
  if (!activeSessionId) return;
  const nextPin = Math.max(5, Math.min(120, Number(pinSec) || currentPinWindowSec));
  const nextPulse = Math.max(2, Math.min(60, Number(pulseSec) || currentPulseWindowSec));
  currentPinWindowSec = nextPin;
  currentPulseWindowSec = nextPulse;
  localStorage.setItem("muc_csai_pulse_sec", String(nextPulse));

  const qrInp = document.getElementById("setting-qr-interval");
  if (qrInp && Number(qrInp.value) !== nextPin) {
    qrInp.value = String(nextPin);
    qrInp.dispatchEvent(new Event("change", { bubbles: true }));
  }
  if (localSessionCfg && localSessionCfg.sessionId === activeSessionId) {
    localSessionCfg.pinWindowMs = nextPin * 1000;
    localSessionCfg.pulseWindowMs = nextPulse * 1000;
  }
  try {
    await fetch(`${API}/api/session/update-timing`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ sessionId: activeSessionId, pinWindowSec: nextPin, pulseWindowSec: nextPulse })
    });
  } catch (e) { console.error("Timing update failed:", e); }
}

function findVisibleZoomOverlay() {
  const zoomText = document.getElementById("qr-zoom-level-text");
  if (!zoomText || zoomText.offsetParent === null) return null;
  let node = zoomText.parentElement;
  for (let i = 0; i < 8 && node; i++) {
    const st = getComputedStyle(node);
    if (st.position === "fixed" && node.offsetWidth > 300) return node;
    node = node.parentElement;
  }
  return zoomText.closest("[id*='zoom'], [class*='zoom'], [class*='modal']") || zoomText.parentElement?.parentElement || null;
}

function syncZoomOverlay(data, secLeft, pulseSecLeft, pulseSvg, mainQrTarget) {
  const modal = findVisibleZoomOverlay();
  if (!modal || !data) return;

  // 1. تعبئة صندوق LECTURE QUICK PIN بالرقم الحي (بدل الشرط - - - - - -)
  let pinContainer = modal.querySelector("#csai-zoom-pin-live");
  if (!pinContainer) {
    const dashed = Array.from(modal.querySelectorAll("div")).find((d) => {
      const s = getComputedStyle(d);
      return s.borderStyle === "dashed" && d.offsetHeight >= 40 && d.offsetHeight <= 180;
    });
    if (dashed) {
      dashed.innerHTML = `<div id="csai-zoom-pin-live" style="text-align:center;width:100%;"></div>`;
      pinContainer = dashed.querySelector("#csai-zoom-pin-live");
    }
  }
  if (pinContainer) {
    const spaced = String(data.pin || "").split("").join(" ");
    pinContainer.innerHTML = `
      <div style="font-size:clamp(34px,5vw,56px);font-weight:900;letter-spacing:10px;color:#f59e0b;font-family:monospace;line-height:1.15;">${spaced}</div>
      <div style="font-size:13px;color:#cbd5e1;font-weight:700;margin-top:4px;">يتجدد مع الـ QR خلال ${secLeft} ثانية (كل ${Math.round((data.pinWindowMs || 15000)/1000)}ث)</div>`;
  }

  // 2. إضافة وتحديث كارت الشكل واللون البصري بحجم كبير داخل شاشة التكبير
  let zPulse = modal.querySelector("#csai-zoom-pulse-live");
  if (!zPulse) {
    const zoomControls = document.getElementById("qr-zoom-level-text")?.parentElement;
    zPulse = document.createElement("div");
    zPulse.id = "csai-zoom-pulse-live";
    zPulse.style.cssText = "display:flex;align-items:center;justify-content:center;gap:16px;padding:12px 24px;border-radius:16px;margin:10px auto 12px;max-width:440px;width:92%;background:rgba(15,23,42,0.92);transition:border-color 0.2s;";
    if (zoomControls && zoomControls.parentNode) {
      zoomControls.parentNode.insertBefore(zPulse, zoomControls);
    } else {
      modal.appendChild(zPulse);
    }
  }
  if (zPulse && data.pulse) {
    const bigSvg = String(pulseSvg || "").replace(/width="44"/g, 'width="56"').replace(/height="44"/g, 'height="56"');
    zPulse.style.border = `2.5px solid ${data.pulse.color}`;
    zPulse.style.boxShadow = `0 0 22px ${data.pulse.color}55`;
    zPulse.innerHTML = `
      <div style="flex-shrink:0;">${bigSvg}</div>
      <div style="text-align:right;">
        <div style="font-size:12px;color:#94a3b8;font-weight:700;">الشكل واللون المطلوب الآن (يتجدد خلال ${pulseSecLeft}ث)</div>
        <div style="font-size:26px;font-weight:900;color:${data.pulse.color};line-height:1.2;">${data.pulse.labelAr}</div>
        <div style="font-size:13px;color:#e2e8f0;font-weight:700;">${data.pulse.labelEn}</div>
      </div>`;
  }

  // 3. مزامنة صورة الـ QR المكبّرة + شريط العد التنازلي أسفل شاشة التكبير
  const pinKey = String(data.pin || "") + "_" + String(data.pulse?.id || "");
  const zoomQrBox = Array.from(modal.querySelectorAll("div")).find((d) => {
    if (d.id === "csai-zoom-pulse-live" || d.id === "csai-zoom-pin-live") return false;
    return (d.querySelector("canvas") || d.querySelector("img")) && d.offsetWidth >= 220 && d.offsetWidth <= 760 && d.offsetHeight >= 220;
  });
  if (zoomQrBox && zoomQrBox.dataset.lastPinKey !== pinKey && mainQrTarget) {
    const srcImg = mainQrTarget.querySelector("img");
    const srcCanvas = mainQrTarget.querySelector("canvas");
    const dstImg = zoomQrBox.querySelector("img");
    const dstCanvas = zoomQrBox.querySelector("canvas");
    if (srcImg && srcImg.src && dstImg) {
      dstImg.src = srcImg.src;
      zoomQrBox.dataset.lastPinKey = pinKey;
    } else if (srcCanvas && dstCanvas) {
      try {
        const ctx = dstCanvas.getContext("2d");
        dstCanvas.width = srcCanvas.width;
        dstCanvas.height = srcCanvas.height;
        ctx.drawImage(srcCanvas, 0, 0);
        zoomQrBox.dataset.lastPinKey = pinKey;
      } catch {}
    } else if (typeof renderDynamicQR === "function") {
      try {
        renderDynamicQR(zoomQrBox, activeSessionId, data.pin, data.pulse?.id || "");
        zoomQrBox.dataset.lastPinKey = pinKey;
      } catch {}
    }
  }

  // تحديث عدّاد "Code refreshes in: XXs" داخل شاشة التكبير ليتطابق مع الـ PIN
  const secStr = String(secLeft).padStart(2, "0") + "s";
  modal.querySelectorAll("*").forEach((el) => {
    if (el.children.length === 0 && /Code refreshes in:/i.test(el.textContent || "")) {
      el.textContent = "Code refreshes in: " + secStr;
    }
  });
}

setInterval(() => {
  if (lastLiveData && activeSessionId) {
    const mainTarget = document.getElementById("qrcode") || document.getElementById("qr-code-container") || document.querySelector("#qr-dynamic-pin")?.nextElementSibling?.nextElementSibling?.nextElementSibling;
    const now = Date.now();
    const pWin = Number(lastLiveData.pinWindowMs) || 15000;
    const sWin = Number(lastLiveData.pulseWindowMs) || 5000;
    const secLeft = Math.max(1, Math.ceil((pWin - (now % pWin)) / 1000));
    const pulseLeft = Math.max(1, Math.ceil((sWin - (now % sWin)) / 1000));
    const svg = (SHAPE_SVGS[lastLiveData.pulse?.shape] || SHAPE_SVGS.circle)(lastLiveData.pulse?.color || "#fff");
    syncZoomOverlay(lastLiveData, secLeft, pulseLeft, svg, mainTarget);
  }
}, 400);

async function toggleGeo() {
  if (!activeSessionId) return;
  const nextState = !currentGeoEnforced;
  try {
    const res = await fetch(`${API}/api/session/toggle-geo`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ sessionId: activeSessionId, geoEnforced: nextState })
    });
    if (res.ok) {
      currentGeoEnforced = nextState;
      updateGeoButton();
    }
  } catch (e) {
    console.error("Geo toggle failed:", e);
  }
}

function renderDynamicQR(target, sessionId, pin, pulseId) {
  const base = (CONFIG.urls && CONFIG.urls.studentPortal) || window.location.origin;
  const qrUrl = `${base}?session=${encodeURIComponent(sessionId)}&pin=${encodeURIComponent(pin)}&pulse=${encodeURIComponent(pulseId)}`;
  target.innerHTML = "";
  if (typeof window.QRCode === "function") {
    new window.QRCode(target, {
      text: qrUrl,
      width: 240,
      height: 240,
      colorDark: "#0f172a",
      colorLight: "#ffffff",
      correctLevel: window.QRCode.CorrectLevel ? window.QRCode.CorrectLevel.M : 0
    });
  }
}

// MUC_ZERO_POLL_HMAC_V10: Compute exact server PIN & Visual Pulse locally via WebCrypto (Saves ~45,000 Worker reqs/day!)
const LOCAL_PULSES = [
  { id: "green_triangle", color: "#16A34A", shape: "triangle", labelAr: "مثلث أخضر", labelEn: "Green Triangle" },
  { id: "blue_circle", color: "#2563EB", shape: "circle", labelAr: "دائرة زرقاء", labelEn: "Blue Circle" },
  { id: "yellow_star", color: "#EAB308", shape: "star", labelAr: "نجمة صفراء", labelEn: "Yellow Star" },
  { id: "red_square", color: "#DC2626", shape: "square", labelAr: "مربع أحمر", labelEn: "Red Square" },
  { id: "purple_diamond", color: "#9333EA", shape: "diamond", labelAr: "معين بنفسجي", labelEn: "Purple Diamond" },
  { id: "pink_heart", color: "#EC4899", shape: "heart", labelAr: "قلب وردي", labelEn: "Pink Heart" },
  { id: "cyan_hexagon", color: "#06B6D4", shape: "hexagon", labelAr: "سداسي سماوي", labelEn: "Cyan Hexagon" },
  { id: "orange_moon", color: "#F97316", shape: "moon", labelAr: "هلال برتقالي", labelEn: "Orange Crescent" },
  { id: "teal_pentagon", color: "#0D9488", shape: "pentagon", labelAr: "خماسي فيروزي", labelEn: "Teal Pentagon" },
  { id: "slate_shield", color: "#64748B", shape: "shield", labelAr: "درع رمادي", labelEn: "Gray Shield" }
];
const _acEnc = new TextEncoder();
let localSessionCfg = null; // { sessionId, pinSecret, cryptoKey, pinWindowMs, pulseWindowMs, clockOffsetMs, syncedAt }
let localFetching = false;

async function _localHmacBytes(cryptoKey, message) {
  return new Uint8Array(await crypto.subtle.sign("HMAC", cryptoKey, _acEnc.encode(message)));
}
async function _localComputePin(cryptoKey, slot) {
  const bytes = await _localHmacBytes(cryptoKey, `pin:${slot}`);
  const num = ((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0;
  return String(num % 1000000).padStart(6, "0");
}
async function _localComputePulse(cryptoKey, slot) {
  const bytes = await _localHmacBytes(cryptoKey, `pulse:${slot}`);
  return LOCAL_PULSES[bytes[0] % LOCAL_PULSES.length];
}

async function syncLiveSessionFromServer() {
  if (!activeSessionId || !navigator.onLine || localFetching) return false;
  localFetching = true;
  try {
    if (timingSyncedForSession !== activeSessionId) {
      currentPinWindowSec = readDoctorQrIntervalSec();
      timingSyncedForSession = activeSessionId;
      await updateTiming(currentPinWindowSec, currentPulseWindowSec);
    }
    const t0 = Date.now();
    const res = await fetch(`${API}/api/session/live-code/${encodeURIComponent(activeSessionId)}?pinSec=${currentPinWindowSec}&pulseSec=${currentPulseWindowSec}`, {
      headers: authHeaders()
    });
    if (!res.ok) return false;
    const data = await res.json();
    const t1 = Date.now();
    const clockOffsetMs = Number(data.serverTimeMs || t1) - Math.round((t0 + t1) / 2);

    currentGeoEnforced = Boolean(data.geoEnforced);
    updateGeoButton();

    if (data.pinSecret && window.crypto && crypto.subtle) {
      const cryptoKey = await crypto.subtle.importKey(
        "raw",
        _acEnc.encode(String(data.pinSecret)),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"]
      );
      localSessionCfg = {
        sessionId: activeSessionId,
        pinSecret: data.pinSecret,
        cryptoKey,
        pinWindowMs: Number(data.pinWindowMs) || (currentPinWindowSec * 1000),
        pulseWindowMs: Number(data.pulseWindowMs) || (currentPulseWindowSec * 1000),
        clockOffsetMs,
        syncedAt: Date.now()
      };
    } else {
      localSessionCfg = null;
      applyLiveDataToUI(data);
    }
    return true;
  } catch (e) {
    console.warn("CSAI live-code sync warning:", e);
    return false;
  } finally {
    localFetching = false;
  }
}

function applyLiveDataToUI(data) {
  const target = document.getElementById("qr-canvas-target");
  if (!target || target.offsetParent === null) return;
  const { pinBox, pulseBox } = ensureAntiCheatUI(target);

  const secLeft = Math.max(1, Math.ceil((data.pinExpiresInMs || data.pinRemainingMs || 10000) / 1000));
  const pulseSecLeft = Math.max(1, Math.ceil((Number(data.pulseExpiresInMs) || 2500) / 1000));
  pinBox.innerHTML = `<span>${data.pin}</span><div style="font-size:12px;letter-spacing:0;color:#cbd5e1;margin-top:2px;">يتجدد خلال ${secLeft} ثانية (اضغط للنطق)</div>`;

  lastLiveData = data;
  if (window.AppState) window.AppState.qrSecondsRemaining = secLeft;

  if (data.pulse && data.pulse.id !== lastPulseId) {
    lastPulseId = data.pulse.id;
    const pinWinSec = Math.round((Number(data.pinWindowMs) || 15000) / 1000);
    const pulseWinSec = Number(((Number(data.pulseWindowMs) || 5000) / 1000).toFixed(1));
    const pinSel = document.getElementById("csai-pin-sec-sel");
    if (pinSel && document.activeElement !== pinSel && pinSel.querySelector(`option[value="${pinWinSec}"]`)) pinSel.value = String(pinWinSec);
    const pulseSel = document.getElementById("csai-pulse-sec-sel");
    if (pulseSel && document.activeElement !== pulseSel && pulseSel.querySelector(`option[value="${pulseWinSec}"]`)) pulseSel.value = String(pulseWinSec);
    const geoMeta = document.querySelector("#csai-geo-bar span:last-child");
    if (geoMeta) geoMeta.textContent = `⚡ PIN & QR كل ${pinWinSec}ث • نبض بصري كل ${pulseWinSec}ث`;
    const svg = (SHAPE_SVGS[data.pulse.shape] || SHAPE_SVGS.circle)(data.pulse.color);
    syncZoomOverlay(data, secLeft, pulseSecLeft, svg, target);
    pulseBox.style.borderColor = data.pulse.color;
    pulseBox.style.boxShadow = `0 0 18px ${data.pulse.color}66`;
    pulseBox.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:center;">${svg}</div>
      <div style="text-align:right;">
        <div style="font-size:11px;color:#94a3b8;">الرمز البصري المطلوب الآن</div>
        <div style="font-size:20px;font-weight:800;color:${data.pulse.color};">${data.pulse.labelAr}</div>
      </div>
    `;
  }

  if (data.pin && data.pin !== lastPin) {
    lastPin = data.pin;
    renderDynamicQR(target, activeSessionId, data.pin, data.pulse ? data.pulse.id : "");
  }
}

async function pollLiveCode() {
  if (!activeSessionId) return;
  const target = document.getElementById("qr-canvas-target");
  if (!target || target.offsetParent === null) return;

  // Sync with server ONLY once per session (or every 5 min as light clock heartbeat)
  if (!localSessionCfg || localSessionCfg.sessionId !== activeSessionId || (Date.now() - localSessionCfg.syncedAt) > 300000) {
    await syncLiveSessionFromServer();
  }
  if (!localSessionCfg || localSessionCfg.sessionId !== activeSessionId) return;

  const nowServer = Date.now() + localSessionCfg.clockOffsetMs;
  const pinWin = localSessionCfg.pinWindowMs;
  const pulseWin = localSessionCfg.pulseWindowMs;
  const curPinSlot = Math.floor(nowServer / pinWin);
  const curPulseSlot = Math.floor(nowServer / pulseWin);
  const [pin, pulse] = await Promise.all([
    _localComputePin(localSessionCfg.cryptoKey, curPinSlot),
    _localComputePulse(localSessionCfg.cryptoKey, curPulseSlot)
  ]);

  applyLiveDataToUI({
    ok: true,
    sessionId: activeSessionId,
    pin,
    pulse,
    geoEnforced: currentGeoEnforced,
    pinWindowMs: pinWin,
    pulseWindowMs: pulseWin,
    pinExpiresInMs: pinWin - (nowServer % pinWin),
    pulseExpiresInMs: pulseWin - (nowServer % pulseWin),
    serverTimeMs: nowServer
  });
}

export function startAntiCheat(sessionId) {
  if (!sessionId) return;
  const changed = activeSessionId !== sessionId;
  activeSessionId = sessionId;
  if (changed) {
    lastPin = "";
    lastPulseId = "";
    localSessionCfg = null;
  }
  pollLiveCode();
  if (!pollTimer) {
    // Runs 100% locally in browser with WebCrypto (ZERO server polling!)
    pollTimer = setInterval(pollLiveCode, 500);
  }
}

export function stopAntiCheat() {
  activeSessionId = null;
  lastPin = "";
  lastPulseId = "";
  localSessionCfg = null;
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}

// لوحة سريعة لإدارة استثناءات الموقع الجغرافي (تظهر فقط بعد تسجيل دخول الأدمن)
function isLoggedInAdminUI() {
  const token = getStoredToken();
  if (!token) return false;
  try {
    const rawUser = localStorage.getItem("muc_csai_user") || sessionStorage.getItem("muc_csai_user");
    const u = rawUser ? JSON.parse(rawUser) : null;
    if (!u || u.isAnonymous) return false;
    const isAdmin = u.role === "admin" || ["csai.dean.admin@muc.edu.eg", "muc.dean.admin@muc.edu.eg", "admin@muc.edu.eg"].includes(String(u.email || "").toLowerCase());
    if (!isAdmin) return false;
  } catch { return false; }
  const loginInput = document.getElementById("admin-email");
  if (loginInput && loginInput.offsetParent !== null) return false;
  return true;
}

function mountAdminGeoWidget() {
  if (!document.getElementById("admin-app-view")) return;

  const syncVisibility = () => {
    const shouldShow = isLoggedInAdminUI();
    let fab = document.getElementById("csai-admin-geo-fab");
    if (!shouldShow) {
      if (fab) fab.style.display = "none";
      return;
    }
    if (!fab) {
      fab = document.createElement("button");
      fab.id = "csai-admin-geo-fab";
      fab.type = "button";
      fab.textContent = "📍 استثناءات الموقع";
      fab.style.cssText =
        "position:fixed;bottom:48px;left:20px;z-index:9999;background:#0f172a;color:#fff;border:2px solid #38bdf8;border-radius:999px;padding:10px 18px;font-weight:700;font-size:13px;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,0.3);";
      document.body.appendChild(fab);

      fab.onclick = async () => {
        if (!isLoggedInAdminUI()) return;
        const res = await fetch(`${API}/api/admin/geo-exemptions`, { headers: authHeaders() });
        if (!res.ok) return alert("تعذر جلب القائمة — تأكد من تسجيل الدخول بحساب الأدمن.");
        const data = await res.json();
        const list = (data.exemptions || []).map((x) => `• ${x.student_id} (${x.reason || "بدون سبب"})`).join("\n") || "لا يوجد مستثنون حالياً.";
        const input = prompt(
          `الطلاب المستثنون من فحص الموقع الجغرافي:\n${list}\n\nلإضافة رقم جامعي اكتبه مباشرة (مثلاً 25120905)، ولحذف رقم اكتب قبله علامة - (مثلاً -25120905):`
        );
        if (!input || !input.trim()) return;
        const val = input.trim();
        if (val.startsWith("-")) {
          const sid = val.slice(1).trim();
          await fetch(`${API}/api/admin/geo-exemptions/${encodeURIComponent(sid)}`, { method: "DELETE", headers: authHeaders() });
          alert(`✅ تم إلغاء استثناء الرقم الجامعي: ${sid}`);
        } else {
          await fetch(`${API}/api/admin/geo-exemptions`, {
            method: "POST",
            headers: authHeaders(),
            body: JSON.stringify({ studentId: val, reason: "Admin exemption" })
          });
          alert(`✅ تم إضافة الرقم الجامعي (${val}) لقائمة استثناء الموقع!`);
        }
      };
    }
    fab.style.display = "inline-flex";
  };

  syncVisibility();
  setInterval(syncVisibility, 700);
}

window.CSAI_ANTI_CHEAT = {
  start: startAntiCheat,
  stop: stopAntiCheat,
  toggleGeo,
  getCurrentPin: () => lastPin,
  updateTiming
};

if (document.readyState === "loading") {
  
function mountAdminDriveWidget() { // MUC_ADMIN_DRIVE_WIDGET_V1
  if (!document.getElementById("admin-app-view")) return;
  const ensureBtn = () => {
    const ok = isLoggedInAdminUI();
    let fab = document.getElementById("csai-admin-drive-fab");
    if (!ok) { if (fab) fab.remove(); return; }
    if (fab) return;
    fab = document.createElement("button");
    fab.id = "csai-admin-drive-fab";
    fab.type = "button";
    fab.innerHTML = "☁️ تخزين Google Drive للكلية";
    fab.style.cssText = "position:fixed;bottom:78px;left:20px;z-index:9998;background:#0f172a;color:#fff;border:1px solid rgba(255,255,255,0.18);border-radius:999px;padding:10px 16px;font-size:13px;font-weight:800;cursor:pointer;box-shadow:0 8px 24px rgba(15,23,42,0.28);font-family:inherit;";
    fab.onclick = async () => {
      if (!isLoggedInAdminUI()) return;
      let curUrl = "";
      try {
        const r = await fetch(`${API}/api/lms/settings/storage`, { headers: authHeaders() });
        const d = await r.json();
        curUrl = d.gdriveBridgeUrl || "";
      } catch (_) {}
      const ov = document.createElement("div");
      ov.style.cssText = "position:fixed;inset:0;background:rgba(15,23,42,0.62);z-index:10050;display:flex;align-items:center;justify-content:center;padding:16px;";
      ov.innerHTML = `
        <div style="background:#fff;color:#0f172a;border-radius:16px;max-width:520px;width:100%;padding:22px;box-shadow:0 24px 60px rgba(0,0,0,0.3);direction:rtl;font-family:inherit;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <h3 style="margin:0;font-size:17px;font-weight:800;">☁️ إعدادات Google Drive للكلية (للمشرف فقط)</h3>
            <button id="adm-gd-x" type="button" style="border:none;background:#f1f5f9;width:30px;height:30px;border-radius:8px;cursor:pointer;font-weight:800;">✕</button>
          </div>
          <div style="background:${curUrl ? "#f0fdf4" : "#fefce8"};border:1px solid ${curUrl ? "#bbf7d0" : "#fde68a"};color:${curUrl ? "#166534" : "#92400e"};padding:9px 12px;border-radius:9px;font-size:12.5px;font-weight:700;margin-bottom:12px;">
            ${curUrl ? "✅ مربوط حالياً — جميع ملفات الدكاترة تُرفع تلقائياً إلى Google Drive." : "⚠️ غير مربوط بعد — الصق رابط MUC-Drive-Bridge مرة واحدة لكل الكلية."}
          </div>
          <label style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:5px;">رابط Google Apps Script Web App (ينتهي بـ /exec?faculty=CSAI)</label>
          <input id="adm-gd-inp" type="url" dir="ltr" value="${curUrl.replace(/"/g, "&quot;")}" placeholder="https://script.google.com/macros/s/.../exec?faculty=CSAI" style="width:100%;box-sizing:border-box;padding:10px 12px;border:1.5px solid #cbd5e1;border-radius:9px;font-size:13px;color:#0f172a;margin-bottom:10px;" />
          <div id="adm-gd-msg" style="display:none;font-size:12.5px;font-weight:700;padding:8px 10px;border-radius:8px;margin-bottom:10px;"></div>
          <div style="display:flex;justify-content:flex-end;gap:8px;">
            <button id="adm-gd-close" type="button" style="background:#e2e8f0;color:#1e293b;border:none;padding:9px 14px;border-radius:8px;font-weight:700;cursor:pointer;">إغلاق</button>
            <button id="adm-gd-save" type="button" style="background:#7f1d1d;color:#fff;border:none;padding:9px 18px;border-radius:8px;font-weight:800;cursor:pointer;">💾 حفظ للكلية كلها</button>
          </div>
        </div>`;
      document.body.appendChild(ov);
      const close = () => ov.remove();
      ov.querySelector("#adm-gd-x").onclick = close;
      ov.querySelector("#adm-gd-close").onclick = close;
      ov.querySelector("#adm-gd-save").onclick = async () => {
        const url = ov.querySelector("#adm-gd-inp").value.trim();
        const msg = ov.querySelector("#adm-gd-msg");
        const res = await fetch(`${API}/api/lms/settings/storage`, {
          method: "POST",
          headers: { ...authHeaders(), "Content-Type": "application/json" },
          body: JSON.stringify({ gdriveBridgeUrl: url })
        });
        const data = await res.json().catch(() => ({}));
        msg.style.display = "block";
        if (!res.ok) {
          msg.style.background = "#fee2e2"; msg.style.color = "#b91c1c";
          msg.textContent = "❌ " + (data.error || "تعذر الحفظ");
          return;
        }
        msg.style.background = "#dcfce7"; msg.style.color = "#166534";
        msg.textContent = "✅ تم حفظ رابط Google Drive للكلية كلها بنجاح!";
        setTimeout(close, 1100);
      };
    };
    document.body.appendChild(fab);
  };
  setInterval(ensureBtn, 1200);
  ensureBtn();
}

document.addEventListener("DOMContentLoaded", mountAdminGeoWidget);
  document.addEventListener("DOMContentLoaded", mountAdminDriveWidget);
  mountAdminDriveWidget();
} else {
  mountAdminGeoWidget();
}
