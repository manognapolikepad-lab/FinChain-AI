const express = require('express');
const auth = require('../middleware/auth');
const User = require('../models/user');
const { calcOldRegime, calcNewRegime } = require('../utils/taxCalc');
const router = express.Router();

// Simplified Indian tax slabs for DEMO purposes only -- not accurate for real filing.
// Single source of truth lives in utils/taxCalc.js so /api/tax and /api/itr agree.
router.post('/calculate', auth, async (req, res) => {
  try {
    // Accept both the API-style names and the names used by the current UI.
    const income = Number(req.body.grossIncome ?? req.body.annualIncome) || 0;
    const deduction80C = Number(req.body.deduction80C ?? req.body.deductions80C) || 0;
    const deduction80D = Number(req.body.deduction80D ?? req.body.deductions80D) || 0;
    const hra = Number(req.body.hra) || 0;

    if (income <= 0) {
      return res.status(400).json({ msg: 'Gross income must be greater than 0.' });
    }

    const oldRegimeTax = calcOldRegime(income, deduction80C, deduction80D, hra);
    const newRegimeTax = calcNewRegime(income);
    const taxSaved = Math.max(0, oldRegimeTax - newRegimeTax);
    const recommended = oldRegimeTax <= newRegimeTax ? 'old' : 'new';

    await User.findByIdAndUpdate(req.user.id, {
      $set: {
        annualIncome: income,
        investments80C: deduction80C,
      },
    });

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
    console.error('Tax calculation error:', err);
    res.status(500).json({ msg: 'Error calculating tax', error: err.message });
  }
});

module.exports = router;
