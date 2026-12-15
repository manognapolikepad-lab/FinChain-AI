const express = require('express');
const auth = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');

const router = express.Router();
const DEFAULT_WORKSPACE = 'personal';

router.get('/', auth, asyncHandler(async (req, res) => {
  const { data, error } = await req.supabase
    .from('workspaces')
    .select('id,name,state,updated_at')
    .eq('user_id', req.user.id)
    .eq('name', DEFAULT_WORKSPACE)
    .maybeSingle();

  if (error) return res.status(500).json({ msg: 'Could not load workspace preferences.' });
  return res.json(data || { name: DEFAULT_WORKSPACE, state: {} });
}));

router.put('/', auth, asyncHandler(async (req, res) => {
  const { state } = req.body || {};
  if (!state || typeof state !== 'object' || Array.isArray(state)) {
    return res.status(400).json({ msg: 'Workspace state must be an object.' });
  }

  const { data, error } = await req.supabase
    .from('workspaces')
    .upsert(
      { user_id: req.user.id, name: DEFAULT_WORKSPACE, state },
      { onConflict: 'user_id,name' }
    )
    .select('id,name,state,updated_at')
    .single();

  if (error) return res.status(500).json({ msg: 'Could not save workspace preferences.' });
  return res.json(data);
}));

module.exports = router;
