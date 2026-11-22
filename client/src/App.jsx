import { BrowserRouter, Routes, Route } from 'react-router-dom';
import ProfileSelect from './pages/child/ProfileSelect';
import TeacherLogin from './pages/teacher/TeacherLogin';
import ManageProfiles from './pages/teacher/ManageProfiles';
import ProtectedRoute from './components/ProtectedRoute';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Child Client Entry */}
        <Route path="/" element={<ProfileSelect />} />
        <Route path="/child/board" element={<div style={{ padding: '2rem', fontFamily: 'sans-serif' }}><h2>Communication Board Placeholder (Module 2)</h2><a href="/">← Change Student</a></div>} />

        {/* Teacher Client */}
        <Route path="/teacher/login" element={<TeacherLogin />} />
        <Route
          path="/teacher/profiles"
          element={
            <ProtectedRoute>
              <ManageProfiles />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}