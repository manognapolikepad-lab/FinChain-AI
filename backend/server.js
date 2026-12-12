const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { MONGO_URI, PORT, CORS_ORIGINS } = require('./config/env');
const connectDB = require('./config/db');

const app = express();

app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin/tooling requests (no Origin header) and configured origins.
      if (!origin || CORS_ORIGINS.includes(origin)) return callback(null, true);
      const error = new Error(`Origin ${origin} is not allowed by CORS.`);
      error.status = 403;
      return callback(error);
    },
  })
);
app.use(express.json({ limit: '1mb' }));

connectDB(MONGO_URI);

// Feature routers. Keep every implemented router mounted so the frontend
// endpoints in src/api.js resolve instead of 404ing.
app.use('/api/auth', require('./routes/auth'));
app.use('/api/profile', require('./routes/profile'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/itr', require('./routes/itr'));
app.use('/api/bank', require('./routes/bank'));
app.use('/api/pan', require('./routes/pan'));
app.use('/api/tax', require('./routes/tax'));
app.use('/api/upload', require('./routes/upload'));
app.use('/api/ai', require('./routes/ai'));
app.use('/api/report', require('./routes/report'));

app.get('/api/health', (_req, res) => {
  const databaseReady = mongoose.connection.readyState === 1;
  res.status(databaseReady ? 200 : 503).json({
    status: databaseReady ? 'ok' : 'degraded',
    database: databaseReady ? 'connected' : 'disconnected',
    uptime: process.uptime(),
  });
});

app.get('/', (_req, res) => {
  res.send('FinChain AI backend running');
});

// JSON 404 for unknown API routes instead of Express' HTML default.
app.use((req, res) => {
  res.status(404).json({ msg: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Central error handler. Multer/CORS errors land here too.
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error(err.message);
  const status = err.status || (err.name === 'MulterError' ? 400 : 500);
  res.status(status).json({ msg: err.message || 'Internal server error.' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
