import axios from 'axios';
import { useGameStore } from '../store/useGameStore';

const rawApiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';
const API_BASE_URL =
  typeof window !== 'undefined' &&
  window.location.hostname !== 'localhost' &&
  window.location.hostname !== '127.0.0.1'
    ? rawApiBase.replace('localhost', window.location.hostname).replace('127.0.0.1', window.location.hostname)
    : rawApiBase;
const API_TIMEOUT_MS = Number(import.meta.env.VITE_API_TIMEOUT_MS) || 25000;

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT_MS,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use((config) => {
  const token = useGameStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise = null;

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (!original) return Promise.reject(error);

    const status = error.response?.status;
    const isTransient =
      !error.response ||
      error.code === 'ECONNABORTED' ||
      status === 502 ||
      status === 503 ||
      status === 504;
    const isSafeMethod =
      (original.method || 'get').toLowerCase() === 'get' ||
      original.url?.includes('/auth/guest');

    if (isTransient && isSafeMethod) {
      original._netRetry = (original._netRetry || 0) + 1;
      if (original._netRetry <= 2) {
        const delayMs = original._netRetry === 1 ? 600 : 1400;
        await new Promise((r) => setTimeout(r, delayMs));
        return apiClient(original);
      }
    }

    if (status !== 401 || original._retry) {
      return Promise.reject(error);
    }

    const { refreshToken, setAuth, clearAuth } = useGameStore.getState();
    if (!refreshToken || original.url?.includes('/auth/refresh')) {
      clearAuth();
      return Promise.reject(error);
    }

    original._retry = true;
    if (!refreshPromise) {
      refreshPromise = axios
        .post(`${API_BASE_URL}/auth/refresh`, { refreshToken })
        .then((res) => {
          setAuth(res.data.accessToken, res.data.refreshToken, res.data.user);
          return res.data.accessToken;
        })
        .catch(() => {
          clearAuth();
          return null;
        })
        .finally(() => {
          refreshPromise = null;
        });
    }

    const nextToken = await refreshPromise;
    if (!nextToken) return Promise.reject(error);
    original.headers.Authorization = `Bearer ${nextToken}`;
    return apiClient(original);
  }
);

export function extractApiError(err, fallback = 'Request failed. Please try again.') {
  const data = err?.response?.data;
  if (data?.fieldErrors && Object.keys(data.fieldErrors).length > 0) {
    return Object.values(data.fieldErrors)[0];
  }
  if (data?.message) return data.message;
  return fallback;
}
