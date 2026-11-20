import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { useApp } from './context/AppContext';
import api from './services/api';
import ErrorBoundary from './components/common/ErrorBoundary';
import { useEffect, useState } from 'react';

// Layouts
import PublicLayout from './layouts/PublicLayout';
import UserLayout from './layouts/UserLayout';
import AdminLayout from './layouts/AdminLayout';

// Public Pages
import HomePage from './pages/public/HomePage';
import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';

// User Dashboard Pages
import UserDashboardPage from './pages/user/UserDashboardPage';
import PetReportsPage from './pages/user/PetReportsPage';
import CreateReportPage from './pages/user/CreateReportPage';
import PossibleMatchesPage from './pages/user/PossibleMatchesPage';
import MessagesPage from './pages/user/MessagesPage';
import NotificationsPage from './pages/user/NotificationsPage';
import MyReportsPage from './pages/user/MyReportsPage';
import ProfilePage from './pages/user/ProfilePage';

// Admin Dashboard Pages
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import UserManagementPage from './pages/admin/UserManagementPage';
import LostPetReportsPage from './pages/admin/LostPetReportsPage';
import FoundPetReportsPage from './pages/admin/FoundPetReportsPage';
import ComplaintManagementPage from './pages/admin/ComplaintManagementPage';
import CategoryManagementPage from './pages/admin/CategoryManagementPage';
import LocationManagementPage from './pages/admin/LocationManagementPage';
import AnnouncementManagementPage from './pages/admin/AnnouncementManagementPage';
import SystemReportsPage from './pages/admin/SystemReportsPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';

const PlatformAvailabilityGate = ({ children }) => {
  const { currentUser, logout } = useApp();
  const location = useLocation();
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const checkStatus = () => api.get('/system/status')
      .then((response) => {
        if (!active) return;
        setMaintenanceMode(Boolean(response.data.data.maintenance_mode));
        setError('');
      })
      .catch(() => {
        if (active) setError('Could not verify platform availability. Check the backend connection and retry.');
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    checkStatus();
    const intervalId = window.setInterval(checkStatus, 60000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, []);

  if (checking) {
    return <div className="grid min-h-screen place-items-center text-sm font-medium text-stone-500">Checking platform status…</div>;
  }

  if (error) {
    return (
      <div className="grid min-h-screen place-items-center bg-stone-50 p-6">
        <div className="max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm">
          <h1 className="text-xl font-black text-stone-900">Unable to check service status</h1>
          <p className="mt-2 text-sm text-stone-600">{error}</p>
          <button type="button" onClick={() => window.location.reload()} className="mt-5 rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-white">Retry</button>
        </div>
      </div>
    );
  }

  const canLoginForAdmin = location.pathname === '/login' && !currentUser;
  if (maintenanceMode && currentUser?.role !== 'admin' && !canLoginForAdmin) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#FCF9F2] p-6">
        <div className="max-w-lg rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-lg">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-amber-100 text-amber-700">!</span>
          <h1 className="mt-5 text-2xl font-black text-stone-900">We’ll be back soon</h1>
          <p className="mt-2 text-sm leading-6 text-stone-600">PetLove is temporarily in maintenance mode. Please check back shortly.</p>
          {currentUser ? (
            <button type="button" onClick={logout} className="mt-6 rounded-xl border border-stone-200 px-4 py-2 text-sm font-bold text-stone-700 hover:bg-stone-50">Sign out</button>
          ) : (
            <Link to="/login" className="mt-6 inline-flex rounded-xl border border-stone-200 px-4 py-2 text-sm font-bold text-stone-700 hover:bg-stone-50">Administrator sign in</Link>
          )}
        </div>
      </div>
    );
  }

  return children;
};

function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter>
        <PlatformAvailabilityGate>
        <Routes>
          {/* Public Portal Routes */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          {/* User Dashboard Routes */}
          <Route path="/user" element={<UserLayout />}>
            <Route index element={<Navigate to="/user/dashboard" replace />} />
            <Route path="dashboard" element={<UserDashboardPage />} />
            <Route path="pet-reports" element={<PetReportsPage />} />
            <Route path="create-report" element={<CreateReportPage />} />
            <Route path="matches" element={<PossibleMatchesPage />} />
            <Route path="messages" element={<MessagesPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="community" element={<Navigate to="/user/pet-reports" replace />} />
            <Route path="my-reports" element={<MyReportsPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>

          {/* Admin Dashboard Routes */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboardPage />} />
            <Route path="users" element={<UserManagementPage />} />
            <Route path="lost-reports" element={<LostPetReportsPage />} />
            <Route path="found-reports" element={<FoundPetReportsPage />} />
            <Route path="complaints" element={<ComplaintManagementPage />} />
            <Route path="categories" element={<CategoryManagementPage />} />
            <Route path="locations" element={<LocationManagementPage />} />
            <Route path="announcements" element={<AnnouncementManagementPage />} />
            <Route path="system-reports" element={<SystemReportsPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
          </Route>

          {/* Fallback to Home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </PlatformAvailabilityGate>
      </BrowserRouter>
    </AppProvider>
    </ErrorBoundary>
  );
}

export default App;
