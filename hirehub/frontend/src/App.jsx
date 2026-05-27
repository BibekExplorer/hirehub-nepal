import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/layout/Navbar';

import LandingPage from './pages/LandingPage';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import SeekerDashboard from './pages/SeekerDashboard';
import EmployerDashboard from './pages/EmployerDashboard';
import AdminDashboard from './pages/AdminDashboard';
import JobsPage from './pages/JobsPage';
import JobDetailPage from './pages/JobDetailPage';
import SeekerProfilePage from './pages/SeekerProfilePage';
import SeekerApplicationsPage from './pages/SeekerApplicationsPage';
import EmployerApplicantsPage from './pages/EmployerApplicantsPage';
import EmployerProfilePage from './pages/EmployerProfilePage';
import NotificationsPage from './pages/NotificationsPage';
import './styles/global.css';

function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) return <div className="page-loader"><div className="spinner" /></div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

function PublicOnlyRoute({ children }) {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) return <div className="page-loader"><div className="spinner" /></div>;
  if (isAuthenticated) {
    const path = user.role === 'employer' ? '/employer/dashboard' : user.role === 'admin' ? '/admin/dashboard' : '/seeker/dashboard';
    return <Navigate to={path} replace />;
  }
  return children;
}

function AppShell() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/jobs" element={<JobsPage />} />
        <Route path="/jobs/:id" element={<JobDetailPage />} />
        <Route path="/login" element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
        <Route path="/register" element={<PublicOnlyRoute><RegisterPage /></PublicOnlyRoute>} />
        <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
        <Route path="/seeker/dashboard" element={<ProtectedRoute allowedRoles={['jobseeker']}><SeekerDashboard /></ProtectedRoute>} />
        <Route path="/seeker/profile" element={<ProtectedRoute allowedRoles={['jobseeker']}><SeekerProfilePage /></ProtectedRoute>} />
        <Route path="/seeker/applications" element={<ProtectedRoute allowedRoles={['jobseeker']}><SeekerApplicationsPage /></ProtectedRoute>} />
        <Route path="/employer/dashboard" element={<ProtectedRoute allowedRoles={['employer']}><EmployerDashboard /></ProtectedRoute>} />
        <Route path="/employer/profile" element={<ProtectedRoute allowedRoles={['employer']}><EmployerProfilePage /></ProtectedRoute>} />
        <Route path="/employer/applications/:jobId" element={<ProtectedRoute allowedRoles={['employer']}><EmployerApplicantsPage /></ProtectedRoute>} />
        <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
        <Route path="*" element={
          <div style={{ textAlign: 'center', padding: '140px 20px' }}>
            <div style={{ fontFamily: 'var(--font-heading)', fontSize: '5rem', fontWeight: 900, color: 'var(--primary-light)' }}>404</div>
            <h2 style={{ margin: '12px 0 8px' }}>Page Not Found</h2>
            <a href="/" className="btn btn-primary">Go Home</a>
          </div>
        } />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppShell />
        <Toaster position="top-right" toastOptions={{
          duration: 4000,
          style: { background: '#fff', color: 'var(--text)', borderRadius: '12px', border: '1px solid var(--border)', boxShadow: '0 8px 24px rgba(0,0,0,.12)', fontFamily: 'var(--font-body)', fontSize: '0.9rem', maxWidth: 380 },
          success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
          error:   { iconTheme: { primary: '#ef4444',  secondary: '#fff' } },
        }} />
      </AuthProvider>
    </BrowserRouter>
  );
}
