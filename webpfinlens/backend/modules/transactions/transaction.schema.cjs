const { z } = require('zod');

const transactionSchema = z.strictObject({
  date: z.string().trim().min(1).max(40),
  desc: z.string().trim().min(1).max(200),
  cat: z.string().trim().min(1).max(80),
  type: z.enum(['income', 'expense']),
  amount: z.coerce.number().positive().max(1_000_000_000),
});
const uploadSchema = z.strictObject({ csvContent: z.string().min(1).max(1_000_000) });
const idParamsSchema = z.strictObject({ id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid transaction id') });

module.exports = { transactionSchema, uploadSchema, idParamsSchema };
