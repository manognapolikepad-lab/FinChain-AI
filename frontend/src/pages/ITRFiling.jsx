import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import api, { downloadFile } from '../api';
import { LiquidButton } from '../components/ui/liquid-glass-button';
import BankPanLink from '../components/BankPanLink';

const emptyProfile = {
  pan: '',
  dob: '',
  fatherName: '',
  address: { flatNo: '', premisesName: '', street: '', city: '', state: '', pincode: '' },
  bankAccount: { accountNo: '', ifsc: '', accountType: 'Savings' },
  assessmentYear: '2026-27',
};

export default function ITRFiling() {
  const [profile, setProfile] = useState(emptyProfile);
  const [saving, setSaving] = useState(false);
  const [autoSaving, setAutoSaving] = useState(false);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [saveMessage, setSaveMessage] = useState('');
  const autoSaveTimer = useRef(null);
  const saveQueue = useRef(Promise.resolve());

  const saveDraft = useCallback((draft) => {
    const request = saveQueue.current.then(() => api.post('/itr/profile', draft));
    saveQueue.current = request.then(() => undefined, () => undefined);
    return request;
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/profile'),
      api.get(`/itr/draft?assessmentYear=${encodeURIComponent(emptyProfile.assessmentYear)}`),
    ])
      .then(([profileRes, draftRes]) => {
        const p = profileRes.data.profile || {};
        const draft = draftRes.data.draft?.data || {};
        if (!active) return;
        setProfile({
          ...emptyProfile,
          ...draft,
          pan: draft.pan || profileRes.data.itrProfile?.pan || p.pan || '',
          dob: draft.dob || p.dob || '',
          fatherName: draft.fatherName || p.fatherName || '',
          address: { ...emptyProfile.address, ...(p.address || {}), ...(draft.address || {}) },
          bankAccount: {
            ...emptyProfile.bankAccount,
            ...(draft.bankAccount || {}),
            accountNo: draft.bankAccount?.accountNo || p.bank?.accountNo || '',
            ifsc: draft.bankAccount?.ifsc || p.bank?.ifsc || '',
            accountType: draft.bankAccount?.accountType || p.bank?.accountType || 'Savings',
          },
          assessmentYear: draft.assessmentYear || profileRes.data.itrProfile?.assessmentYear || emptyProfile.assessmentYear,
        });
        setProfileLoaded(true);
      })
      .catch((loadError) => {
        if (active) setError(loadError.response?.data?.msg || 'Could not load your saved ITR profile.');
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!profileLoaded) return undefined;
    let active = true;
    autoSaveTimer.current = setTimeout(async () => {
      if (active) {
        setAutoSaving(true);
        setSaveMessage('');
        setError('');
      }
      try {
        await saveDraft(profile);
        if (active) setSaveMessage('Draft saved automatically.');
      } catch (saveError) {
        if (active) setError(saveError.response?.data?.msg || 'Could not autosave your ITR draft.');
      } finally {
        if (active) setAutoSaving(false);
      }
    }, 800);
    return () => {
      active = false;
      clearTimeout(autoSaveTimer.current);
    };
  }, [profile, profileLoaded, saveDraft]);

  const setField = (path, value) => {
    setProfile((prev) => {
      const next = { ...prev };
      if (path.includes('.')) {
        const [group, key] = path.split('.');
        next[group] = { ...next[group], [key]: value };
      } else {
        next[path] = value;
      }
      return next;
    });
  };

  const saveAndGenerate = async () => {
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(profile.pan)) {
      setError('Enter a valid PAN in the format ABCDE1234F.');
      return;
    }
    if (!profile.dob || !profile.bankAccount.accountNo.trim()
      || !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(profile.bankAccount.ifsc)) {
      setError('Enter your date of birth, bank account number, and valid IFSC before generating.');
      return;
    }
    setSaving(true);
    setError('');
    setResult(null);
    clearTimeout(autoSaveTimer.current);

    try {
      await saveDraft(profile);
      const res = await api.post('/itr/generate', {});
      setResult(res.data);
      setSaveMessage('Draft saved and pre-fill generated.');
    } catch (err) {
      setError(err.response?.data?.msg || 'Could not generate the ITR JSON. Check the required fields.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-w-0 flex-1 p-4 pt-16 text-slate-200 sm:p-6 sm:pt-16 md:p-8 max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">ITR Filing Assistant</h1>
      <p className="text-sm text-slate-400 mb-6">
        FinChain AI does not submit returns directly to the Income Tax portal. The portal requires
        your own login and OTP verification. This feature prepares a download-ready pre-fill JSON for
        you to review and import yourself.
      </p>

      <BankPanLink
        onPanVerified={(pan) => setField('pan', pan)}
        onAccountLinked={(account) => setField('bankAccount.accountNo', account.accountNumber)}
      />

      <div className="bg-base-panel border border-base-border rounded-xl p-5 mb-6 space-y-4 shadow-card">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm mb-1 text-slate-300">PAN</label>
            <input
              className="w-full rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-sm outline-none focus:border-brand-teal"
              placeholder="ABCDE1234F"
              value={profile.pan}
              onChange={(e) => setField('pan', e.target.value.toUpperCase())}
            />
          </div>
          <div>
            <label className="block text-sm mb-1 text-slate-300">Date of Birth</label>
            <input
              className="w-full rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-sm outline-none focus:border-brand-teal"
              placeholder="DD/MM/YYYY"
              value=              {profile.dob}
              onChange={(e) => setField('dob', e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm mb-1 text-slate-300">Father's Name</label>
          <input
            className="w-full rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-sm outline-none focus:border-brand-teal"
            value={profile.fatherName}
            onChange={(e) => setField('fatherName', e.target.value)}
          />
        </div>

        <fieldset className="border border-white/10 rounded-lg p-3">
          <legend className="px-1 text-sm text-slate-300">Address</legend>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input className="rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-sm" placeholder="Flat / House No." value={profile.address.flatNo} onChange={(e) => setField('address.flatNo', e.target.value)} />
            <input className="rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-sm" placeholder="Premises / Building" value={profile.address.premisesName} onChange={(e) => setField('address.premisesName', e.target.value)} />
            <input className="rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-sm" placeholder="Street" value={profile.address.street} onChange={(e) => setField('address.street', e.target.value)} />
            <input className="rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-sm" placeholder="City" value={profile.address.city} onChange={(e) => setField('address.city', e.target.value)} />
            <input className="rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-sm" placeholder="State" value={profile.address.state} onChange={(e) => setField('address.state', e.target.value)} />
            <input className="rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-sm" placeholder="PIN Code" value={profile.address.pincode} onChange={(e) => setField('address.pincode', e.target.value)} />
          </div>
        </fieldset>

        <fieldset className="border border-white/10 rounded-lg p-3">
          <legend className="px-1 text-sm text-slate-300">Bank Account</legend>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input className="rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-sm" placeholder="Account No." value={profile.bankAccount.accountNo} onChange={(e) => setField('bankAccount.accountNo', e.target.value)} />
            <input className="rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-sm uppercase" placeholder="IFSC" value={profile.bankAccount.ifsc} onChange={(e) => setField('bankAccount.ifsc', e.target.value.toUpperCase())} />
            <select className="rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-sm" value={profile.bankAccount.accountType} onChange={(e) => setField('bankAccount.accountType', e.target.value)}>
              <option>Savings</option>
              <option>Current</option>
            </select>
          </div>
        </fieldset>

        <div>
          <label className="block text-sm mb-1 text-slate-300">Assessment Year</label>
          <input
            className="w-full rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-sm outline-none focus:border-brand-teal"
            value={profile.assessmentYear}
            onChange={(e) => setField('assessmentYear', e.target.value)}
          />
        </div>

        <LiquidButton
          onClick={saveAndGenerate}
          disabled={saving}
          className="w-full justify-center px-5 py-3 text-base font-semibold text-white"
        >
          <span>{saving ? 'Generating...' : 'Generate ITR Pre-fill JSON'}</span>
          {!saving && <ArrowRight className="h-4 w-4" />}
        </LiquidButton>

        <p role="status" className="text-sm text-slate-400">{autoSaving ? 'Saving draft…' : saveMessage}</p>
        {error && <p className="text-red-400 text-sm">{error}</p>}
      </div>

      {result && (
        <div className="bg-base-panel border border-base-border rounded-xl p-5 shadow-card">
          <p className="font-semibold mb-2">Pre-fill JSON generated</p>
          <p className="text-sm text-slate-400 mb-3">{result.msg}</p>
          <p className="text-sm">Old Regime Tax: ₹{result.taxSummary.oldRegimeTax.toLocaleString('en-IN')}</p>
          <p className="text-sm">New Regime Tax: ₹{result.taxSummary.newRegimeTax.toLocaleString('en-IN')}</p>
          <p className="text-sm font-medium mt-2">Recommended: {result.taxSummary.recommended} regime</p>

          <div className="flex gap-3 mt-4 flex-wrap">
            <button
              type="button"
              onClick={() => downloadFile(result.downloadPath, 'ITR-prefill.json')}
              className="bg-green-500 text-slate-950 px-4 py-2 rounded-lg text-sm font-medium"
            >
              Download ITR JSON
            </button>
            <a href={result.portalUrl} target="_blank" rel="noreferrer" className="border border-white/15 px-4 py-2 rounded-lg text-sm">Open Income Tax Portal</a>
          </div>

          <p className="text-xs text-slate-500 mt-4">
            Use the downloaded JSON only as a review/import aid after logging in to the official portal.
            FinChain AI never stores or accesses your tax portal login credentials.
          </p>
        </div>
      )}
    </div>
  );
}
