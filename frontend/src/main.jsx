import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import './index.css';
import { AuthProvider, useAuth } from './contexts/AuthContext.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import App from './App.jsx';
import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';
import TaxAnalysis from './pages/TaxAnalysis.jsx';
import ITRFiling from './pages/ITRFiling.jsx';
import ITRDraft from './pages/ITRDraft.jsx';
import ProfileSettings from './pages/ProfileSettings.jsx';

function ProtectedRoute() {
  const { session, loading } = useAuth();
  if (loading) {
    return <div className="flex min-h-screen items-center justify-center bg-base-bg text-sm text-[#63716B]">Restoring secure session…</div>;
  }
  if (!session) return <Navigate to="/login" replace />;
  return <Outlet />;
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <ErrorBoundary>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<App />} />
              <Route path="/transactions" element={<App />} />
              <Route path="/tax" element={<App />} />
              <Route path="/tax-analysis" element={<App />} />
              <Route path="/itr" element={<App />} />
              <Route path="/itr/draft" element={<ITRDraft />} />
              <Route path="/chat" element={<App />} />
              <Route path="/insights" element={<App />} />
              <Route path="/upload" element={<App />} />
              <Route path="/blockchain" element={<App />} />
              <Route path="/reports" element={<App />} />
              <Route path="/profile" element={<App />} />
              <Route path="/settings" element={<App />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ErrorBoundary>
    </AuthProvider>
  </StrictMode>,
);
