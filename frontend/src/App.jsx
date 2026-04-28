import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { Toaster } from 'react-hot-toast';
import theme from './theme';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import AppLayout from './components/Layout/AppLayout';

// Pages
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import VolunteerDashboard from './pages/VolunteerDashboard';
import NGODashboard from './pages/NGODashboard';
import AdminPanel from './pages/AdminPanel';
import CrisisMapPage from './pages/CrisisMapPage';
import MicroTaskMarketplace from './pages/MicroTaskMarketplace';
import SurveyUploadPage from './pages/SurveyUploadPage';
import PredictiveAnalytics from './pages/PredictiveAnalytics';
import TaskDetailPage from './pages/TaskDetailPage';
import ProfilePage from './pages/ProfilePage';

function PrivateRoute({ children, roles }) {
  const { user, role, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(role)) {
    if (role === 'volunteer') return <Navigate to="/volunteer" replace />;
    if (role === 'ngo') return <Navigate to="/ngo" replace />;
    if (role === 'admin') return <Navigate to="/admin" replace />;
  }
  return children;
}

function RoleRedirect() {
  const { role } = useAuth();
  if (role === 'volunteer') return <Navigate to="/volunteer" replace />;
  if (role === 'ngo') return <Navigate to="/ngo" replace />;
  if (role === 'admin') return <Navigate to="/admin" replace />;
  return <Navigate to="/login" replace />;
}

function AppRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={!user ? <LoginPage /> : <RoleRedirect />} />
      <Route path="/register" element={!user ? <RegisterPage /> : <RoleRedirect />} />
      <Route element={<PrivateRoute><AppLayout /></PrivateRoute>}>
        <Route path="/" element={<RoleRedirect />} />
        <Route path="/volunteer" element={<PrivateRoute roles={['volunteer','admin']}><VolunteerDashboard /></PrivateRoute>} />
        <Route path="/ngo" element={<PrivateRoute roles={['ngo','admin']}><NGODashboard /></PrivateRoute>} />
        <Route path="/admin" element={<PrivateRoute roles={['admin']}><AdminPanel /></PrivateRoute>} />
        <Route path="/map" element={<CrisisMapPage />} />
        <Route path="/tasks" element={<MicroTaskMarketplace />} />
        <Route path="/tasks/:id" element={<TaskDetailPage />} />
        <Route path="/survey" element={<PrivateRoute roles={['ngo','admin']}><SurveyUploadPage /></PrivateRoute>} />
        <Route path="/analytics" element={<PrivateRoute roles={['ngo','admin']}><PredictiveAnalytics /></PrivateRoute>} />
        <Route path="/profile" element={<ProfilePage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Toaster position="top-right" toastOptions={{
        style: { background: '#1a2744', color: '#e0f7fa', border: '1px solid rgba(0,180,216,0.3)' }
      }} />
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
