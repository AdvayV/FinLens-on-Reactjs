const express = require('express');
const auth = require('../../middleware/auth.cjs');
const { validate } = require('../../middleware/validate.cjs');
const { advise } = require('./advisor.controller.cjs');
const { advisorSchema } = require('./advisor.schema.cjs');

const router = express.Router();
router.post('/', auth, validate(advisorSchema), advise);
module.exports = router;
