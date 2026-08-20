const express = require('express');
const auth = require('../../middleware/auth.cjs');
const { validate } = require('../../middleware/validate.cjs');
const controller = require('./auth.controller.cjs');
const { loginSchema, registerSchema } = require('./auth.schema.cjs');

const router = express.Router();
router.post('/register', validate(registerSchema), controller.register);
router.post('/login', validate(loginSchema), controller.login);
router.get('/me', auth, controller.me);
router.post('/logout', auth, controller.logout);
module.exports = router;
