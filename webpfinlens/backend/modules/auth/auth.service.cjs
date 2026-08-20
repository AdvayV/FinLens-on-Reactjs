const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../../models/User.cjs');
const { env } = require('../../config/env.cjs');
const { AppError } = require('../../lib/app-error.cjs');

function publicUser(user) {
  return { id: user._id, firstName: user.firstName, lastName: user.lastName, email: user.email };
}

function createToken(userId) {
  return jwt.sign({}, env.JWT_SECRET, { subject: String(userId), algorithm: 'HS256', expiresIn: '1d' });
}

async function register(input) {
  if (await User.exists({ email: input.email })) throw new AppError(409, 'User already exists', 'EMAIL_IN_USE');
  const user = await User.create({ ...input, password: await bcrypt.hash(input.password, 12) });
  return { token: createToken(user._id), user: publicUser(user) };
}

async function login(input) {
  const user = await User.findOne({ email: input.email }).select('+password');
  if (!user || !(await bcrypt.compare(input.password, user.password))) {
    throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
  }
  return { token: createToken(user._id), user: publicUser(user) };
}

async function getCurrentUser(userId) {
  const user = await User.findById(userId);
  if (!user) throw new AppError(401, 'Account no longer exists', 'INVALID_SESSION');
  return publicUser(user);
}

module.exports = { register, login, getCurrentUser };
