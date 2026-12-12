import {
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
  return (
    <aside className="w-[248px] shrink-0 h-screen sticky top-0 flex flex-col bg-[#0A332B] text-[#F6F3EA]">
      <div className="flex items-center gap-3 px-6 pt-7 pb-5">
        <div className="w-8 h-8 rounded-full border-[1.5px] border-brand-gold flex items-center justify-center font-mono text-[10px] font-semibold text-brand-gold">
          FC
        </div>
        <div className="font-serif text-[17px] font-semibold tracking-wide">
          FinChain AI
        </div>
      </div>
      <p className="px-6 pb-5 font-mono text-[9px] tracking-[0.14em] text-[#F6F3EA]/45">FINANCIAL LEDGER</p>

      <p className="px-7 pb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#F6F3EA]/40">Workspace</p>
      <nav className="flex-1 overflow-y-auto px-4 space-y-0.5">
        {NAV_ITEMS.map(({ label, icon: Icon }) => {
          const isActive = active === label;
          return (
            <button
              key={label}
              onClick={() => onNavigate?.(label)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-[7px] text-sm transition-colors
                ${
                  isActive
                    ? 'bg-brand-gold/15 text-[#F6F3EA] font-medium'
                    : 'text-[#F6F3EA]/70 hover:bg-white/5 hover:text-[#F6F3EA]'
                }`}
            >
              <span className="w-4 font-mono text-[9px] text-brand-gold">{String(NAV_ITEMS.indexOf(NAV_ITEMS.find((item) => item.label === label)) + 1).padStart(2, '0')}</span>
              <Icon size={16} strokeWidth={1.7} />
              {label}
            </button>
          );
        })}
      </nav>

      <div className="mx-4 border-t border-[#F6F3EA]/10 p-3 flex items-center gap-3">
        <img
          src={user?.avatarUrl || 'https://i.pravatar.cc/64?img=12'}
          alt=""
          className="w-9 h-9 rounded-full object-cover border border-brand-gold/50"
        />
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium truncate">{user?.name || 'Demo'}</div>
          <div className="text-xs text-[#F6F3EA]/45 truncate">
            {user?.email || 'demo@finchain.ai'}
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate?.('Logout')}
          className="text-[#F6F3EA]/45 hover:text-[#F6F3EA]"
          aria-label="Log out"
        >
          <LogOut size={18} />
        </button>
      </div>
    </aside>
  );
}
