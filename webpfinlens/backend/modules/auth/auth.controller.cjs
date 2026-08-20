const authService = require('./auth.service.cjs');
const { env } = require('../../config/env.cjs');

const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: env.IS_PRODUCTION,
  path: '/api',
  maxAge: 24 * 60 * 60 * 1000,
};

async function register(req, res) {
  const result = await authService.register(req.body);
  res.cookie('finlens_session', result.token, cookieOptions);
  res.status(201).json({ user: result.user });
}

async function login(req, res) {
  const result = await authService.login(req.body);
  res.cookie('finlens_session', result.token, cookieOptions);
  res.json({ user: result.user });
}

async function me(req, res) {
  res.json({ user: await authService.getCurrentUser(req.user.userId) });
}

function logout(_req, res) {
  res.clearCookie('finlens_session', cookieOptions);
  res.status(204).end();
}

module.exports = { register, login, me, logout };
