const BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
let csrf = null;

/** True when VITE_API_URL points to a different origin than the page (e.g. onrender.com service -> onrender.com service).
 *  Those are different *sites*, so browsers (Safari always, Chrome increasingly, most phones) drop the login cookie.
 *  Leave VITE_API_URL empty and proxy /api through the frontend instead (see DEPLOY_RENDER.md). */
export const CROSS_SITE_API = (() => {
  try {
    if (!BASE) return false;
    const a = new URL(BASE).hostname, b = window.location.hostname;
    if (a === b) return false;
    if (a.endsWith(".onrender.com") || b.endsWith(".onrender.com")) return true;   // onrender.com is a public suffix: every service is its own "site"
    const root = (h) => h.split(".").slice(-2).join(".");                            // app.example.com + api.example.com are same-site
    return root(a) !== root(b);
  } catch { return false; }
})();
if (CROSS_SITE_API && typeof console !== "undefined") console.warn("[config] VITE_API_URL is cross-site; logins will be unreliable. Clear it and proxy /api.");

export class ApiError extends Error {
  constructor(message, { status = 0, code = "error", fields = {} } = {}) {
    super(message);
    this.status = status; this.code = code; this.fields = fields || {};
  }
}

const FALLBACK = {
  401: "Please log in to continue.", 403: "You don't have permission to do that.", 404: "We couldn't find what you were looking for.",
  429: "Too many attempts. Please wait a moment and try again.",
};

async function getCsrf() {
  if (csrf) return csrf;
  const r = await fetch(`${BASE}/api/auth/csrf/`, { credentials: "include" });
  csrf = (await r.json()).csrfToken;
  return csrf;
}
export const resetCsrf = () => { csrf = null; };

export async function api(path, { method = "GET", body, form } = {}, retried = false) {
  const headers = {};
  let payload;
  let res;
  try {
    if (method !== "GET") headers["X-CSRFToken"] = await getCsrf();
    if (form) payload = form;
    else if (body !== undefined) { headers["Content-Type"] = "application/json"; payload = JSON.stringify(body); }
    res = await fetch(`${BASE}/api${path}`, { method, headers, body: payload, credentials: "include" });
  } catch {
    throw new ApiError("We couldn't reach the server. Please check your connection and try again.", { code: "network" });
  }
  if (res.status === 204) return null;
  let data = null;
  try { data = await res.json(); } catch { /* non-JSON error page */ }
  if (res.ok && data === null) {
    // A 200 that isn't JSON = the request never reached Django (usually the /* -> index.html rewrite answered instead).
    throw new ApiError("The website couldn't reach its server (the /api route isn't forwarding to the backend). Please contact support.", { status: 502, code: "bad_response" });
  }
  if (!res.ok) {
    const e = data && data.error;
    if (res.status === 403 && /csrf/i.test(e?.message || "") && !retried) { resetCsrf(); return api(path, { method, body, form }, true); }
    const msg = e?.message || FALLBACK[res.status] || (res.status >= 500 ? "Something went wrong on our side. Please try again shortly." : "Something went wrong. Please try again.");
    throw new ApiError(msg, { status: res.status, code: e?.code, fields: e?.fields });
  }
  return data;
}

const j = (method, path, body) => api(path, { method, body });
const toForm = (obj) => {
  const f = new FormData();
  Object.entries(obj).forEach(([k, v]) => { if (v !== undefined && v !== null) f.append(k, v); });
  return f;
};

export const auth = {
  session: () => api("/auth/session/"),
  login: (b) => j("POST", "/auth/login/", b).finally(resetCsrf),
  register: (b) => j("POST", "/auth/register/", b).finally(resetCsrf),
  logout: () => j("POST", "/auth/logout/").finally(resetCsrf),
  updateMe: (b) => j("PATCH", "/auth/me/", b),
  changePassword: (b) => j("POST", "/auth/change-password/", b).finally(resetCsrf),
  forgot: (email) => j("POST", "/auth/password-reset/", { email }),
  reset: (b) => j("POST", "/auth/password-reset/confirm/", b),
};
export const site = { get: () => api("/site/") };
export const payments = {
  initialize: () => j("POST", "/payments/initialize/"),
  bank: () => j("POST", "/payments/bank/"),
  verify: (ref) => api(`/payments/verify/${encodeURIComponent(ref)}/`),
};
export const student = {
  dashboard: () => api("/student/dashboard/"),
  course: () => api("/student/course/"),
  week: (id) => api(`/student/weeks/${id}/`),
  complete: (lessonId, completed) => j("POST", `/student/lessons/${lessonId}/complete/`, { completed }),
};
const qs = (p) => {
  const s = new URLSearchParams(Object.entries(p || {}).filter(([, v]) => v !== "" && v != null)).toString();
  return s ? `?${s}` : "";
};
export const admin = {
  get: (r, params) => api(`/admin/${r}/${qs(params)}`),
  create: (r, data) => api(`/admin/${r}/`, { method: "POST", body: data }),
  createForm: (r, obj) => api(`/admin/${r}/`, { method: "POST", form: toForm(obj) }),
  update: (r, id, data) => api(`/admin/${r}/${id}/`, { method: "PATCH", body: data }),
  updateForm: (r, id, obj) => api(`/admin/${r}/${id}/`, { method: "PATCH", form: toForm(obj) }),
  remove: (r, id) => api(`/admin/${r}/${id}/`, { method: "DELETE" }),
  action: (r, id, a, body) => api(`/admin/${r}/${id}/${a}/`, { method: "POST", body: body || {} }),
  reorder: (r, ids) => api(`/admin/${r}/reorder/`, { method: "POST", body: { ids } }),
  settings: () => api("/admin/settings/"),
  saveSettings: (obj) => api("/admin/settings/", { method: "PATCH", form: toForm(obj) }),
};
