import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

// Request interceptor to attach JWT token to all outgoing API requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('fp_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to intercept auth failures (401) and dispatch a custom logout trigger event
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('fp_token');
      localStorage.removeItem('fp_current_user');
      window.dispatchEvent(new Event('auth-failure'));
    }
    return Promise.reject(error);
  }
);

export default api;
