import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, FileCheck2, RefreshCw, ShieldCheck } from 'lucide-react';
import api from '../api';

const formatRupees = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;

export default function ITRDraft() {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/itr/summary');
      setSummary(data);
    } catch (err) {
      setError(err.response?.data?.msg || 'Could not load your ITR summary.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  return (
    <main className="min-h-screen bg-base-bg p-4 pt-16 text-[#132420] sm:p-6 sm:pt-16 md:p-10">
      <div className="mx-auto max-w-4xl">
        <Link to="/dashboard" className="inline-flex items-center gap-2 text-sm text-[#63716B] hover:text-brand-teal">
          <ArrowLeft size={16} /> Back to dashboard
        </Link>

        <section className="mt-6 rounded-2xl border border-base-border bg-base-panel p-6 shadow-card md:p-8">
          <div className="flex items-start gap-4">
            <div className="rounded-xl bg-[#E4ECE9] p-3 text-brand-teal"><FileCheck2 size={24} /></div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-brand-gold">Tax filing readiness</p>
              <h1 className="mt-2 font-serif text-3xl font-semibold">ITR summary</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#63716B]">
                Review the information currently available to FinChain. This is a planning summary, not a filed return.
              </p>
            </div>
          </div>

          {loading && <p className="mt-8 text-sm text-[#63716B]">Loading your ITR summary…</p>}
          {error && (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <p>{error}</p>
              <button type="button" onClick={loadSummary} className="mt-3 inline-flex items-center gap-2 font-semibold">
                <RefreshCw size={14} /> Try again
              </button>
            </div>
          )}

          {summary && !loading && (
            <>
              <div className={`mt-7 flex items-center gap-3 rounded-xl border p-4 ${summary.ready ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50'}`}>
                <ShieldCheck className={summary.ready ? 'text-emerald-700' : 'text-amber-700'} size={20} />
                <div>
                  <p className="font-semibold">{summary.ready ? 'Profile details ready for pre-fill' : 'More details needed before pre-fill'}</p>
                  <p className="mt-1 text-sm text-[#63716B]">
                    {summary.ready ? 'Required PAN, date of birth, and bank details are saved.' : 'Add PAN, date of birth, bank account, and IFSC in the ITR filing form.'}
                  </p>
                </div>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-xl border border-base-border p-4">
                  <p className="text-xs uppercase tracking-wide text-[#63716B]">Suggested form</p>
                  <p className="mt-2 font-semibold">{summary.recommendedITRForm}</p>
                </div>
                <div className="rounded-xl border border-base-border p-4">
                  <p className="text-xs uppercase tracking-wide text-[#63716B]">Estimated tax</p>
                  <p className="mt-2 font-serif text-xl font-semibold">{formatRupees(summary.estimatedTax)}</p>
                </div>
                <div className="rounded-xl border border-base-border p-4">
                  <p className="text-xs uppercase tracking-wide text-[#63716B]">Transactions analyzed</p>
                  <p className="mt-2 font-serif text-xl font-semibold">{summary.transactionsAnalyzed}</p>
                </div>
              </div>

              <p className="mt-5 text-sm text-[#63716B]">
                Based on the simplified demo tax calculation, the {summary.recommendedRegime} regime currently estimates lower tax.
                Verify figures with a qualified tax professional before filing.
              </p>

              <Link to="/itr" className="mt-7 inline-flex items-center gap-2 rounded-lg bg-brand-teal px-5 py-3 text-sm font-semibold text-white">
                {summary.ready ? 'Generate pre-fill JSON' : 'Complete ITR details'} <ArrowRight size={16} />
              </Link>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
