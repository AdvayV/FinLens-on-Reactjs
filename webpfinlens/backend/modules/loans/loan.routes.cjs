const express = require('express');
const auth = require('../../middleware/auth.cjs');
const { validate } = require('../../middleware/validate.cjs');
const controller = require('./loan.controller.cjs');
const { loanSchema } = require('./loan.schema.cjs');

const router = express.Router();
router.use(auth);
router.get('/', controller.list);
router.post('/', validate(loanSchema), controller.create);
module.exports = router;
