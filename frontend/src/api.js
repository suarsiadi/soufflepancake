import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('souffle_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const fileUrl = (path) => {
  if (!path) return '';
  const apiRoot = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
  return `${apiRoot.replace(/\/api\/?$/, '')}${path}`;
};

export default api;
