import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import DashboardPage from './pages/DashboardPage';
import LibraryPage from './pages/LibraryPage';
import SwapsPage from './pages/SwapsPage';
import ProfilePage from './pages/ProfilePage';

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="loading-overlay">
        <div className="spinner" />
      </div>
    );
  }
  if (!user) return <Navigate to="/" replace />;
  return children;
};

export default function App() {
  const { user, dbStatus } = useAuth();

  return (
    <>
      <div className="mesh-bg">
        <div className="orb3" />
      </div>
      {dbStatus.checked && !dbStatus.connected && (
        <div className="db-banner" role="alert">
          {dbStatus.apiReachable === false ? (
            <>
              ⚠️ <strong>Express API Server Not Reachable:</strong> {dbStatus.error}
            </>
          ) : (
            <>
              ⚠️ <strong>MongoDB Online Not Connected:</strong> {dbStatus.error} Set a valid{' '}
              <code>MONGO_URI</code> in <code>.env</code> (or Vercel Environment Variables) and restart/redeploy.
            </>
          )}
        </div>
      )}
      <Navbar />
      <Routes>
        <Route path="/" element={user ? <Navigate to="/dashboard" replace /> : <HomePage />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/library"
          element={
            <ProtectedRoute>
              <LibraryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/swaps"
          element={
            <ProtectedRoute>
              <SwapsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to={user ? '/dashboard' : '/'} replace />} />
      </Routes>
    </>
  );
}
