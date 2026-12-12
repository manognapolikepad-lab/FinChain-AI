import { Wallet, CreditCard, PiggyBank, Percent, HeartPulse, ShieldCheck, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import api from '../api';
import TargetCursor from '../components/TargetCursor.jsx';
import Topbar from '../components/Topbar.jsx';
import StatCard from '../components/StatCard.jsx';
import IncomeExpenseChart from '../components/IncomeExpenseChart.jsx';
import ExpenseDonut from '../components/ExpenseDonut.jsx';

const today = new Date().toLocaleDateString('en-US', {
  weekday: 'long',
  year: 'numeric',
  month: 'long',
  day: 'numeric',
});

export default function Dashboard({ user }) {
  const [summary, setSummary] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/itr/summary'), api.get('/dashboard')])
      .then(([itrRes, dashboardRes]) => {
        setSummary(itrRes.data);
        setDashboard(dashboardRes.data);
      })
      .catch(() => {
        setSummary(null);
        setDashboard(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
  const profile = user?.profile || {};
  const pan = profile.pan || 'PAN not saved';
  const bank = profile.bank || {};
  const bankLabel = bank.bankName ? `${bank.bankName} •••• ${String(bank.accountNo || '').slice(-4)}` : 'Bank not linked';

  return (
    <div className="flex-1 min-w-0">
      <TargetCursor
        spinDuration={2}
        hideDefaultCursor
        parallaxOn
        hoverDuration={0.2}
        cursorColor="#10b981"
        cursorColorOnTarget="#B497CF"
      />
      <Topbar title="Dashboard" subtitle={today} user={user} profile={profile} />

      <main className="p-8 space-y-6">
        {summary && summary.ready && (
          <div className="rounded-[10px] border border-[#D9C796] bg-[#EFE1B8]/50 p-5 shadow-card">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8C6D1F]">ITR pre-fill ready</p>
                <h2 className="mt-2 font-serif text-2xl font-semibold text-[#132420]">Your ITR is ready</h2>
                <p className="mt-2 text-sm text-[#3B4B45]">
                  {summary.transactionsAnalyzed} transactions analyzed • {summary.recommendedITRForm}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="rounded-lg border border-[#D9C796] bg-[#FCFAF4] px-4 py-3 text-right">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7A7F72]">Estimated tax</p>
                  <p className="font-serif text-lg font-semibold text-[#132420]">{fmt(summary.estimatedTax)}</p>
                </div>
                <Link
                  to="/itr/draft"
                  className="inline-flex items-center gap-2 rounded-lg bg-brand-teal px-4 py-3 text-sm font-semibold text-[#F6F3EA] shadow-card transition-transform hover:-translate-y-0.5"
                >
                  Review draft
                  <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="cursor-target"><StatCard label="Total Income" value={fmt(dashboard?.totalCredit)} icon={Wallet} accent="teal" trend="flat" trendLabel={`${dashboard?.transactionCount || 0}`} trendSuffix="transactions" /></div>
          <div className="cursor-target"><StatCard label="Total Expense" value={fmt(dashboard?.totalDebit)} icon={CreditCard} accent="red" trend="flat" trendLabel={`${dashboard?.transactionCount || 0}`} trendSuffix="transactions" /></div>
          <div className="cursor-target"><StatCard label="Total Savings" value={fmt(dashboard?.balance)} icon={PiggyBank} accent="blue" trend="up" trendLabel="Live" trendSuffix="account balance" /></div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="cursor-target"><StatCard label="Estimated Tax" value={fmt(summary?.estimatedTax)} icon={Percent} accent="gold" trend="flat" trendLabel={summary?.recommendedRegime || 'pending'} trendSuffix="recommended regime" /></div>
          <div className="cursor-target"><StatCard label="Financial Health" value={dashboard?.balance >= 0 ? 'Healthy' : 'Review'} icon={HeartPulse} accent="purple" trend={dashboard?.balance >= 0 ? 'up' : 'flat'} trendLabel={dashboard?.balance >= 0 ? 'Positive' : 'Check'} trendSuffix="cash position" /></div>
          <div className="cursor-target"><StatCard label="Blockchain Status" value="Not configured" icon={ShieldCheck} accent="cyan" trend="flat" trendSuffix="No on-chain notary" /></div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <IncomeExpenseChart income={dashboard?.totalCredit || 0} expense={dashboard?.totalDebit || 0} />
          <ExpenseDonut categories={dashboard?.spendingByCategory || {}} />
        </div>
      </main>
    </div>
  );
}
