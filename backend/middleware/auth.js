const { createUserClient } = require('../config/supabase');

module.exports = async (req, res, next) => {
  const header = req.header('Authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return res.status(401).json({ msg: 'A Supabase access token is required.' });

  try {
    const supabase = createUserClient(token);
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) {
      return res.status(401).json({ msg: 'Invalid or expired Supabase session.' });
    }

    req.user = data.user;
    req.supabase = supabase;
    return next();
  } catch (error) {
    console.error('Supabase authentication failed:', error.message);
    return res.status(503).json({ msg: 'Authentication service is unavailable.' });
  }
};
