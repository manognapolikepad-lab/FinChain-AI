const express = require('express');
const auth = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');

const router = express.Router();

router.get('/transactions', auth, asyncHandler(async (req, res) => {
  const { data, error } = await req.supabase
    .from('transactions')
    .select('id,date,description,amount,type,category,created_at')
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: false })
    .limit(1000);

  if (error) return res.status(500).json({ msg: 'Could not load transactions.' });
  return res.json({ transactions: data || [] });
}));

router.get('/', auth, asyncHandler(async (req, res) => {
  const { data, error } = await req.supabase.rpc('financial_dashboard_summary');
  if (error) return res.status(500).json({ msg: 'Could not load financial summary.' });
  return res.json(data);
}));

module.exports = router;
