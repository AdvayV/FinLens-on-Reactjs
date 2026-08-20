const { z } = require('zod');

const email = z.string().trim().toLowerCase().email().max(254);
const password = z.string().min(8).max(128);
const loginSchema = z.strictObject({ email, password });
const registerSchema = z.strictObject({
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  email,
  password,
});

module.exports = { loginSchema, registerSchema };
