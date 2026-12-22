
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/ui/Navbar.jsx';
import ProtectedRoute from './components/routing/ProtectedRoute.jsx';
import { AuthProvider } from './context/AuthContext.jsx';

import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import StudentDashboard from './pages/StudentDashboard.jsx';
import MockInterviewPage from './pages/MockInterviewPage.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import UnauthorizedPage from './pages/UnauthorizedPage.jsx';
import JobsPage from './pages/JobsPage.jsx';
import ResumeScannerPage from './pages/ResumeScannerPage.jsx';
import ApplicationTrackerPage from './pages/ApplicationTrackerPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="min-h-screen bg-slate-50">
          <Navbar />

          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/unauthorized" element={<UnauthorizedPage />} />

            <Route
              path="/student"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/jobs"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <JobsPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/applications"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <ApplicationTrackerPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/resume-scanner"
              element={
                <ProtectedRoute>
                  <ResumeScannerPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/mock-interview"
              element={
                <ProtectedRoute>
                  <MockInterviewPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/interview"
              element={<Navigate to="/mock-interview" replace />}
            />

            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<UnauthorizedPage />} />
          </Routes>
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}
