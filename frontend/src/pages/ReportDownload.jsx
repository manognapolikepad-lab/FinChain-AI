import { useCallback, useEffect, useState } from 'react';
import api, { downloadFile } from '../api';
import { useAuth } from '../contexts/AuthContext.jsx';
import { supabase } from '../lib/supabase';

export default function ReportDownload() {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [downloading, setDownloading] = useState('');
  const [error, setError] = useState('');

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/report');
      setReports(data.reports || []);
    } catch (requestError) {
      setError(requestError.response?.data?.msg || 'Could not load saved reports.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  useEffect(() => {
    if (!supabase || !user?.id) return undefined;
    const channel = supabase
      .channel(`reports:${user.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'reports', filter: `user_id=eq.${user.id}` },
        () => loadReports()
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [loadReports, user?.id]);

  const generate = async () => {
    setGenerating(true);
    setError('');
    try {
      await api.get('/report/generate');
      await loadReports();
    } catch (requestError) {
      setError(requestError.response?.data?.msg || 'Could not generate the report.');
    } finally {
      setGenerating(false);
    }
  };

  const download = async (report) => {
    setDownloading(report.id);
    setError('');
    try {
      await downloadFile(`/report/download/${report.id}`, report.file_name);
    } catch (requestError) {
      setError(requestError.response?.data?.msg || 'Could not download the report.');
    } finally {
      setDownloading('');
    }
  };

  return (
    <div className="min-w-0 flex-1 p-4 pt-16 sm:p-6 sm:pt-16 md:p-8 max-w-3xl mx-auto">
      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-brand-gold">Documents</p>
      <h1 className="mt-2 mb-6 font-serif text-3xl font-semibold">Financial Reports</h1>
      <button onClick={generate} disabled={generating} className="mb-6 rounded-lg bg-brand-teal px-6 py-3 font-semibold text-white disabled:opacity-60">
        {generating ? 'Generating and saving…' : 'Generate Report'}
      </button>
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <section aria-label="Saved reports" className="space-y-3">
        {loading && <p role="status" className="rounded-xl border border-base-border bg-base-panel p-5 text-sm text-[#63716B]">Loading your saved reports…</p>}
        {!loading && reports.length === 0 && !error && (
          <p className="rounded-xl border border-base-border bg-base-panel p-5 text-sm text-[#63716B]">No reports yet. Generate one to save a user-specific PDF.</p>
        )}
        {reports.map((report) => (
          <article key={report.id} className="rounded-xl border border-base-border bg-base-panel p-5 shadow-card transition hover:-translate-y-0.5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="font-semibold">{report.file_name}</h2>
                <p className="mt-1 text-xs text-[#63716B]">{new Date(report.created_at).toLocaleString()}</p>
                <p className="mt-3 break-all font-mono text-xs text-[#63716B]">SHA-256 · {report.sha256}</p>
              </div>
              <button
                type="button"
                onClick={() => download(report)}
                disabled={downloading === report.id}
                className="rounded-lg border border-base-border px-4 py-2 text-sm font-medium disabled:opacity-60"
              >
                {downloading === report.id ? 'Downloading…' : 'Download PDF'}
              </button>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
