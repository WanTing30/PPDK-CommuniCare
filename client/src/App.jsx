import {BrowserRouter, Routes, Route} from 'react-router-dom';
import ProfileSelect from './modules/authProfile/ProfileSelect';
import TeacherLogin from './modules/authProfile/TeacherLogin';
import ManageProfiles from './modules/authProfile/ManageProfiles';
import ProtectedRoute from './modules/authProfile/ProtectedRoute';
import CommunicationBoard from './modules/communicationBoard/CommunicationBoard';
import SyncManager from './SyncManager';
import MediaLibrary from './modules/mediaLibrary/MediaLibrary';
import FeelingsChoices from './modules/feelingsChoices/FeelingsChoices';
import FeelingsChoicesSync from './modules/feelingsChoices/FeelingsChoicesSync';
import TeacherDashboard from './modules/progressMonitoring/TeacherDashboard';
import StudentProgress from './modules/progressMonitoring/StudentProgress';

export default function App() {
  return (
    <BrowserRouter>

      <SyncManager />
      <FeelingsChoicesSync />

      <Routes>
        <Route path="/" element={<ProfileSelect />} />
        <Route
          path="/child/board"
          element={<CommunicationBoard />}
        />

        <Route path="/teacher/login" element={<TeacherLogin />} />
        <Route
          path="/teacher/library"
          element={
            <ProtectedRoute>
              <MediaLibrary />
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/profiles"
          element={
            <ProtectedRoute>
              <ManageProfiles />
            </ProtectedRoute>
          }
        />

        <Route
          path="/child/feelings-choices"
          element={<FeelingsChoices />}
        />

        <Route
          path="/teacher/progress"
          element={
            <ProtectedRoute>
              <TeacherDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/progress/:studentId"
          element={
            <ProtectedRoute>
              <StudentProgress />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}