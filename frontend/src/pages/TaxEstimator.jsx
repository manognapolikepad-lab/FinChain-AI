import { useEffect, useState } from 'react';
import api from '../api';

export default function TaxEstimator() {
  const [income, setIncome] = useState('');
  const [deductions, setDeductions] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);

  useEffect(() => {
    api.get('/profile')
      .then(({ data }) => {
        setIncome(String(data.annualIncome || ''));
        setDeductions(String(data.investments80C || ''));
      })
      .catch((err) => {
        setError(err.response?.data?.msg || 'Saved tax details could not be loaded. Enter your values below.');
      })
      .finally(() => setProfileLoading(false));
  }, []);

  const calculate = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/tax/calculate', {
        annualIncome: Number(income),
        deductions80C: Number(deductions || 0),
      });
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.msg || 'Could not calculate tax.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-w-0 flex-1 p-4 pt-16 sm:p-6 sm:pt-16 md:p-8 max-w-3xl mx-auto">
      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-brand-gold">Planning</p>
      <h1 className="mt-2 font-serif text-3xl font-semibold text-[#132420] mb-6">Tax Estimator &amp; Simulator</h1>

      <section className="rounded-xl border border-base-border bg-base-panel p-6 shadow-card">
        <p className="mb-5 text-sm text-[#63716B]">
          {profileLoading ? 'Loading your saved tax details…' : 'Your saved annual income and Section 80C amount are prefilled when available.'}
        </p>
        <label htmlFor="annual-income" className="mb-2 block text-sm font-medium">Annual income (₹)</label>
        <input id="annual-income" type="number" min="1" step="1000" required value={income}
          onChange={(e) => { setIncome(e.target.value); setResult(null); }}
          className="mb-5 w-full rounded-lg border border-base-border bg-white px-3 py-2.5 outline-none focus:border-brand-teal" />

        <label htmlFor="deductions-80c" className="mb-2 block text-sm font-medium">Section 80C deductions (₹)</label>
        <input id="deductions-80c" type="number" min="0" step="1000" value={deductions}
          onChange={(e) => { setDeductions(e.target.value); setResult(null); }}
          className="mb-6 w-full rounded-lg border border-base-border bg-white px-3 py-2.5 outline-none focus:border-brand-teal" />

        <button onClick={calculate} disabled={loading || profileLoading || !income} className="w-full rounded-lg bg-brand-teal px-6 py-3 font-semibold text-white disabled:opacity-60">
          {loading ? 'Calculating...' : 'Calculate and save'}
        </button>
      </section>

      {result && (
        <div className="mt-6 grid gap-4 rounded-xl border border-base-border bg-base-panel p-5 shadow-card md:grid-cols-2">
          <div><p className="text-sm text-[#63716B]">Old Regime Tax</p><p className="mt-1 font-serif text-2xl">₹{result.oldRegimeTax.toLocaleString('en-IN')}</p></div>
          <div><p className="text-sm text-[#63716B]">New Regime Tax</p><p className="mt-1 font-serif text-2xl">₹{result.newRegimeTax.toLocaleString('en-IN')}</p></div>
          <p className="font-semibold md:col-span-2">Recommended: {result.recommended} regime (potential savings ₹{result.savings.toLocaleString('en-IN')})</p>
        </div>
      )}
      {error && <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
    </div>
  );
}