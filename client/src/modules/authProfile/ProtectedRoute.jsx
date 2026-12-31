import { Navigate } from 'react-router-dom';

export function hasValidTeacherToken() {
  const token = sessionStorage.getItem('teacherToken');
  if (!token) return false;

  try {
    const parts = token.split('.');
    if (parts.length !== 3) return false;

    //Convert base64url to standard base64 before decoding
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const payload = JSON.parse(atob(padded));

    const isTeacher = payload.role === 'teacher';
    const notExpired = !payload.exp || payload.exp * 1000 > Date.now();
    return isTeacher && notExpired;
  } catch {
    return false;
  }
}

export default function ProtectedRoute({ children }) {
  if (!hasValidTeacherToken()) {
    sessionStorage.removeItem('teacherToken');
    sessionStorage.removeItem('teacherName');
    sessionStorage.removeItem('teacherInfo');
    sessionStorage.removeItem('progressMonitoringCache');
    return <Navigate to="/teacher/login" replace />;
  }
  return children;
}
