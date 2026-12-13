import {BrowserRouter, Routes, Route} from 'react-router-dom';
import ProfileSelect from './modules/authProfile/ProfileSelect';
import TeacherLogin from './modules/authProfile/TeacherLogin';
import ManageProfiles from './modules/authProfile/ManageProfiles';
import ProtectedRoute from './modules/authProfile/ProtectedRoute';
import CommunicationBoard from './modules/communicationBoard/CommunicationBoard';
import MediaLibrary from './modules/mediaLibrary/MediaLibrary';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Child Client Entry */}
        <Route path="/" element={<ProfileSelect />} />
        <Route
          path="/child/board"
          element={<CommunicationBoard />}
        />

        {/* Teacher Client */}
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
      </Routes>
    </BrowserRouter>
  );
}