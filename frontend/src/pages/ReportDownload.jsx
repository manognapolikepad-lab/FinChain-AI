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
    <div className="p-8 max-w-xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Financial Report</h1>
      <button onClick={generate} disabled={loading} className="bg-blue-600 text-white px-6 py-2 rounded mb-6">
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
