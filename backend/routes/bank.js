const crypto = require('crypto');
const express = require('express');
const auth = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');

const router = express.Router();
const banks = [
  { code: 'HDFC', name: 'HDFC Bank' },
  { code: 'ICICI', name: 'ICICI Bank' },
  { code: 'SBI', name: 'State Bank of India' },
  { code: 'AXIS', name: 'Axis Bank' },
];

const maskAccount = (number) => `XXXX XXXX ${number.slice(-4)}`;
const fakeAccountNumber = () => String(crypto.randomInt(1000000000, 9999999999));

router.get('/options', auth, (_req, res) => res.json({ banks }));

router.post('/initiate', auth, asyncHandler(async (req, res) => {
  const bank = banks.find((item) => item.code === req.body.bankCode);
  if (!bank) return res.status(400).json({ error: 'Unknown bank code.' });

  const accountNumber = fakeAccountNumber();
  const { data, error } = await req.supabase
    .from('bank_consents')
    .insert({
      user_id: req.user.id,
      bank_code: bank.code,
      bank_name: bank.name,
      status: 'PENDING',
      account_number: accountNumber,
      masked_account: maskAccount(accountNumber),
      balance: Number((Math.random() * 500000 + 5000).toFixed(2)),
    })
    .select('consent_id,status,bank_name')
    .single();

  if (error) return res.status(500).json({ error: 'Could not initiate bank consent.' });
  return res.status(201).json({
    consentId: data.consent_id,
    bankName: data.bank_name,
    status: data.status,
  });
}));

router.get('/status/:consentId', auth, asyncHandler(async (req, res) => {
  const { data: consent, error } = await req.supabase
    .from('bank_consents')
    .select('consent_id,bank_code,bank_name,status,account_number,masked_account,balance,created_at')
    .eq('consent_id', req.params.consentId)
    .eq('user_id', req.user.id)
    .maybeSingle();
  if (error) return res.status(500).json({ error: 'Could not read bank consent status.' });
  if (!consent) return res.status(404).json({ error: 'Consent not found.' });

  const elapsedMs = Date.now() - new Date(consent.created_at).getTime();
  const status = elapsedMs >= 4000 ? 'LINKED' : elapsedMs >= 2000 ? 'CONSENT_APPROVED' : 'PENDING';
  if (status !== consent.status) {
    const { error: updateError } = await req.supabase
      .from('bank_consents')
      .update({ status })
      .eq('consent_id', consent.consent_id)
      .eq('user_id', req.user.id);
    if (updateError) return res.status(500).json({ error: 'Could not update bank consent status.' });
  }

  if (status === 'LINKED') {
    const { data: current, error: profileError } = await req.supabase
      .from('profiles')
      .select('profile')
      .eq('id', req.user.id)
      .single();
    if (profileError) return res.status(500).json({ error: 'Could not update linked account profile.' });

    const profile = current.profile || {};
    const { error: saveError } = await req.supabase
      .from('profiles')
      .update({
        profile: {
          ...profile,
          bank: {
            ...(profile.bank || {}),
            bankName: consent.bank_name,
            accountNo: consent.account_number,
            isLinked: true,
          },
        },
      })
      .eq('id', req.user.id);
    if (saveError) return res.status(500).json({ error: 'Could not save linked account details.' });
  }

  return res.json({
    status,
    bankName: consent.bank_name,
    maskedAccount: consent.masked_account,
    balance: Number(consent.balance) || 0,
    accountNumber: status === 'LINKED' ? consent.account_number : null,
  });
}));

module.exports = router;
