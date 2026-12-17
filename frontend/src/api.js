import axios from 'axios';
import { supabase } from './lib/supabase';

// Keep requests same-origin by default; Vite proxies /api during development.
// Set VITE_API_URL when the deployed API lives on a different origin.
export const API_BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  if (!supabase) return config;
  return supabase.auth.getSession().then(({ data, error }) => {
    if (error) throw error;
    const token = data.session?.access_token;
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });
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
