import { useState } from 'react';
import api from '../api';

export default function TaxEstimator() {
  const [income, setIncome] = useState(800000);
  const [deductions, setDeductions] = useState(50000);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const calculate = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/tax/calculate', { annualIncome: income, deductions80C: deductions });
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.msg || 'Could not calculate tax.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 p-8 max-w-3xl mx-auto">
      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-brand-gold">Planning</p>
      <h1 className="mt-2 font-serif text-3xl font-semibold text-[#132420] mb-6">Tax Estimator &amp; Simulator</h1>

      <section className="rounded-xl border border-base-border bg-base-panel p-6 shadow-card">
      <label className="block mb-2 font-medium">Annual Income: ₹{income.toLocaleString('en-IN')}</label>
      <input type="range" min="200000" max="3000000" step="10000" value={income}
        onChange={(e) => setIncome(Number(e.target.value))} className="w-full mb-6" />

      <label className="block mb-2 font-medium">80C Deductions: ₹{deductions.toLocaleString('en-IN')}</label>
      <input type="range" min="0" max="150000" step="5000" value={deductions}
        onChange={(e) => setDeductions(Number(e.target.value))} className="w-full mb-6" />

      <button onClick={calculate} disabled={loading} className="w-full rounded-lg bg-brand-teal px-6 py-3 font-semibold text-white disabled:opacity-60">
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