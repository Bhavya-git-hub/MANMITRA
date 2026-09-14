import { getToken, setAuth, setAnon } from '../store/auth.js';

// Same-origin '/api' in dev (Vite proxies to :5000); override for prod builds.
const BASE = import.meta.env.VITE_API_URL || '/api';

/** Error carrying the HTTP status + the API's normalized error payload. */
export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

async function parse(res) {
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const err = body?.error || {};
    throw new ApiError(err.message || `Request failed (${res.status})`, res.status, err.details);
  }
  return body;
}

// A single in-flight refresh shared by every 401'd request, so a burst of calls
// triggers exactly one /auth/refresh instead of a stampede.
let refreshing = null;

async function tryRefresh() {
  if (!refreshing) {
    refreshing = fetch(`${BASE}/auth/refresh`, { method: 'POST', credentials: 'include' })
      .then(async (res) => {
        if (!res.ok) {
          setAnon();
          return false;
        }
        const data = await res.json();
        setAuth(data.user, data.accessToken);
        return true;
      })
      .catch(() => {
        setAnon();
        return false;
      })
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

/**
 * Core request helper.
 * @param {string} path            e.g. '/auth/me' (BASE is prepended)
 * @param {object} opts
 * @param {boolean} opts.auth      attach the Bearer token (default true)
 * @param {boolean} opts._retry    internal — prevents infinite refresh loops
 */
export async function request(path, { method = 'GET', body, auth = true, _retry = false } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    credentials: 'include', // send the refresh cookie on /auth/* calls
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  // Access token expired → refresh once and replay the original request.
  if (res.status === 401 && auth && !_retry && !path.startsWith('/auth/')) {
    const ok = await tryRefresh();
    if (ok) return request(path, { method, body, auth, _retry: true });
  }

  return parse(res);
}

export const api = {
  get: (path, opts) => request(path, { ...opts, method: 'GET' }),
  post: (path, body, opts) => request(path, { ...opts, method: 'POST', body }),
  put: (path, body, opts) => request(path, { ...opts, method: 'PUT', body }),
  patch: (path, body, opts) => request(path, { ...opts, method: 'PATCH', body }),
  del: (path, opts) => request(path, { ...opts, method: 'DELETE' }),
};

// --- Auth flows ---------------------------------------------------------------

export async function login(email, password) {
  const data = await request('/auth/login', { method: 'POST', body: { email, password }, auth: false });
  setAuth(data.user, data.accessToken);
  return data.user;
}

export async function register(payload) {
  const data = await request('/auth/register', { method: 'POST', body: payload, auth: false });
  setAuth(data.user, data.accessToken);
  return data.user;
}

export async function logout() {
  try {
    await request('/auth/logout', { method: 'POST', auth: false });
  } finally {
    setAnon();
  }
}

/** Boot-time silent re-auth: refresh from the cookie, then confirm via /me. */
export async function bootstrapAuth() {
  const ok = await tryRefresh();
  if (!ok) return setAnon();
  try {
    const { user } = await request('/auth/me');
    setAuth(user, getToken());
  } catch {
    setAnon();
  }
}

export const getSos = () => request('/sos', { auth: false });

// --- Chat (Mitra) -------------------------------------------------------------
// Chat supports guest mode: when nobody is logged in we pass a stable `guestKey`
// so anonymous history works. When logged in we must NOT send one — the server
// scopes ownership by account, and sending both would be meaningless.

/** Send a message to Mitra. Returns { sessionId, reply, risk, escalation, sources, llmUsed }. */
export function sendChatMessage({ message, sessionId, guestKey, language }) {
  const body = { message };
  if (sessionId) body.sessionId = sessionId;
  if (guestKey) body.guestKey = guestKey;
  if (language) body.language = language;
  return request('/chat', { method: 'POST', body });
}

/** List the caller's conversations (metadata only). */
export function listChatSessions(guestKey) {
  const qs = guestKey ? `?guestKey=${encodeURIComponent(guestKey)}` : '';
  return request(`/chat/sessions${qs}`);
}

/** Full transcript of one owned conversation. */
export function getChatSession(id, guestKey) {
  const qs = guestKey ? `?guestKey=${encodeURIComponent(guestKey)}` : '';
  return request(`/chat/sessions/${id}${qs}`);
}

// --- Self-screening -----------------------------------------------------------
// Instruments are public so the questionnaire can be read before signing up;
// scoring and history are tied to the student's account.

/** All instruments with their questions + options. */
export const listInstruments = () => request('/screening/instruments', { auth: false });

/** One instrument (PHQ9 | GAD7 | GHQ12). */
export const getInstrument = (tool) =>
  request(`/screening/instruments/${tool}`, { auth: false });

/** Submit answers for scoring. Returns { result, escalation }. */
export const submitScreening = (tool, answers) =>
  request('/screening', { method: 'POST', body: { tool, answers } });

/** The student's own past results (newest first). */
export const getScreeningHistory = () => request('/screening/history');

// --- Resource hub -------------------------------------------------------------
// Entirely public: psychoeducation shouldn't be behind a login.

/** Browse/search the library. Returns { resources, pagination }. */
export function listResources({ q, topic, type, language, page, limit } = {}) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (topic) params.set('topic', topic);
  if (type) params.set('type', type);
  if (language) params.set('language', language);
  if (page) params.set('page', page);
  if (limit) params.set('limit', limit);
  const qs = params.toString();
  return request(`/resources${qs ? `?${qs}` : ''}`, { auth: false });
}

/** Topics that actually have published content, with counts. */
export const listResourceTopics = () => request('/resources/topics', { auth: false });

/** One resource, in full. */
export const getResource = (id) => request(`/resources/${id}`, { auth: false });
