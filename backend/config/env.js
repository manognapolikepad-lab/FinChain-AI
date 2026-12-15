// Centralised environment validation.
// Fail fast at startup instead of silently falling back to insecure defaults.
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const REQUIRED = ['MONGO_URI', 'JWT_SECRET'];

const missing = REQUIRED.filter((key) => !process.env[key] || !process.env[key].trim());
if (missing.length > 0) {
  console.error(
    `Missing required environment variable(s): ${missing.join(', ')}.\n` +
      'Copy backend/.env.example to backend/.env and fill in the values.'
  );
  process.exit(1);
}

const port = Number(process.env.PORT) || 5000;
if (!Number.isInteger(port) || port <= 0 || port > 65535) {
  console.error(`Invalid PORT value: ${process.env.PORT}. Expected an integer between 1 and 65535.`);
  process.exit(1);
}

module.exports = {
  MONGO_URI: process.env.MONGO_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  // Optional third-party key; consumed by the backend AI route only.
  OPENAI_API_KEY: (process.env.OPENAI_API_KEY || '').trim(),
  PORT: port,
  // Comma-separated list of allowed browser origins for CORS.
  CORS_ORIGINS: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};
