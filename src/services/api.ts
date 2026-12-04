import axios from 'axios';

const getApiBaseUrl = (): string => {
  const rawApiUrl = (import.meta.env.VITE_API_URL || 'https://preprod.ngser.com/cnam-push-backend').trim();
  if (rawApiUrl) {
    if (rawApiUrl.endsWith('/api/v1')) {
      return rawApiUrl;
    }
    return `${rawApiUrl.replace(/\/$/, '')}/api/v1`;
  }

  return 'https://preprod.ngser.com/cnam-push-backend/api/v1';
};

const apiBaseUrl = getApiBaseUrl();

export const api = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const existingAuth = config.headers?.Authorization || (config.headers as any)?.authorization;
  if (existingAuth) {
    return config;
  }

  const url = config.url || '';
  const isPublicPay =
    url.includes('/public/pay') ||
    (typeof window !== 'undefined' && window.location.pathname.includes('/pay/'));

  if (isPublicPay) {
    return config;
  }

  const token = localStorage.getItem('cnam_access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: unknown) => void;
  reject: (reason?: any) => void;
}> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    const url = originalRequest?.url || '';
    const isAuthOrPublic =
      window.location.pathname.includes('/pay/') ||
      url.includes('/auth/login') ||
      url.includes('/auth/refresh') ||
      url.includes('/auth/logout');

    if (error.response?.status === 401 && !originalRequest?._retry && !isAuthOrPublic) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((newToken) => {
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshResponse = await axios.post(
          `${apiBaseUrl}/auth/refresh`,
          {},
          { withCredentials: true }
        );

        const newAccessToken = refreshResponse.data?.accessToken;
        if (newAccessToken) {
          localStorage.setItem('cnam_access_token', newAccessToken);
          if (refreshResponse.data?.user) {
            localStorage.setItem('cnam_user', JSON.stringify(refreshResponse.data.user));
          }

          api.defaults.headers.common.Authorization = `Bearer ${newAccessToken}`;
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

          processQueue(null, newAccessToken);
          return api(originalRequest);
        }
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        localStorage.removeItem('cnam_access_token');
        localStorage.removeItem('cnam_user');
        if (!window.location.pathname.endsWith('/login')) {
          const basePath = window.location.pathname.startsWith('/cnam-push-frontend')
            ? '/cnam-push-frontend'
            : '';
          window.location.href = `${basePath}/login`;
        }
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);
