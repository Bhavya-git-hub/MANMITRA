import { create } from 'zustand';

/**
 * Auth state, kept in a Zustand store rather than React context so that the
 * plain-module API client (src/lib/api.js) can read the access token and clear
 * the session on a failed refresh without needing a React tree.
 *
 * The access token lives in memory only (never localStorage). Persistence is
 * the job of the httpOnly `mm_refresh` cookie: on boot we call /auth/refresh to
 * mint a fresh access token, so a page reload silently re-authenticates without
 * exposing a long-lived token to XSS.
 *
 * status: 'loading' (boot, refresh in flight) | 'authed' | 'anon'
 */
export const useAuth = create((set) => ({
  user: null,
  accessToken: null,
  status: 'loading',

  setAuth: (user, accessToken) => set({ user, accessToken, status: 'authed' }),
  setAnon: () => set({ user: null, accessToken: null, status: 'anon' }),
}));

// Non-React accessors for the API client.
export const getToken = () => useAuth.getState().accessToken;
export const setAuth = (user, token) => useAuth.getState().setAuth(user, token);
export const setAnon = () => useAuth.getState().setAnon();
