const jwt = require('jsonwebtoken');
const { env } = require('../config/env.cjs');
const { AppError } = require('../lib/app-error.cjs');

function readCookie(header, name) {
  return (header || '')
    .split(';')
    .map((part) => part.trim().split('='))
    .find(([key]) => key === name)?.[1];
}

function authMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, bearerToken] = header.split(' ');
  const cookieToken = readCookie(req.headers.cookie, 'finlens_session');
  const token = scheme === 'Bearer' ? bearerToken : cookieToken;
  if (!token) return next(new AppError(401, 'Authentication required', 'UNAUTHENTICATED'));

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
    req.user = { userId: decoded.sub };
    return next();
  } catch {
    return next(new AppError(401, 'Session is invalid or expired', 'INVALID_SESSION'));
  }
}

module.exports = authMiddleware;
