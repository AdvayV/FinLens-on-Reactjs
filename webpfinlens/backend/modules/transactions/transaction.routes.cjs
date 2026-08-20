const express = require('express');
const auth = require('../../middleware/auth.cjs');
const { validate } = require('../../middleware/validate.cjs');
const controller = require('./transaction.controller.cjs');
const { transactionSchema, uploadSchema, idParamsSchema } = require('./transaction.schema.cjs');

const router = express.Router();
router.use(auth);
router.get('/', controller.list);
router.post('/', validate(transactionSchema), controller.create);
router.post('/upload', validate(uploadSchema), controller.upload);
router.delete('/:id', validate(idParamsSchema, 'params'), controller.remove);
module.exports = router;
