const express = require('express');
const auth = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');
const { calcOldRegime, calcNewRegime } = require('../utils/taxCalc');
const { buildITR1 } = require('../utils/itrSchema');

const router = express.Router();

router.get('/summary', auth, asyncHandler(async (req, res) => {
  const [profileResult, transactionResult] = await Promise.all([
    req.supabase
      .from('profiles')
      .select('annual_income,investments_80c,itr_profile')
      .eq('id', req.user.id)
      .single(),
    req.supabase
      .from('transactions')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', req.user.id),
  ]);
  if (profileResult.error || transactionResult.error) {
    return res.status(500).json({ msg: 'Could not load ITR summary.' });
  }

  const profile = profileResult.data;
  const itrProfile = profile.itr_profile || {};
  const income = Number(profile.annual_income) || 0;
  const deductions = Number(profile.investments_80c) || 0;
  const oldRegimeTax = calcOldRegime(income, deductions, 0, 0);
  const newRegimeTax = calcNewRegime(income);
  const ready = Boolean(
    itrProfile.pan && itrProfile.dob && itrProfile.bankAccount?.accountNo && itrProfile.bankAccount?.ifsc
  );

  return res.json({
    ready,
    transactionsAnalyzed: transactionResult.count || 0,
    recommendedITRForm: income > 5000000 ? 'ITR-2 (review required)' : 'ITR-1 (Sahaj)',
    estimatedTax: Math.min(oldRegimeTax, newRegimeTax),
    recommendedRegime: oldRegimeTax <= newRegimeTax ? 'old' : 'new',
    oldRegimeTax,
    newRegimeTax,
  });
}));

router.get('/draft', auth, asyncHandler(async (req, res) => {
  const assessmentYear = String(req.query.assessmentYear || '2026-27').slice(0, 12);
  const { data, error } = await req.supabase
    .from('itr_drafts')
    .select('id,assessment_year,data,status,updated_at')
    .eq('user_id', req.user.id)
    .eq('assessment_year', assessmentYear)
    .maybeSingle();

  if (error) return res.status(500).json({ msg: 'Could not load your saved ITR draft.' });
  return res.json({ draft: data || null });
}));

router.post('/profile', auth, asyncHandler(async (req, res) => {
  const itrProfile = req.body;
  if (!itrProfile || typeof itrProfile !== 'object' || Array.isArray(itrProfile)) {
    return res.status(400).json({ msg: 'ITR profile must be an object.' });
  }

  const { error } = await req.supabase
    .from('profiles')
    .update({ itr_profile: itrProfile })
    .eq('id', req.user.id);
  if (error) return res.status(500).json({ msg: 'Could not save ITR profile.' });

  const assessmentYear = String(itrProfile.assessmentYear || '2026-27').slice(0, 12);
  const { error: draftError } = await req.supabase
    .from('itr_drafts')
    .upsert(
      {
        user_id: req.user.id,
        assessment_year: assessmentYear,
        data: itrProfile,
        prefill: null,
        status: 'draft',
      },
      { onConflict: 'user_id,assessment_year' }
    );
  if (draftError) return res.status(500).json({ msg: 'ITR profile saved, but draft autosave failed.' });

  return res.json({ msg: 'ITR profile saved.', itrProfile });
}));

router.post('/generate', auth, asyncHandler(async (req, res) => {
  const { data: profile, error: profileError } = await req.supabase
    .from('profiles')
    .select('name,annual_income,investments_80c,itr_profile')
    .eq('id', req.user.id)
    .single();
  if (profileError) return res.status(500).json({ msg: 'Could not load your saved ITR profile.' });

  const itrProfile = profile.itr_profile || {};
  if (!itrProfile.pan || !itrProfile.dob || !itrProfile.bankAccount?.accountNo || !itrProfile.bankAccount?.ifsc) {
    return res.status(400).json({
      msg: 'Missing required ITR profile fields (PAN, DOB, bank account, IFSC). Save the required fields first.',
    });
  }

  const annualIncome = Number(profile.annual_income) || 0;
  const investments80C = Number(profile.investments_80c) || 0;
  const oldRegimeTax = calcOldRegime(annualIncome, investments80C, 0, 0);
  const newRegimeTax = calcNewRegime(annualIncome);
  const taxResult = {
    oldRegimeTax,
    newRegimeTax,
    recommended: oldRegimeTax <= newRegimeTax ? 'old' : 'new',
    savings: Math.abs(oldRegimeTax - newRegimeTax),
  };
  const itrJson = buildITR1(
    {
      name: profile.name || req.user.user_metadata?.name || '',
      annualIncome,
      investments80C,
      itrProfile,
    },
    taxResult
  );
  const assessmentYear = String(itrProfile.assessmentYear || '2026-27').slice(0, 12);
  const { data: draft, error } = await req.supabase
    .from('itr_drafts')
    .upsert(
      {
        user_id: req.user.id,
        assessment_year: assessmentYear,
        data: itrProfile,
        prefill: itrJson,
        status: 'generated',
      },
      { onConflict: 'user_id,assessment_year' }
    )
    .select('id')
    .single();
  if (error) return res.status(500).json({ msg: 'Could not save the generated ITR draft.' });

  return res.json({
    msg: 'ITR pre-fill JSON generated. This is not a filed return -- review it on the official portal before submitting.',
    downloadPath: `/itr/download/${draft.id}`,
    portalUrl: 'https://www.incometax.gov.in/iec/foservices/#/login',
    taxSummary: taxResult,
    itrJson,
  });
}));

router.get('/download/:draftId', auth, asyncHandler(async (req, res) => {
  const { data, error } = await req.supabase
    .from('itr_drafts')
    .select('assessment_year,prefill')
    .eq('id', req.params.draftId)
    .eq('user_id', req.user.id)
    .single();
  if (error || !data?.prefill) return res.status(404).json({ msg: 'Generated ITR draft not found.' });

  const fileName = `ITR-prefill-${String(data.assessment_year).replace(/[^0-9A-Za-z-]/g, '')}.json`;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  return res.send(JSON.stringify(data.prefill, null, 2));
}));

module.exports = router;
