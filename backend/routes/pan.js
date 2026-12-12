const express = require('express');
const auth = require('../middleware/auth');
const User = require('../models/user');

const router = express.Router();
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

router.post('/verify', auth, async (req, res) => {
  const pan = String(req.body.pan || '').toUpperCase().trim();
  const name = String(req.body.name || '').trim();
  if (!PAN_REGEX.test(pan)) {
    return res.status(400).json({ status: 'INVALID_FORMAT', message: 'PAN must be in the format ABCDE1234F.' });
  }

  try {
    const verifiedAt = new Date();
    const nameMatch = name.length > 1;
    await User.findByIdAndUpdate(req.user.id, {
      $set: {
        'profile.pan': pan,
        'profile.panVerification': { status: 'VERIFIED', nameMatch, verifiedAt, source: 'Simulated PAN Verification (demo mode)' },
        'itrProfile.pan': pan,
      },
    });
    return res.json({ status: 'VERIFIED', pan, nameMatch, verifiedAt, source: 'Simulated PAN Verification (demo mode)' });
  } catch {
    return res.status(500).json({ status: 'ERROR', message: 'PAN verification could not be saved.' });
  }
});

module.exports = router;
