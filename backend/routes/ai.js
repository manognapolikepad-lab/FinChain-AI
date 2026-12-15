const express = require('express');
const auth = require('../middleware/auth');
const { OPENAI_API_KEY } = require('../config/env');
const router = express.Router();

async function callAI(prompt) {
  if (!OPENAI_API_KEY) {
    return '(Demo mode - no AI key set) Based on your spending, consider reducing discretionary expenses and increasing your 80C investments.';
  }
  let response;
  try {
    response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
      }),
    });
  } catch {
    throw Object.assign(new Error('AI provider is unavailable. Check backend network access and try again.'), {
      status: 502,
    });
  }

  if (!response.ok) {
    throw Object.assign(new Error('AI provider request failed. Verify the backend OPENAI_API_KEY and try again.'), {
      status: 502,
    });
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw Object.assign(new Error('AI provider returned an invalid response.'), { status: 502 });
  }

  const content = data.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    throw Object.assign(new Error('AI provider returned an empty response.'), { status: 502 });
  }
  return content;
}

router.get('/insights', auth, async (req, res) => {
  try {
    const { data: recent, error } = await req.supabase
      .from('transactions')
      .select('date,description,amount,type,category')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false })
      .limit(20);
    if (error) throw error;
    const prompt = `Give 3 short spending insights for this transaction data: ${JSON.stringify(recent)}`;
    const insights = await callAI(prompt);
    res.json({ insights });
  } catch (err) {
    console.error('AI insights request failed:', err.status || 500);
    res.status(err.status || 500).json({ msg: err.status ? err.message : 'Could not generate AI insights.' });
  }
});

router.post('/chat', auth, async (req, res) => {
  try {
    const message = String(req.body.message || '').trim();
    if (!message) return res.status(400).json({ msg: 'Enter a finance question.' });
    const reply = await callAI(`You are a helpful personal finance assistant. User asked: ${message}`);
    res.json({ reply });
  } catch (err) {
    console.error('AI chat request failed:', err.status || 500);
    res.status(err.status || 500).json({ msg: err.status ? err.message : 'Could not generate an AI response.' });
  }
});

module.exports = router;