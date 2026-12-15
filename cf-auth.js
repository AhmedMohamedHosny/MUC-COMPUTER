import { CONFIG } from "./config.js";

const API = CONFIG.apiBaseUrl;
const TOKEN_KEY = "muc_csai_jwt";
const USER_KEY = "muc_csai_user";

export const browserLocalPersistence = { type: "LOCAL" };
export const browserSessionPersistence = { type: "SESSION" };
export const inMemoryPersistence = { type: "NONE" };

let activeStorage = localStorage;
const listeners = new Set();

function loadStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || "";
}

function saveSession(token, user) {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
  if (token && user) {
    activeStorage.setItem(TOKEN_KEY, token);
    activeStorage.setItem(USER_KEY, JSON.stringify(user));
  }
  primaryAuth.currentUser = user || null;
  listeners.forEach((cb) => { try { cb(primaryAuth.currentUser); } catch (e) { console.error(e); } });
}

const primaryAuth = {
  _isSecondary: false,
  currentUser: loadStoredUser(),
};

export function getAuth(app) {
  if (app && app.name && app.name !== "[DEFAULT]") {
    return { _isSecondary: true, currentUser: null };
  }
  return primaryAuth;
}

export async function setPersistence(auth, persistence) {
  activeStorage = persistence === browserSessionPersistence ? sessionStorage : localStorage;
}

export function onAuthStateChanged(auth, callback) {
  if (auth && auth._isSecondary) {
    queueMicrotask(() => callback(auth.currentUser));
    return () => {};
  }
  listeners.add(callback);
  queueMicrotask(async () => {
    const token = getStoredToken();
    if (token) {
      try {
        const res = await fetch(`${API}/api/auth/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          primaryAuth.currentUser = data.user || null;
        } else if (res.status === 401) {
          saveSession(null, null);
          return;
        }
      } catch { /* keep cached user offline */ }
    }
    callback(primaryAuth.currentUser);
  });
  return () => listeners.delete(callback);
}

function makeAuthError(code, message) {
  const err = new Error(message || code);
  err.code = code || "auth/internal-error";
  return err;
}

export async function signInWithEmailAndPassword(auth, email, password) {
  const res = await fetch(`${API}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  if (!res.ok) throw makeAuthError(data.error || "auth/invalid-credential", data.message);
  if (auth && auth._isSecondary) {
    auth.currentUser = data.user;
  } else {
    saveSession(data.token, data.user);
  }
  return { user: data.user };
}

export async function signInAnonymously(auth) {
  const res = await fetch(`${API}/api/auth/anon`, { method: "POST" });
  const data = await res.json();
  if (!res.ok) throw makeAuthError("auth/operation-not-allowed", data.error);
  if (auth && auth._isSecondary) {
    auth.currentUser = data.user;
  } else {
    saveSession(data.token, data.user);
  }
  return { user: data.user };
}

export async function signOut(auth) {
  if (auth && auth._isSecondary) {
    auth.currentUser = null;
    return;
  }
  saveSession(null, null);
}

export async function createUserWithEmailAndPassword(auth, email, password, role = "doctor") {
  const token = getStoredToken();
  const res = await fetch(`${API}/api/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify({ email, password, role })
  });
  const data = await res.json();
  if (!res.ok) throw makeAuthError(data.error || "auth/operation-not-allowed", data.message);
  if (auth && auth._isSecondary) auth.currentUser = data.user;
  return { user: data.user };
}

export class EmailAuthProvider {
  static credential(email, password) {
    return { providerId: "password", email, password };
  }
}

export async function reauthenticateWithCredential(user, credential) {
  return await signInWithEmailAndPassword(primaryAuth, credential.email, credential.password);
}

export async function updatePassword(user, newPassword) {
  const token = getStoredToken();
  const res = await fetch(`${API}/api/auth/change-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify({ newPassword })
  });
  const data = await res.json();
  if (!res.ok) throw makeAuthError(data.error || "auth/requires-recent-login", data.message);
  return true;
}

export async function sendPasswordResetEmail(auth, email) {
  throw makeAuthError("auth/admin-reset-required", "في منظومة Cloudflare يتم إعادة تعيين كلمة المرور عبر مسؤول الكلية مباشرة.");
}

export async function getIdToken() {
  return getStoredToken();
}
