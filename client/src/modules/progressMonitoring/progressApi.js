import axios from 'axios';

const api = axios.create({
  baseURL: '/api/progress-monitoring',
  timeout: 10000
});

api.interceptors.request.use((config) => {
  config.headers.Authorization = `Bearer ${sessionStorage.getItem('teacherToken')}`;
  return config;
});

// Offline copy: the last successful answer of each request is kept on this device.
// It belongs to one login, so another teacher on the same computer never sees it.
const CACHE_KEY = 'progressMonitoringCache';

function readCache() {
  try {
    const cache = JSON.parse(sessionStorage.getItem(CACHE_KEY));
    if (cache?.token === sessionStorage.getItem('teacherToken')) return cache;
  } catch {
    // a damaged copy is the same as no copy
  }
  return { token: sessionStorage.getItem('teacherToken'), entries: {} };
}

export function getSaved(url) {
  return readCache().entries[url] || null;
}

export function clearProgressCache() {
  sessionStorage.removeItem(CACHE_KEY);
}

export async function fetchAndSave(url) {
  const { data } = await api.get(url);
  const entry = { data, savedAt: new Date().toISOString() };

  const cache = readCache();
  cache.entries[url] = entry;
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    clearProgressCache(); // storage is full: the page still works, only without a copy
  }
  return entry;
}

// 'login' = session ended, 'missing' = no such student,
// 'offline' = server or database unreachable
export function getErrorType(error) {
  const status = error.response?.status;
  if (status === 401 || status === 403) return 'login';
  if (status === 400 || status === 404) return 'missing';
  return 'offline';
}

export const saveNote = (studentId, note) => api.post(`/students/${studentId}/notes`, { note });

export const deleteNote = (studentId, noteId) =>
  api.delete(`/students/${studentId}/notes/${noteId}`);

export async function downloadReport(student, days) {
  const { data } = await api.post(`/students/${student.student_id}/reports`, { days });
  const pdf = await api.get(`/reports/${data.report_id}/pdf`, { responseType: 'blob' });

  const link = document.createElement('a');
  link.href = URL.createObjectURL(pdf.data);
  link.download = `Progress report - ${student.name}.pdf`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export function logout() {
  clearProgressCache();
  ['teacherToken', 'teacherName', 'teacherInfo'].forEach((key) => sessionStorage.removeItem(key));
}