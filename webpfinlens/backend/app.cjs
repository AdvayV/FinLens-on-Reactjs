const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { env } = require('./config/env.cjs');
const { securityHeaders, createRateLimiter } = require('./middleware/security.cjs');
const { notFound, errorHandler } = require('./middleware/errors.cjs');
const authRoutes = require('./modules/auth/auth.routes.cjs');
const transactionRoutes = require('./modules/transactions/transaction.routes.cjs');
const loanRoutes = require('./modules/loans/loan.routes.cjs');
const advisorRoutes = require('./modules/advisor/advisor.routes.cjs');

function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(securityHeaders);
  app.use(cors({ origin: env.CLIENT_ORIGINS, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.get('/api/health/live', (_req, res) => res.json({ status: 'ok' }));
  app.get('/api/health/ready', (_req, res) => {
    const ready = mongoose.connection.readyState === 1;
    res.status(ready ? 200 : 503).json({ status: ready ? 'ready' : 'not_ready' });
  });
  app.use('/api/auth', createRateLimiter({ windowMs: 15 * 60_000, limit: 30 }), authRoutes);
  app.use('/api/transactions', transactionRoutes);
  app.use('/api/loans', loanRoutes);
  app.use('/api/advisor', createRateLimiter({ windowMs: 60_000, limit: 20 }), advisorRoutes);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
