const express = require('express');
const auth = require('../middleware/auth');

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
    const { data: current, error: readError } = await req.supabase
      .from('profiles')
      .select('profile,itr_profile')
      .eq('id', req.user.id)
      .single();
    if (readError) throw readError;

    const profile = current.profile || {};
    const itrProfile = current.itr_profile || {};
    const { error } = await req.supabase
      .from('profiles')
      .update({
        profile: {
          ...profile,
          pan,
          panVerification: { status: 'VERIFIED', nameMatch, verifiedAt, source: 'Simulated PAN Verification (demo mode)' },
        },
        itr_profile: { ...itrProfile, pan },
      })
      .eq('id', req.user.id);
    if (error) throw error;
    return res.json({ status: 'VERIFIED', pan, nameMatch, verifiedAt, source: 'Simulated PAN Verification (demo mode)' });
  } catch (error) {
    console.error('PAN verification persistence failed:', error);
    return res.status(500).json({ status: 'ERROR', message: 'PAN verification could not be saved.' });
  }
});

module.exports = router;
