const crypto = require('crypto');
const express = require('express');
const auth = require('../middleware/auth');
const BankConsent = require('../models/BankConsent');
const User = require('../models/user');

const router = express.Router();
const banks = [
  { code: 'HDFC', name: 'HDFC Bank' },
  { code: 'ICICI', name: 'ICICI Bank' },
  { code: 'SBI', name: 'State Bank of India' },
  { code: 'AXIS', name: 'Axis Bank' },
];

const maskAccount = (number) => `XXXX XXXX ${number.slice(-4)}`;
const fakeAccountNumber = () => Math.floor(1000000000 + Math.random() * 8999999999).toString();

router.get('/options', auth, (_req, res) => res.json({ banks }));

router.post('/initiate', auth, async (req, res) => {
  try {
    const bank = banks.find((item) => item.code === req.body.bankCode);
    if (!bank) return res.status(400).json({ error: 'Unknown bank code.' });

    const consent = await BankConsent.create({
      userId: req.user.id,
      consentId: crypto.randomUUID(),
      bankCode: bank.code,
      bankName: bank.name,
    });

    setTimeout(async () => {
      await BankConsent.findOneAndUpdate({ consentId: consent.consentId }, { status: 'CONSENT_APPROVED' });
    }, 2000);

    setTimeout(async () => {
      const accountNumber = fakeAccountNumber();
      const balance = Number((Math.random() * 500000 + 5000).toFixed(2));
      await BankConsent.findOneAndUpdate(
        { consentId: consent.consentId },
        {
          status: 'LINKED',
          accountNumber,
          maskedAccount: maskAccount(accountNumber),
          balance,
          linkedAt: new Date(),
        }
      );
      await User.findByIdAndUpdate(consent.userId, {
        $set: {
          'profile.bank.bankName': bank.name,
          'profile.bank.accountNo': accountNumber,
          'profile.bank.isLinked': true,
        },
      });
    }, 4000);

    return res.status(201).json({ consentId: consent.consentId, bankName: bank.name, status: consent.status });
  } catch (err) {
    return res.status(500).json({ error: 'Could not initiate bank consent.' });
  }
});

router.get('/status/:consentId', auth, async (req, res) => {
  try {
    const consent = await BankConsent.findOne({ consentId: req.params.consentId, userId: req.user.id });
    if (!consent) return res.status(404).json({ error: 'Consent not found.' });
    return res.json({
      status: consent.status,
      bankName: consent.bankName,
      maskedAccount: consent.maskedAccount || null,
      balance: consent.balance ?? null,
      accountNumber: consent.status === 'LINKED' ? consent.accountNumber : null,
    });
  } catch {
    return res.status(500).json({ error: 'Could not read bank consent status.' });
  }
});

module.exports = router;
