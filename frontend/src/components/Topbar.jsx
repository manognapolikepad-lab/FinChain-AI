export default function Topbar({ title, subtitle, user, profile }) {
  const bank = profile?.bank || {};
  const pan = profile?.pan || 'PAN not saved';
  const bankLabel = bank.bankName ? `${bank.bankName} •••• ${String(bank.accountNo || '').slice(-4)}` : 'Bank not linked';

  return (
    <header className="sticky top-0 z-10 border-b border-base-border bg-base-bg/95 px-8 py-6 backdrop-blur-xl">
      <div className="flex h-full items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8C6D1F]">FinChain AI / Ledger</p>
          <h1 className="mt-1 font-serif text-[30px] font-semibold text-[#132420]">{title}</h1>
          {subtitle && <p className="text-sm text-[#3B4B45] mt-0.5">{subtitle}</p>}
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden rounded-lg border border-base-border bg-[#FCFAF4] px-4 py-2 md:block">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-[#E4ECE9] text-brand-teal flex items-center justify-center font-mono text-[10px] font-bold">PAN</div>
              <div className="text-left">
                <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#7A7F72]">PAN</p>
                <p className="text-sm font-medium text-[#132420]">{pan}</p>
              </div>
            </div>
            <div className="mt-2 flex items-center gap-3 border-t border-base-border pt-2">
              <div className="h-7 w-7 rounded-lg bg-[#EFE1B8] text-[#8C6D1F] flex items-center justify-center text-[10px] font-bold">B</div>
              <div className="text-left">
                <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#7A7F72]">Bank</p>
                <p className="text-xs text-[#3B4B45]">{bankLabel}</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-lg border border-base-border bg-[#FCFAF4] px-2 py-1.5 shadow-card">
            <img
              src={user?.avatarUrl || 'https://i.pravatar.cc/64?img=12'}
              alt=""
              className="h-11 w-11 rounded-full border border-brand-gold/50 object-cover"
            />
            <div className="text-right">
              <div className="text-sm font-medium text-[#132420]">{user?.name || 'Demo User'}</div>
              <div className="text-[11px] text-[#7A7F72]">{user?.email || 'demo@finchain.ai'}</div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
