const express = require('express');
const fs = require('fs');
const path = require('path');
const auth = require('../middleware/auth');
const User = require('../models/user');
const { calcOldRegime, calcNewRegime } = require('../utils/taxCalc');
const { buildITR1 } = require('../utils/itrSchema');
const router = express.Router();

const itrDir = path.join(__dirname, '../itr-files');

// Dashboard summary -- derived from real user data, no placeholder values.
router.get('/summary', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).lean();
    if (!user) return res.status(404).json({ msg: 'User not found.' });

    const income = Number(user.annualIncome) || 0;
    const deductions = Number(user.investments80C) || 0;
    const oldRegimeTax = calcOldRegime(income, deductions, 0, 0);
    const newRegimeTax = calcNewRegime(income);
    const p = user.itrProfile || {};
    const ready = Boolean(p.pan && p.dob && p.bankAccount?.accountNo && p.bankAccount?.ifsc);

    return res.json({
      ready,
      transactionsAnalyzed: (user.transactions || []).length,
      recommendedITRForm: income > 5000000 ? 'ITR-2 (review required)' : 'ITR-1 (Sahaj)',
      estimatedTax: Math.min(oldRegimeTax, newRegimeTax),
      recommendedRegime: oldRegimeTax <= newRegimeTax ? 'old' : 'new',
      oldRegimeTax,
      newRegimeTax,
    });
  } catch (err) {
    return res.status(500).json({ msg: err.message });
  }
});

router.post('/profile', auth, async (req, res) => {
  try {
    const { pan, dob, fatherName, address, bankAccount, assessmentYear } = req.body;

    const user = await User.findByIdAndUpdate(
      req.user.id,
      {
        $set: {
          itrProfile: {
            pan,
            dob,
            fatherName,
            address,
            bankAccount,
            assessmentYear,
          },
        },
      },
      { new: true }
    );
    if (!user) return res.status(404).json({ msg: 'User not found.' });

    res.json({ msg: 'ITR profile saved', itrProfile: user.itrProfile });
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

router.post('/generate', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ msg: 'User not found' });

    const p = user.itrProfile || {};
    if (!p.pan || !p.dob || !p.bankAccount?.accountNo || !p.bankAccount?.ifsc) {
      return res.status(400).json({
        msg: 'Missing required ITR profile fields (PAN, DOB, bank account, IFSC). POST /api/itr/profile first.',
      });
    }

    const income = Number(user.annualIncome) || 0;
    const deductions = Number(user.investments80C) || 0;
    const oldRegimeTax = calcOldRegime(income, deductions, 0, 0);
    const newRegimeTax = calcNewRegime(income);
    const taxResult = {
      oldRegimeTax,
      newRegimeTax,
      recommended: oldRegimeTax <= newRegimeTax ? 'old' : 'new',
      savings: Math.abs(oldRegimeTax - newRegimeTax),
    };

    const itrJson = buildITR1(user, taxResult);
    if (!fs.existsSync(itrDir)) fs.mkdirSync(itrDir, { recursive: true });

    // Keep the filename predictable but strip anything that could traverse paths.
    const safeAssessmentYear = String(p.assessmentYear || 'AY').replace(/[^0-9A-Za-z-]/g, '') || 'AY';
    const fileName = `ITR1_${user._id}_${safeAssessmentYear}.json`;
    const fullPath = path.join(itrDir, fileName);
    fs.writeFileSync(fullPath, JSON.stringify(itrJson, null, 2));

    res.json({
      msg: 'ITR pre-fill JSON generated. This is not a filed return -- download it and review it on the official portal before submitting.',
      downloadPath: `/itr/download/${encodeURIComponent(fileName)}`,
      portalUrl: 'https://www.incometax.gov.in/iec/foservices/#/login',
      taxSummary: taxResult,
      itrJson,
    });
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

// Authenticated download. A user may only fetch files whose name embeds their
// own _id -- the previous global express.static('/itr-files') exposed every
// user's PAN/DOB/bank details to anyone who guessed a filename.
router.get('/download/:fileName', auth, async (req, res) => {
  try {
    const fileName = path.basename(req.params.fileName);
    const user = await User.findById(req.user.id).select('_id');
    if (!user) return res.status(404).json({ msg: 'User not found.' });

    const expectedPrefix = `ITR1_${user._id}_`;
    if (!fileName.startsWith(expectedPrefix) || !fileName.endsWith('.json')) {
      return res.status(404).json({ msg: 'ITR file not found.' });
    }

    const fullPath = path.join(itrDir, fileName);
    if (!fs.existsSync(fullPath)) return res.status(404).json({ msg: 'ITR file not found.' });

    return res.download(fullPath, fileName);
  } catch (err) {
    return res.status(500).json({ msg: err.message });
  }
});

module.exports = router;
