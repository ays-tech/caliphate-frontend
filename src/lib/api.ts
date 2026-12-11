import axios, { InternalAxiosRequestConfig } from 'axios';
import Cookies from 'js-cookie';

export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export const api = axios.create({ baseURL: `${API_URL}/api` });

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = Cookies.get('token');
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    // Only treat a 401 as "session expired" when the request actually carried
    // a token. Failed logins and anonymous calls (e.g. /scholars/me/profile
    // for a logged-out visitor) must not trigger a redirect.
    const headers  = err.config?.headers;
    const hadToken = !!(headers?.get?.('Authorization') ?? headers?.Authorization);
    const isLogin  = (err.config?.url || '').includes('/auth/login');
    if (err.response?.status === 401 && hadToken && !isLogin && typeof window !== 'undefined') {
      Cookies.remove('token');
      Cookies.remove('user');
      if (!window.location.pathname.startsWith('/auth/login')) {
        window.location.href = '/auth/login';
      }
    }
    return Promise.reject(err);
  },
);

/** Extract a human-readable message from an API error (message may be string | string[]). */
export function getErrorMessage(err: any, fallback = 'Something went wrong'): string {
  const msg = err?.response?.data?.message;
  if (Array.isArray(msg)) return msg.length ? String(msg[0]) : fallback;
  if (typeof msg === 'string' && msg.trim()) return msg;
  return fallback;
}

// ── Auth ──────────────────────────────────────────────────────────────
export const authApi = {
  register: (data: { name: string; email: string; password: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  me:             () => api.get('/auth/me'),
  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    api.patch('/auth/change-password', data),
};

// ── Scholars ──────────────────────────────────────────────────────────
export const scholarsApi = {
  // Public
  getAll:  (search?: string) => api.get('/scholars', { params: search ? { search } : {} }),
  getOne:  (id: string)      => api.get(`/scholars/${id}`),

  // Scholar self-service
  apply: (formData: FormData) =>
    api.post('/scholars/apply', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  getMyProfile: () => api.get('/scholars/me/profile'),
  updateMyProfile: (formData: FormData) =>
    api.patch('/scholars/me/profile', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),

  // Admin CRUD
  create: (formData: FormData) =>
    api.post('/scholars', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update: (id: string, formData: FormData) =>
    api.put(`/scholars/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  delete: (id: string) => api.delete(`/scholars/${id}`),

  // Admin application review
  listApplications: (status?: string) =>
    api.get('/admin/scholars/applications', { params: status ? { status } : {} }),
  getApplicationStats: () => api.get('/admin/scholars/application-stats'),
  approveApplication:  (id: string, note?: string) =>
    api.patch(`/admin/scholars/${id}/approve`, { note }),
  rejectApplication:   (id: string, note?: string) =>
    api.patch(`/admin/scholars/${id}/reject`,  { note }),
};

// ── Books ─────────────────────────────────────────────────────────────
export const booksApi = {
  getAll: (params?: {
    search?: string; scholarId?: string; type?: string;
    language?: string; format?: string; page?: number; limit?: number;
  }) => api.get('/books', { params }),

  getAllAdmin: (params?: { search?: string; status?: string; page?: number; limit?: number }) =>
    api.get('/books/admin/all', { params }),

  getMyBooks:  ()               => api.get('/books/my-books'),
  getMostRead: (limit?: number) => api.get('/books/most-read', { params: { limit } }),
  getRecent:   (limit?: number) => api.get('/books/recent',    { params: { limit } }),
  getOne:      (id: string)     => api.get(`/books/${id}`),

  create: (formData: FormData) =>
    api.post('/books', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update: (id: string, formData: FormData) =>
    api.patch(`/books/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),

  submit:  (id: string)              => api.patch(`/books/${id}/submit`),
  approve: (id: string)              => api.patch(`/books/${id}/approve`),
  reject:  (id: string, note?: string) => api.patch(`/books/${id}/reject`, { note }),
  delete:  (id: string)              => api.delete(`/books/${id}`),

  addVolume: (bookId: string, formData: FormData) =>
    api.post(`/books/${bookId}/volumes`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),

  getDownloadUrl: (volumeId: string) => api.get(`/books/volumes/${volumeId}/download`),
};

// ── Events ────────────────────────────────────────────────────────────
export const eventsApi = {
  getAll:      ()                  => api.get('/events'),
  getUpcoming: ()                  => api.get('/events/upcoming'),
  getOne:      (id: string)        => api.get(`/events/${id}`),
  create: (data: { title: string; description?: string; date: string }) =>
    api.post('/events', data),
  delete: (id: string) => api.delete(`/events/${id}`),
};

// ── Users ─────────────────────────────────────────────────────────────
export const usersApi = {
  getAll:           () => api.get('/users'),
  getPendingAdmins: () => api.get('/users/pending-admins'),
  approve:  (id: string) => api.patch(`/users/${id}/approve`),
  promote:  (id: string) => api.patch(`/users/${id}/promote`),
  // Link an existing scholar profile (scholarId) or create/approve one (name, biography)
  makeScholar: (id: string, data: { scholarId?: string; name?: string; biography?: string }) =>
    api.patch(`/users/${id}/make-scholar`, data),
  revokeScholar: (id: string) => api.patch(`/users/${id}/revoke-scholar`),
  delete:   (id: string) => api.delete(`/users/${id}`),
};

// ── Push ──────────────────────────────────────────────────────────────
export const settingsApi = {
  get:    ()          => api.get('/settings'),
  // Super admin only
  update: (data: any) => api.put('/settings', data),
  upload: (kind: 'logo' | 'favicon' | 'share' | 'hero', file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post<{ url: string }>(`/settings/upload/${kind}`, fd);
  },
};

export const pushApi = {
  getVapidKey: ()          => api.get('/push/vapid-public-key'),
  subscribe:   (sub: any)  => api.post('/push/subscribe', sub),
  unsubscribe: (endpoint: string) =>
    api.delete('/push/unsubscribe', { data: { endpoint } }),
  getStats:  ()            => api.get('/push/stats'),
  broadcast: (data: { title: string; message: string; url?: string }) =>
    api.post('/push/broadcast', data),
};
