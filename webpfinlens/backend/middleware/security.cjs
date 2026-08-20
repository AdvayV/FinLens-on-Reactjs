function securityHeaders(_req, res, next) {
  res.set({
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
  });
  next();
}

function createRateLimiter({ windowMs, limit }) {
  const clients = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const record = clients.get(req.ip);
    const current = !record || record.resetAt <= now ? { count: 0, resetAt: now + windowMs } : record;
    current.count += 1;
    clients.set(req.ip, current);
    res.set('RateLimit-Remaining', String(Math.max(0, limit - current.count)));
    if (current.count > limit) return res.status(429).json({ message: 'Too many requests; try again later', code: 'RATE_LIMITED' });
    return next();
  };
}

module.exports = { securityHeaders, createRateLimiter };
