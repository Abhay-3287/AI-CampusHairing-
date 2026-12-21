import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true,
});

let unauthorizedCallback = null;

export function registerUnauthorizedCallback(callback) {
  unauthorizedCallback = callback;
}

api.interceptors.request.use((config) => {
  config.headers['X-Requested-With'] = 'XMLHttpRequest';
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const authRequest = originalRequest?.url?.includes('/auth/');

    if (status === 401 && !authRequest && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        await axios.post(
          `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/refresh`,
          {},
          { withCredentials: true },
        );
        return api(originalRequest);
      } catch {
        if (unauthorizedCallback) unauthorizedCallback();
      }
    } else if (status === 401 && unauthorizedCallback && authRequest && !originalRequest?.url?.includes('/auth/login')) {
      unauthorizedCallback();
    }

    const message = error.response?.data?.message
      || error.response?.data?.error
      || error.message
      || 'An unexpected error occurred.';

    return Promise.reject(new Error(message));
  },
);
