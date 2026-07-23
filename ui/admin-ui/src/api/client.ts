import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api/v1',
  timeout: 12_000,
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  config.headers['X-Request-Id'] = crypto.randomUUID();
  config.headers['X-Principal-Id'] = 'poc-facility-admin';
  return config;
});

export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.error?.message ?? error.response?.data?.detail ??
      (error.code === 'ECONNABORTED' ? 'The admin service took too long to respond.' :
        error.code === 'ERR_NETWORK' || error.message === 'Network Error'
          ? 'Admin service is unavailable. Start or restart the service on port 9040 and try again.'
          : error.message);
  }
  return error instanceof Error ? error.message : 'An unexpected error occurred.';
}
