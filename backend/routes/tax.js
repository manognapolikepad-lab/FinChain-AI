const express = require('express');
const auth = require('../middleware/auth');
const { calcOldRegime, calcNewRegime } = require('../utils/taxCalc');
const { normalizeTaxInputs } = require('../utils/taxInputs');
const router = express.Router();

// Simplified Indian tax slabs for DEMO purposes only -- not accurate for real filing.
// Single source of truth lives in utils/taxCalc.js so /api/tax and /api/itr agree.
router.post('/calculate', auth, async (req, res) => {
  try {
    // Accept both the API-style names and the names used by the current UI.
    const { income, deduction80C, deduction80D, hra } = normalizeTaxInputs(req.body);

    const oldRegimeTax = calcOldRegime(income, deduction80C, deduction80D, hra);
    const newRegimeTax = calcNewRegime(income);
    const taxSaved = Math.max(0, oldRegimeTax - newRegimeTax);
    const recommended = oldRegimeTax <= newRegimeTax ? 'old' : 'new';

    const { data: savedProfile, error } = await req.supabase
      .from('profiles')
      .update({ annual_income: income, investments_80c: deduction80C })
      .eq('id', req.user.id)
      .select('id')
      .maybeSingle();
    if (error) throw error;
    if (!savedProfile) return res.status(404).json({ msg: 'Profile not found.' });

    res.json({
      grossIncome: income,
      annualIncome: income,
      deduction80C,
      deductions80C: deduction80C,
      deduction80D,
      hra,
      oldRegimeTax,
      newRegimeTax,
      taxSaved,
      savings: Math.abs(oldRegimeTax - newRegimeTax),
      recommended,
      analysis: {
        oldRegimeMessage: `Under Old Regime: ₹${oldRegimeTax.toLocaleString('en-IN')}`,
        newRegimeMessage: `Under New Regime: ₹${newRegimeTax.toLocaleString('en-IN')}`,
      },
    });
  } catch (err) {
    if (err.status === 400) return res.status(400).json({ msg: err.message });
    console.error('Tax calculation error:', err);
    return res.status(500).json({ msg: 'Could not calculate and save tax estimates.' });
  }
});

module.exports = router;
