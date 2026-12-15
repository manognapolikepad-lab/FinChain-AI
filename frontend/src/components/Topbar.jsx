export default function Topbar({ title, subtitle, user, profile }) {
  const bank = profile?.bank || {};
  const pan = profile?.pan || 'PAN not saved';
  const bankLabel = bank.bankName ? `${bank.bankName} •••• ${String(bank.accountNo || '').slice(-4)}` : 'Bank not linked';
  const initials = (user?.name || 'Demo User')
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-10 border-b border-base-border bg-base-bg/95 px-4 py-4 pl-16 backdrop-blur-xl sm:px-6 sm:pl-16 md:px-8 md:py-5">
      <div className="flex min-h-14 items-center justify-between gap-3">
        <div>
          <p className="hidden font-mono text-[10px] uppercase tracking-[0.18em] text-[#8C6D1F] sm:block">FinChain AI / Ledger</p>
          <h1 className="mt-1 truncate font-serif text-2xl font-semibold text-[#132420] sm:text-[30px]">{title}</h1>
          {subtitle && <p className="mt-0.5 text-xs text-[#3B4B45] sm:text-sm">{subtitle}</p>}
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

          <div className="flex min-w-0 items-center gap-2 rounded-lg border border-base-border bg-[#FCFAF4] px-2 py-1.5 shadow-card sm:gap-3">
            <div aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-brand-gold/50 bg-brand-teal text-xs font-semibold text-white sm:h-11 sm:w-11">{initials}</div>
            <div className="hidden min-w-0 text-right sm:block">
              <div className="max-w-40 truncate text-sm font-medium text-[#132420]">{user?.name || 'Demo User'}</div>
              <div className="max-w-40 truncate text-[11px] text-[#7A7F72]">{user?.email || 'demo@finchain.ai'}</div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
