import { useCallback, useEffect, useMemo, useState } from 'react';
import { Landmark, RefreshCw, UploadCloud } from 'lucide-react';
import api from '../api';
import { useAuth } from '../contexts/AuthContext.jsx';
import { supabase } from '../lib/supabase';

function PageHeading({ eyebrow, title, description }) {
  return (
    <div className="mb-6">
      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-brand-gold">{eyebrow}</p>
      <h1 className="mt-2 font-serif text-3xl font-semibold text-[#132420]">{title}</h1>
      {description && <p className="mt-2 max-w-2xl text-sm text-[#63716B]">{description}</p>}
    </div>
  );
}

export function Transactions() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [search, setSearch] = useState('');
  const [type, setType] = useState('all');
  const [sort, setSort] = useState('newest');
  const [preferencesReady, setPreferencesReady] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [transactionResponse, workspaceResponse] = await Promise.all([
        api.get('/dashboard/transactions'),
        api.get('/workspace'),
      ]);
      setTransactions(transactionResponse.data.transactions || []);
      const savedState = workspaceResponse.data.state || {};
      setSearch(savedState.transactionSearch || '');
      setType(savedState.transactionType || 'all');
      setSort(savedState.transactionSort || 'newest');
      setPreferencesReady(true);
    } catch (err) {
      setError(err.response?.data?.msg || 'Could not load transactions and workspace preferences.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (!supabase || !user?.id) return undefined;
    const channel = supabase
      .channel(`transactions:${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions', filter: `user_id=eq.${user.id}` }, load)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [load, user?.id]);

  useEffect(() => {
    if (!preferencesReady) return undefined;
    const timeout = setTimeout(() => {
      api.put('/workspace', {
        state: { transactionSearch: search, transactionType: type, transactionSort: sort },
      }).catch((err) => {
        setError(err.response?.data?.msg || 'Could not save your workspace preferences.');
      });
    }, 500);
    return () => clearTimeout(timeout);
  }, [preferencesReady, search, sort, type]);

  const visibleTransactions = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    return transactions
      .filter((transaction) => type === 'all' || transaction.type === type)
      .filter((transaction) => !normalizedSearch || `${transaction.description} ${transaction.category}`.toLowerCase().includes(normalizedSearch))
      .sort((left, right) => {
        const order = new Date(right.created_at || right.date).getTime() - new Date(left.created_at || left.date).getTime();
        return sort === 'newest' ? order : -order;
      });
  }, [search, sort, transactions, type]);

  return (
    <main className="min-w-0 flex-1 p-4 pt-16 sm:p-6 sm:pt-16 md:p-8">
      <div className="flex items-start justify-between gap-4">
        <PageHeading eyebrow="Ledger" title="Transactions" description="Recent credits and debits stored for your account." />
        <button type="button" onClick={load} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border border-base-border bg-base-panel px-3 py-2 text-sm disabled:opacity-60">
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>
      {error && <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"><span>{error}</span><button type="button" onClick={load} className="font-semibold underline">Try again</button></div>}
      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
        <input aria-label="Search transactions" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search description or category" className="rounded-lg border border-base-border bg-base-panel px-3 py-2 text-sm" />
        <select aria-label="Filter by transaction type" value={type} onChange={(event) => setType(event.target.value)} className="rounded-lg border border-base-border bg-base-panel px-3 py-2 text-sm">
          <option value="all">All activity</option><option value="credit">Income</option><option value="debit">Expenses</option>
        </select>
        <select aria-label="Sort transactions" value={sort} onChange={(event) => setSort(event.target.value)} className="rounded-lg border border-base-border bg-base-panel px-3 py-2 text-sm">
          <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
        </select>
      </div>
      <div className="overflow-hidden rounded-xl border border-base-border bg-base-panel shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-base-border bg-[#F1EEE4] text-[#63716B]">
              <tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Description</th><th className="px-4 py-3">Category</th><th className="px-4 py-3 text-right">Amount</th></tr>
            </thead>
            <tbody>
              {visibleTransactions.map((tx) => (
                <tr key={tx.id} className="border-b border-base-border last:border-0">
                  <td className="px-4 py-3 text-[#63716B]">{tx.date}</td>
                  <td className="px-4 py-3 font-medium">{tx.description}</td>
                  <td className="px-4 py-3">{tx.category || 'uncategorized'}</td>
                  <td className={`px-4 py-3 text-right font-semibold ${tx.type === 'credit' ? 'text-brand-teal' : 'text-brand-red'}`}>
                    {tx.type === 'credit' ? '+' : '-'}₹{Number(Math.abs(tx.amount)).toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading && <p role="status" className="p-8 text-center text-sm text-[#63716B]">Loading transactions…</p>}
          {!loading && !error && visibleTransactions.length === 0 && <p className="p-8 text-center text-sm text-[#63716B]">{transactions.length ? 'No transactions match these filters.' : 'No transactions yet. Upload a CSV statement to begin.'}</p>}
        </div>
      </div>
    </main>
  );
}

export function UploadStatement() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [inputKey, setInputKey] = useState(0);

  const upload = async () => {
    if (!file) return setMessage({ type: 'error', text: 'Choose a CSV or PDF statement first.' });
    setLoading(true);
    setMessage(null);
    const form = new FormData();
    form.append('statement', file);
    try {
      const res = await api.post('/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } });
      const skipped = Number(res.data.skippedRows || 0);
      setMessage({
        type: 'success',
        text: `${res.data.count} transactions imported${skipped ? `; ${skipped} invalid rows skipped` : ''}.`,
      });
      setFile(null);
      setInputKey((key) => key + 1);
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.msg || 'Statement upload failed.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-w-0 flex-1 p-4 pt-16 sm:p-6 sm:pt-16 md:p-8">
      <PageHeading eyebrow="Data import" title="Upload Statement" description="Import a bank CSV to update dashboard totals and spending categories." />
      <section className="max-w-2xl rounded-xl border border-base-border bg-base-panel p-6 shadow-card">
        <label className="flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-base-border bg-[#F8F6EF] text-center">
          <UploadCloud className="mb-3 text-brand-teal" size={30} />
          <span className="font-medium">{file ? file.name : 'Choose a statement file'}</span>
          <span className="mt-1 text-xs text-[#63716B]">CSV only · maximum 10 MB</span>
          <input key={inputKey} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => { setFile(e.target.files?.[0] || null); setMessage(null); }} />
        </label>
        {message && <p className={`mt-4 rounded-lg px-4 py-3 text-sm ${message.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{message.text}</p>}
        <button type="button" onClick={upload} disabled={loading} className="mt-5 w-full rounded-lg bg-brand-teal px-4 py-3 font-semibold text-white disabled:opacity-60">
          {loading ? 'Processing...' : 'Upload statement'}
        </button>
      </section>
    </main>
  );
}

export function AIInsights() {
  const [insights, setInsights] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const loadInsights = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/ai/insights');
      setInsights(data.insights);
    } catch (err) {
      setError(err.response?.data?.msg || 'Could not load insights. Upload transactions or try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadInsights(); }, []);

  return (
    <main className="min-w-0 flex-1 p-4 pt-16 sm:p-6 sm:pt-16 md:p-8">
      <PageHeading eyebrow="Personal intelligence" title="AI Insights" description="A concise review generated from your stored transactions." />
      <section className="max-w-3xl rounded-xl border border-base-border bg-base-panel p-6 shadow-card">
        {loading ? <p role="status" className="text-sm text-[#63716B]">Analyzing transactions...</p> : error ? (
          <div role="alert" className="text-sm text-red-700"><p>{error}</p><button type="button" onClick={loadInsights} className="mt-3 font-semibold underline">Try again</button></div>
        ) : <p className="whitespace-pre-wrap text-sm leading-7 text-[#3B4B45]">{insights}</p>}
      </section>
    </main>
  );
}

export function BlockchainStatus() {
  const [bank, setBank] = useState('HDFC');
  const [consentId, setConsentId] = useState('');
  const [status, setStatus] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const initiate = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/bank/initiate', { bankCode: bank });
      setConsentId(res.data.consentId);
      setStatus(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not initiate bank consent.');
    } finally {
      setLoading(false);
    }
  };

  const refresh = async () => {
    if (!consentId) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/bank/status/${consentId}`);
      setStatus(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not read consent status.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-w-0 flex-1 p-4 pt-16 sm:p-6 sm:pt-16 md:p-8">
      <PageHeading eyebrow="Account linking" title="Bank & Consent" description="Run the demo account-aggregator flow or review the current simulated link status." />
      <section className="max-w-xl rounded-xl border border-base-border bg-base-panel p-6 shadow-card">
        <div className="mb-5 flex items-center gap-3"><Landmark className="text-brand-teal" /><h2 className="font-semibold">Link a demo account</h2></div>
        <label className="mb-2 block text-sm text-[#63716B]">Bank</label>
        <select value={bank} onChange={(e) => setBank(e.target.value)} className="mb-4 w-full rounded-lg border border-base-border bg-white px-3 py-2.5">
          <option value="HDFC">HDFC Bank</option><option value="ICICI">ICICI Bank</option><option value="SBI">State Bank of India</option><option value="AXIS">AXIS Bank</option>
        </select>
        <button type="button" onClick={initiate} disabled={loading} className="w-full rounded-lg bg-brand-teal px-4 py-3 font-semibold text-white disabled:opacity-60">
          {loading ? 'Working...' : 'Initiate consent'}
        </button>
        {consentId && (
          <div className="mt-5 rounded-lg border border-base-border bg-[#F8F6EF] p-4">
            <div className="flex items-center justify-between gap-3">
              <div><p className="text-xs text-[#63716B]">Consent status</p><p className="mt-1 font-semibold">{status?.status || 'PENDING'}</p></div>
              <button type="button" onClick={refresh} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border border-base-border bg-white px-3 py-2 text-sm disabled:opacity-60"><RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh</button>
            </div>
            {status?.maskedAccount && <p className="mt-3 text-sm text-[#63716B]">{status.maskedAccount}</p>}
          </div>
        )}
        {error && <p className="mt-4 text-sm text-red-700">{error}</p>}
        <p className="mt-5 text-xs text-[#63716B]">This is a local simulation. No real bank credentials or funds are accessed.</p>
      </section>
    </main>
  );
}
