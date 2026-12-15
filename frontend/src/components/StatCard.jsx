import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';

const ACCENTS = {
  teal: { border: 'border-l-brand-teal', iconBg: 'bg-[#E4ECE9]', iconText: 'text-brand-teal' },
  red: { border: 'border-l-brand-red', iconBg: 'bg-[#F3E3DD]', iconText: 'text-brand-red' },
  blue: { border: 'border-l-brand-blue', iconBg: 'bg-[#E3EBEA]', iconText: 'text-brand-blue' },
  gold: { border: 'border-l-brand-gold', iconBg: 'bg-[#EFE1B8]', iconText: 'text-[#8C6D1F]' },
  purple: { border: 'border-l-brand-purple', iconBg: 'bg-[#EEE6ED]', iconText: 'text-brand-purple' },
  cyan: { border: 'border-l-brand-cyan', iconBg: 'bg-[#E4ECE9]', iconText: 'text-brand-cyan' },
};

export default function StatCard({
  label,
  value,
  icon: Icon,
  accent = 'teal',
  trend = 'flat',
  trendLabel,
  trendSuffix,
}) {
  const a = ACCENTS[accent] || ACCENTS.teal;
  const TrendIcon = trend === 'up' ? ArrowUpRight : trend === 'down' ? ArrowDownRight : Minus;
  const trendColor =
    trend === 'up' ? 'text-brand-green' : trend === 'down' ? 'text-brand-red' : 'text-[#7A7F72]';

  return (
    <div
      className={`group relative overflow-hidden rounded-[10px] border border-base-border bg-base-panel p-5 shadow-card ${a.border} border-l-4`}
    >

      <div className="relative">
        <div className="flex items-start justify-between">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7A7F72] font-medium">
            {label}
          </span>
          {Icon && (
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${a.iconBg}`}>
              <Icon size={16} className={a.iconText} />
            </div>
          )}
        </div>

        <div className="mt-5 font-serif text-[28px] font-semibold leading-none tracking-tight text-[#132420]">
          {value === null || value === undefined ? (
            <span aria-label="Loading" className="inline-block h-7 w-32 animate-pulse rounded bg-[#E4ECE9]" />
          ) : value}
        </div>

        {(trendLabel || trendSuffix) && (
          <div className="mt-3 flex items-center gap-1.5 text-[12px]">
            <TrendIcon size={14} className={trendColor} />
            {trendLabel && <span className={`font-medium ${trendColor}`}>{trendLabel}</span>}
            {trendSuffix && <span className="text-[#7A7F72]">{trendSuffix}</span>}
          </div>
        )}
      </div>
    </div>
  );
}
