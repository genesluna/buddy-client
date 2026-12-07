import axios, { AxiosError, CreateAxiosDefaults, InternalAxiosRequestConfig } from 'axios';

function getApiUrl(): string {
  const url = process.env.NEXT_PUBLIC_API_URL;
  if (!url || typeof url !== 'string' || url.trim().length === 0) {
    throw new Error(
      'NEXT_PUBLIC_API_URL environment variable is not configured. ' +
        'Please set it in your .env file.'
    );
  }
  return url;
}

const baseAxiosConfig: CreateAxiosDefaults = {
  baseURL: getApiUrl(),
  withCredentials: true,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
};

const api = axios.create(baseAxiosConfig);

/**
 * Separate axios instance for token refresh requests.
 * This instance does NOT have the 401 interceptor attached, which prevents
 * infinite refresh loops if the refresh endpoint itself returns 401.
 */
export const refreshApi = axios.create(baseAxiosConfig);

/**
 * Module-level state for token refresh coordination.
 * This module should only be used client-side to avoid state leakage between SSR requests.
 */
let refreshInFlight: Promise<unknown> | null = null;
let sessionTransitions = 0;
let failedQueue: Array<{
  resolve: () => void;
  reject: (reason?: unknown) => void;
}> = [];

function processQueue(error: unknown) {
  failedQueue.forEach((promise) => {
    if (error) {
      promise.reject(error);
    } else {
      promise.resolve();
    }
  });
  failedQueue = [];
}

function waitForRefresh(): Promise<void> {
  if (!refreshInFlight) {
    return Promise.resolve();
  }
  return refreshInFlight.then(
    () => undefined,
    () => undefined
  );
}

export async function runSessionTransition<T>(run: () => Promise<T>): Promise<T> {
  sessionTransitions += 1;
  try {
    await waitForRefresh();
    return await run();
  } finally {
    sessionTransitions -= 1;
  }
}

const NO_REFRESH_PATHS = ['/auth/login', '/auth/refresh'];

// Not a logout: a failed refresh keeps the cookies, and another tab may have renewed them.
function refreshRejectedSession(error: unknown): boolean {
  const status = axios.isAxiosError(error) ? error.response?.status : undefined;
  return status === 401 || status === 403;
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    if (!error.config) {
      return Promise.reject(error);
    }

    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    if (
      error.response?.status !== 401 ||
      originalRequest._retry ||
      NO_REFRESH_PATHS.includes(originalRequest.url ?? '')
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    if (refreshInFlight) {
      return new Promise((resolve, reject) => {
        failedQueue.push({
          resolve: () => resolve(api(originalRequest)),
          reject,
        });
      });
    }

    // A refresh started by another request during a login or logout can answer after it and set its cookies again.
    if (sessionTransitions > 0 && originalRequest.url !== '/auth/logout') {
      return Promise.reject(error);
    }

    refreshInFlight = refreshApi.post('/auth/refresh');

    try {
      await refreshInFlight;
    } catch (refreshError) {
      if (!refreshRejectedSession(refreshError)) {
        processQueue(refreshError);
        return Promise.reject(refreshError);
      }
    } finally {
      refreshInFlight = null;
    }

    processQueue(null);
    return api(originalRequest);
  }
);

export default api;
