import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Sidebar from './components/Sidebar.jsx';
import Dashboard from './pages/Dashboard.jsx';
import ITRFiling from './pages/ITRFiling.jsx';
import ProfileSettings from './pages/ProfileSettings.jsx';
import Chatbot from './pages/Chatbot.jsx';
import TaxEstimator from './pages/TaxEstimator.jsx';
import ReportDownload from './pages/ReportDownload.jsx';
import api from './api';
import { AIInsights, BlockchainStatus, Transactions, UploadStatement } from './pages/WorkspacePages.jsx';

const DEMO_USER = {
  name: 'Demo',
  email: 'demo@finchain.ai',
  avatarUrl: 'https://i.pravatar.cc/64?img=12',
};

function getStoredUser() {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : DEMO_USER;
  } catch {
    return DEMO_USER;
  }
}

export default function App() {
  const [user, setUser] = useState(getStoredUser);
  const navigate = useNavigate();
  const location = useLocation();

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

  const onNavigate = (label) => {
    if (label === 'Logout') {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      navigate('/login', { replace: true });
      return;
    }
    const path = Object.entries(ROUTES).find(([, routeLabel]) => routeLabel === label)?.[0];
    if (path) navigate(path);
  };

  useEffect(() => {
    const loadProfile = async () => {
      const token = localStorage.getItem('token');
      if (!token) return;

      try {
        const res = await api.get('/profile');
        const nextUser = {
          ...DEMO_USER,
          ...getStoredUser(),
          id: res.data?.id,
          name: res.data?.name || getStoredUser().name || DEMO_USER.name,
          email: res.data?.email || getStoredUser().email || DEMO_USER.email,
          profile: res.data?.profile || {},
          settings: res.data?.settings || {},
        };

        setUser(nextUser);
        localStorage.setItem(
          'user',
          JSON.stringify({
            name: nextUser.name,
            email: nextUser.email,
            profile: nextUser.profile,
            settings: nextUser.settings,
          })
        );
      } catch (err) {
        console.error('Failed to load profile on app start:', err);
      }
    };

    loadProfile();
  }, []);

  return (
    <div className="flex min-h-screen bg-base-bg text-[#132420]">
      <Sidebar active={active} onNavigate={onNavigate} user={user} />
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
    </div>
  );
}
