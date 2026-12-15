import { useEffect, useState } from 'react';
﻿import {
  LayoutDashboard,
  CreditCard,
  PieChart,
  Bot,
  Lightbulb,
  UploadCloud,
  Link2,
  FileDown,
  User,
  Settings,
  LogOut,
  Menu,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { label: 'Dashboard', icon: LayoutDashboard },
  { label: 'Transactions', icon: CreditCard },
  { label: 'Tax Analysis', icon: PieChart },
  { label: 'ITR Filing', icon: FileDown },
  { label: 'AI Assistant', icon: Bot },
  { label: 'AI Insights', icon: Lightbulb },
  { label: 'Upload Statement', icon: UploadCloud },
  { label: 'Blockchain', icon: Link2 },
  { label: 'Reports', icon: FileDown },
  { label: 'Profile', icon: User },
  { label: 'Settings', icon: Settings },
];

export default function Sidebar({ active, onNavigate, user }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [mobileOpen]);

  const navigate = (label) => {
    setMobileOpen(false);
    onNavigate?.(label);
  };
  const initials = (user?.name || 'Demo')
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      <button
        type="button"
        onClick={() => setMobileOpen((open) => !open)}
        aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={mobileOpen}
        className="fixed left-4 top-4 z-[60] inline-flex h-10 w-10 items-center justify-center rounded-lg border border-base-border bg-base-panel text-[#132420] shadow-card md:hidden"
      >
        {mobileOpen ? <X size={20} /> : <Menu size={20} />}
      </button>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
        />
      )}
      <aside className={`fixed inset-y-0 left-0 z-50 flex h-screen w-[280px] shrink-0 flex-col bg-[#0A332B] text-[#F6F3EA] transition-transform duration-200 md:sticky md:top-0 md:z-auto md:h-screen md:w-[248px] md:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
      <div className="flex items-center gap-3 px-6 pb-5 pt-16 md:pt-7">
        <div className="w-8 h-8 rounded-full border-[1.5px] border-brand-gold flex items-center justify-center font-mono text-[10px] font-semibold text-brand-gold">
          FC
        </div>
        <div className="font-serif text-[17px] font-semibold tracking-wide">
          FinChain AI
        </div>
      </div>
      <p className="px-6 pb-5 font-mono text-[9px] tracking-[0.14em] text-[#F6F3EA]/45">FINANCIAL LEDGER</p>

      <p className="px-7 pb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#F6F3EA]/40">Workspace</p>
      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-4 space-y-0.5">
        {NAV_ITEMS.map(({ label, icon: Icon }, index) => {
          const isActive = active === label;
          return (
            <button
              key={label}
              type="button"
              onClick={() => navigate(label)}
              aria-current={isActive ? 'page' : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-[7px] text-sm transition-colors
                ${
                  isActive
                    ? 'bg-brand-gold/15 text-[#F6F3EA] font-medium'
                    : 'text-[#F6F3EA]/70 hover:bg-white/5 hover:text-[#F6F3EA]'
                }`}
            >
              <span className="w-4 font-mono text-[9px] text-brand-gold">{String(index + 1).padStart(2, '0')}</span>
              <Icon size={16} strokeWidth={1.7} />
              {label}
            </button>
          );
        })}
      </nav>

      <div className="mx-4 border-t border-[#F6F3EA]/10 p-3 flex items-center gap-3">
        <div aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-brand-gold/50 bg-brand-teal text-xs font-semibold text-white">{initials}</div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium truncate">{user?.name || 'Demo'}</div>
          <div className="text-xs text-[#F6F3EA]/45 truncate">
            {user?.email || 'demo@finchain.ai'}
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate('Logout')}
          className="rounded p-1 text-[#F6F3EA]/60 hover:text-[#F6F3EA] focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-gold"
          aria-label="Log out"
        >
          <LogOut size={18} />
        </button>
      </div>
    </aside>
    </>
  );
}
