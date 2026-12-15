const express = require('express');
const auth = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');
const router = express.Router();

router.get('/', auth, asyncHandler(async (req, res) => {
  const { data, error } = await req.supabase
    .from('profiles')
    .select('*')
    .eq('id', req.user.id)
    .maybeSingle();

  if (error) return res.status(500).json({ msg: 'Could not load profile.' });
  if (!data) return res.status(404).json({ msg: 'Profile not found.' });

  return res.json({
    id: data.id,
    name: data.name || req.user.user_metadata?.name || '',
    email: req.user.email || data.email || '',
    profile: data.profile || {},
    settings: data.settings || {},
    itrProfile: data.itr_profile || {},
    annualIncome: Number(data.annual_income) || 0,
    investments80C: Number(data.investments_80c) || 0,
  });
}));

router.put('/', auth, asyncHandler(async (req, res) => {
  const { name, profile, settings } = req.body || {};
  if ((profile !== undefined && (!profile || typeof profile !== 'object' || Array.isArray(profile)))
    || (settings !== undefined && (!settings || typeof settings !== 'object' || Array.isArray(settings)))) {
    return res.status(400).json({ msg: 'Profile and settings must be objects.' });
  }

  const updates = {
    id: req.user.id,
    email: req.user.email || '',
  };
  if (typeof name === 'string') updates.name = name.trim().slice(0, 120);
  if (profile !== undefined) updates.profile = profile;
  if (settings !== undefined) updates.settings = settings;

  const { data, error } = await req.supabase
    .from('profiles')
    .update(updates)
    .eq('id', req.user.id)
    .select('*')
    .maybeSingle();

  if (error) return res.status(500).json({ msg: 'Could not save profile.' });
  if (!data) return res.status(404).json({ msg: 'Profile not found.' });
  return res.json({
    msg: 'Profile updated.',
    user: {
      id: data.id,
      name: data.name,
      email: req.user.email || data.email,
      profile: data.profile || {},
      settings: data.settings || {},
    },
  });
}));

module.exports = router;
