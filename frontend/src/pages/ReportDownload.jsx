import { useState } from 'react';
import api, { downloadFile } from '../api';

export default function ReportDownload() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const generate = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/report/generate');
      setReport(res.data);
    } catch (err) {
      setError(err.response?.data?.msg || 'Could not generate the report.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-w-0 flex-1 p-4 pt-16 sm:p-6 sm:pt-16 md:p-8 max-w-3xl mx-auto">
      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-brand-gold">Documents</p>
      <h1 className="mt-2 mb-6 font-serif text-3xl font-semibold">Financial Report</h1>
      <button onClick={generate} disabled={loading} className="mb-6 rounded-lg bg-brand-teal px-6 py-3 font-semibold text-white disabled:opacity-60">
        {loading ? 'Generating...' : 'Generate Report'}
      </button>

      {error && <p className="text-red-600 mb-4">{error}</p>}

      {report && (
        <div className="bg-white shadow rounded-xl p-4">
          <p className="mb-2">Report ready.</p>
          <button
            type="button"
            onClick={() => downloadFile(report.filePath, report.fileName)}
            className="text-blue-600 underline"
          >
            Download PDF
          </button>
          <div className="mt-4 p-3 bg-green-50 border border-green-300 rounded flex items-center gap-2">
            <span className="text-green-700 font-bold">SHA-256 fingerprint</span>
          </div>
          <p className="text-xs text-gray-500 mt-2 break-all">Hash: {report.hash}</p>
          <p className="text-xs text-gray-500 mt-1">
            The fingerprint is stored locally for integrity checks. FinChain does not
            currently write this hash to a blockchain.
          </p>
        </div>
      )}
    </div>
  );
}
