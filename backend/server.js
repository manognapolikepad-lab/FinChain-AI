const express = require('express');
const cors = require('cors');
const { PORT, CORS_ORIGINS } = require('./config/env');
const { createPublicClient } = require('./config/supabase');

const app = express();

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || CORS_ORIGINS.includes(origin)) return callback(null, true);
      const error = new Error(`Origin ${origin} is not allowed by CORS.`);
      error.status = 403;
      return callback(error);
    },
  })
);
app.use(express.json({ limit: '1mb' }));

app.use('/api/profile', require('./routes/profile'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/itr', require('./routes/itr'));
app.use('/api/bank', require('./routes/bank'));
app.use('/api/pan', require('./routes/pan'));
app.use('/api/tax', require('./routes/tax'));
app.use('/api/upload', require('./routes/upload'));
app.use('/api/ai', require('./routes/ai'));
app.use('/api/report', require('./routes/report'));
app.use('/api/workspace', require('./routes/workspace'));

app.get('/api/health', async (_req, res) => {
  try {
    const { data, error } = await createPublicClient().rpc('finchain_schema_health');
    const ready = !error && data === true;
    res.status(ready ? 200 : 503).json({
      status: ready ? 'ok' : 'degraded',
      database: ready ? 'connected' : 'schema unavailable',
      uptime: process.uptime(),
    });
  } catch {
    res.status(503).json({ status: 'degraded', database: 'unavailable', uptime: process.uptime() });
  }
});

app.get('/', (_req, res) => {
  res.send('FinChain AI backend running');
});

app.use((req, res) => {
  res.status(404).json({ msg: `Route not found: ${req.method} ${req.originalUrl}` });
});

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error(err.message);
  const status = err.status || (err.name === 'MulterError' ? 400 : 500);
  const msg = status >= 500 ? 'Internal server error.' : err.message || 'Request failed.';
  res.status(status).json({ msg });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
