import axios from 'axios';

// Single source of truth for the API origin. Override with VITE_API_URL
// (for example http://localhost:5000/api in production behind a proxy).
export const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Authenticated file download helper. Accepts a path relative to the API base
// (e.g. /itr/download/<file>) so the JWT is sent and localhost is never
// hardcoded in components.
export async function downloadFile(path, filename) {
  const response = await api.get(path, { responseType: 'blob' });
  const url = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export default api;
