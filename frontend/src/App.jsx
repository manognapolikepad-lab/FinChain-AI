import { lazy, Suspense, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext.jsx';
import { supabase } from './lib/supabase';
import Sidebar from './components/Sidebar.jsx';

const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const ITRFiling = lazy(() => import('./pages/ITRFiling.jsx'));
const ProfileSettings = lazy(() => import('./pages/ProfileSettings.jsx'));
const Chatbot = lazy(() => import('./pages/Chatbot.jsx'));
const TaxEstimator = lazy(() => import('./pages/TaxEstimator.jsx'));
const ReportDownload = lazy(() => import('./pages/ReportDownload.jsx'));
const AIInsights = lazy(() => import('./pages/WorkspacePages.jsx').then((module) => ({ default: module.AIInsights })));
const BlockchainStatus = lazy(() => import('./pages/WorkspacePages.jsx').then((module) => ({ default: module.BlockchainStatus })));
const Transactions = lazy(() => import('./pages/WorkspacePages.jsx').then((module) => ({ default: module.Transactions })));
const UploadStatement = lazy(() => import('./pages/WorkspacePages.jsx').then((module) => ({ default: module.UploadStatement })));

export default function App() {
  const { user: authUser, profile, profileError } = useAuth();
  const [logoutError, setLogoutError] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const user = {
    id: authUser?.id,
    name: profile?.name || authUser?.user_metadata?.name || authUser?.email || 'Account',
    email: authUser?.email || '',
    profile: profile?.profile || {},
    settings: profile?.settings || {},
  };

  const ROUTES = {
    '/dashboard': 'Dashboard',
    '/tax-analysis': 'Tax Analysis',
    '/transactions': 'Transactions',
    '/tax': 'Tax Analysis',
    '/itr': 'ITR Filing',
    '/chat': 'AI Assistant',
    '/insights': 'AI Insights',
    '/upload': 'Upload Statement',
    '/blockchain': 'Blockchain',
    '/reports': 'Reports',
    '/profile': 'Profile',
    '/settings': 'Settings',
  };
  const active = ROUTES[location.pathname] || 'Dashboard';

  const onNavigate = async (label) => {
    if (label === 'Logout') {
      const { error } = await supabase.auth.signOut();
      if (error) {
        setLogoutError(error.message);
        return;
      }
      navigate('/login', { replace: true });
      return;
    }
    const path = Object.entries(ROUTES).find(([, routeLabel]) => routeLabel === label)?.[0];
    if (path) navigate(path);
  };

  return (
    <div className="flex min-h-screen bg-base-bg text-[#132420]">
      <Sidebar active={active} onNavigate={onNavigate} user={user} />
      {profileError && <p role="alert" className="fixed bottom-4 left-4 z-50 max-w-md rounded-lg bg-amber-100 px-4 py-3 text-sm text-amber-900">Profile sync issue: {profileError}</p>}
      {logoutError && <p role="alert" className="fixed bottom-4 right-4 z-50 rounded-lg bg-red-100 px-4 py-3 text-sm text-red-800">{logoutError}</p>}
      <Suspense fallback={<main className="flex min-w-0 flex-1 items-start p-8"><div className="h-24 w-full animate-pulse rounded-2xl bg-white/70" /></main>}>
        {active === 'Dashboard' && <Dashboard user={user} />}
        {active === 'Transactions' && <Transactions />}
        {active === 'ITR Filing' && <ITRFiling />}
        {active === 'Tax Analysis' && <TaxEstimator />}
        {active === 'AI Assistant' && <Chatbot />}
        {active === 'AI Insights' && <AIInsights />}
        {active === 'Upload Statement' && <UploadStatement />}
        {active === 'Blockchain' && <BlockchainStatus />}
        {active === 'Reports' && <ReportDownload />}
        {active === 'Profile' && <ProfileSettings />}
        {active === 'Settings' && <ProfileSettings />}
      </Suspense>
    </div>
  );
}
