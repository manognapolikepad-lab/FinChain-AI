import { useEffect, useRef, useState } from 'react';
import { Building2, CheckCircle2, Download, ShieldCheck } from 'lucide-react';
import api from '../api';

const BANKS = [
  { code: 'HDFC', name: 'HDFC Bank' },
  { code: 'ICICI', name: 'ICICI Bank' },
  { code: 'SBI', name: 'State Bank of India' },
  { code: 'AXIS', name: 'Axis Bank' },
];

export default function BankPanLink({ onAccountLinked, onPanVerified, reportId = 'itr-draft' }) {
  const [selectedBank, setSelectedBank] = useState('');
  const [bankStatus, setBankStatus] = useState(null);
  const [linkedAccount, setLinkedAccount] = useState(null);
  const [pan, setPan] = useState('');
  const [name, setName] = useState('');
  const [panResult, setPanResult] = useState(null);
  const [panLoading, setPanLoading] = useState(false);
  const pollRef = useRef(null);

  useEffect(() => () => clearInterval(pollRef.current), []);

  const startBankLink = async () => {
    if (!selectedBank) return;
    setBankStatus('PENDING');
    setLinkedAccount(null);
    try {
      const { data } = await api.post('/bank/initiate', { bankCode: selectedBank });
      pollRef.current = setInterval(async () => {
        try {
          const { data: statusData } = await api.get(`/bank/status/${data.consentId}`);
          setBankStatus(statusData.status);
          if (statusData.status === 'LINKED') {
            setLinkedAccount(statusData);
            onAccountLinked?.(statusData);
            clearInterval(pollRef.current);
          }
        } catch {
          clearInterval(pollRef.current);
          setBankStatus('ERROR');
        }
      }, 1000);
    } catch {
      setBankStatus('ERROR');
    }
  };

  const verifyPan = async () => {
    setPanLoading(true);
    setPanResult(null);
    try {
      const { data } = await api.post('/pan/verify', { pan, name });
      setPanResult(data);
      onPanVerified?.(data.pan);
    } catch (err) {
      setPanResult(err.response?.data || { status: 'ERROR', message: 'Verification failed.' });
    } finally {
      setPanLoading(false);
    }
  };

  const downloadCsv = async () => {
    const response = await api.get(`/report/csv/${reportId}`, { responseType: 'blob' });
    const url = URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ITR_Draft_${reportId}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const statusLabel = { PENDING: 'Waiting for consent approval…', CONSENT_APPROVED: 'Consent approved — fetching account data…', LINKED: 'Bank account linked', ERROR: 'Could not link the bank account.' };

  return (
    <section className="mb-6 grid gap-5 rounded-xl border border-base-border bg-base-panel p-5 shadow-card md:grid-cols-2">
      <div>
        <div className="flex items-center gap-2"><Building2 size={18} className="text-brand-teal" /><h2 className="font-semibold">Link bank account</h2></div>
        <select className="mt-4 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm" value={selectedBank} onChange={(event) => setSelectedBank(event.target.value)}>
          <option value="">Select your bank</option>
          {BANKS.map((bank) => <option key={bank.code} value={bank.code}>{bank.name}</option>)}
        </select>
        <button type="button" onClick={startBankLink} disabled={!selectedBank || bankStatus === 'PENDING'} className="mt-3 rounded-lg bg-brand-teal px-4 py-2 text-sm font-medium text-slate-950 disabled:opacity-50">Link account</button>
        {bankStatus && <p className="mt-3 text-sm text-slate-300">{statusLabel[bankStatus]}{linkedAccount && <><br />{linkedAccount.bankName} · {linkedAccount.maskedAccount} · Balance ₹{Number(linkedAccount.balance).toLocaleString('en-IN')}</>}</p>}
      </div>
      <div>
        <div className="flex items-center gap-2"><ShieldCheck size={18} className="text-brand-blue" /><h2 className="font-semibold">Verify PAN</h2></div>
        <input className="mt-4 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm uppercase" placeholder="ABCDE1234F" value={pan} onChange={(event) => setPan(event.target.value.toUpperCase())} maxLength={10} />
        <input className="mt-3 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm" placeholder="Name as per PAN" value={name} onChange={(event) => setName(event.target.value)} />
        <button type="button" onClick={verifyPan} disabled={panLoading || pan.length !== 10} className="mt-3 rounded-lg border border-brand-blue/50 px-4 py-2 text-sm font-medium text-brand-blue disabled:opacity-50">{panLoading ? 'Verifying…' : 'Verify PAN'}</button>
        {panResult && <p className={`mt-3 flex items-center gap-1 text-sm ${panResult.status === 'VERIFIED' ? 'text-brand-green' : 'text-brand-red'}`}>{panResult.status === 'VERIFIED' && <CheckCircle2 size={16} />}{panResult.status === 'VERIFIED' ? `Verified${panResult.nameMatch ? ' — name matches' : ''}` : panResult.message}</p>}
        <button type="button" onClick={downloadCsv} className="mt-4 inline-flex items-center gap-2 text-sm text-slate-300 hover:text-white"><Download size={16} />Download ITR draft CSV</button>
      </div>
    </section>
  );
}
