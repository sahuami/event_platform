import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ConfigProvider, Spin } from 'antd';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DashboardLayout } from './layout/DashboardLayout';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { EventsListPage } from './pages/dashboard/EventsListPage';
import { CreateEventPage } from './pages/dashboard/CreateEventPage';
import { EventWorkspacePage } from './pages/dashboard/EventWorkspacePage';
import { OrgProfilePage } from './pages/dashboard/OrgProfilePage';
import { PublicEventPage } from './pages/public/PublicEventPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';

const RequireOrgRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { organization, loadingOrg } = useAuth();
  if (loadingOrg) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spin size="large" />
      </div>
    );
  }
  if (!organization) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

const RequireAdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { admin, loadingAdmin } = useAuth();
  if (loadingAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spin size="large" />
      </div>
    );
  }
  if (!admin) {
    return <Navigate to="/admin/login" replace />;
  }
  return <>{children}</>;
};

export function App() {
  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#0f172a',
          borderRadius: 8,
          fontFamily: '"Plus Jakarta Sans", Inter, system-ui, sans-serif',
        },
      }}
    >
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/event/:slug" element={<PublicEventPage />} />

            <Route
              path="/dashboard"
              element={
                <RequireOrgRoute>
                  <DashboardLayout />
                </RequireOrgRoute>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="events" element={<EventsListPage />} />
              <Route path="events/new" element={<CreateEventPage />} />
              <Route path="events/:id" element={<EventWorkspacePage />} />
              <Route path="profile" element={<OrgProfilePage />} />
            </Route>

            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route
              path="/admin"
              element={
                <RequireAdminRoute>
                  <AdminDashboardPage />
                </RequireAdminRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ConfigProvider>
  );
}

export default App;
