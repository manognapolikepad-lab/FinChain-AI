const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const SUPABASE_URL = (
  process.env.SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  ''
).trim();
const SUPABASE_ANON_KEY = (
  process.env.SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  ''
).trim();

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error(
    'Missing Supabase configuration. Set SUPABASE_URL and SUPABASE_ANON_KEY in backend/.env.'
  );
  process.exit(1);
}

const port = Number(process.env.PORT) || 5000;
if (!Number.isInteger(port) || port <= 0 || port > 65535) {
  console.error(`Invalid PORT value: ${process.env.PORT}. Expected an integer between 1 and 65535.`);
  process.exit(1);
}

module.exports = {
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  PORT: port,
  OPENAI_API_KEY: (process.env.OPENAI_API_KEY || '').trim(),
  CORS_ORIGINS: (process.env.CORS_ORIGIN || process.env.FRONTEND_URL || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};
