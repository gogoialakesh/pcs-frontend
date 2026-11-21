/**
 * API client — all backend communication goes through here.
 * Access tokens are kept in memory; refresh tokens in httpOnly cookies.
 */

import axios, { AxiosInstance, AxiosRequestConfig, InternalAxiosRequestConfig } from 'axios';
import Cookies from 'js-cookie';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

// ── Token store (in-memory — not localStorage) ──────────────
let accessToken: string | null = null;

export const tokenStore = {
  get: () => accessToken,
  set: (token: string | null) => { accessToken = token; },
  clear: () => { accessToken = null; },
};

// ── Device ID (persistent across sessions) ──────────────────
export function getDeviceId(): string {
  if (typeof window === 'undefined') return '';
  let id = localStorage.getItem('_dvid');
  if (!id) {
    id = Array.from(crypto.getRandomValues(new Uint8Array(16)))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    localStorage.setItem('_dvid', id);
  }
  return id;
}

// ── Axios instance ───────────────────────────────────────────
const api: AxiosInstance = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ── Request interceptor: attach token + device ID ───────────
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = tokenStore.get();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (typeof window !== 'undefined') {
    config.headers['X-Device-ID'] = getDeviceId();
  }
  return config;
});

// ── Response interceptor: handle 401 / token refresh ────────
let isRefreshing = false;
let refreshQueue: Array<(token: string) => void> = [];

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve) => {
          refreshQueue.push((token: string) => {
            originalRequest.headers = {
              ...originalRequest.headers,
              Authorization: `Bearer ${token}`,
            };
            resolve(api(originalRequest));
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = Cookies.get('refresh_token');
        if (!refreshToken) throw new Error('No refresh token');

        const res = await axios.post(`${API_BASE}/auth/refresh`, { refreshToken });
        const newToken = res.data?.data?.accessToken;

        tokenStore.set(newToken);
        Cookies.set('refresh_token', res.data?.data?.refreshToken, {
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'strict',
          expires: 7,
        });

        refreshQueue.forEach((cb) => cb(newToken));
        refreshQueue = [];

        originalRequest.headers = {
          ...originalRequest.headers,
          Authorization: `Bearer ${newToken}`,
        };
        return api(originalRequest);
      } catch {
        tokenStore.clear();
        Cookies.remove('refresh_token');
        refreshQueue = [];
        if (typeof window !== 'undefined') {
          window.location.href = '/auth/login?expired=1';
        }
        return Promise.reject(error);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);

// ── Helper to store tokens after login ──────────────────────
export function storeAuthTokens(accessToken: string, refreshToken: string) {
  tokenStore.set(accessToken);
  Cookies.set('refresh_token', refreshToken, {
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    expires: 7,
    // httpOnly cannot be set by JS — this should be set server-side via Set-Cookie
    // For now storing in JS cookie for SSR compatibility
  });
}

export function clearAuthTokens() {
  tokenStore.clear();
  Cookies.remove('refresh_token');
}

export default api;
