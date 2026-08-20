const { z } = require('zod');

const messageSchema = z.strictObject({
  role: z.enum(['user', 'model']),
  parts: z.array(z.strictObject({ text: z.string().max(4_000) })).min(1).max(4),
});
const advisorSchema = z.strictObject({
  prompt: z.string().trim().min(1).max(2_000),
  history: z.array(messageSchema).max(20).default([]),
  data: z.strictObject({
    income: z.coerce.number().finite(),
    expense: z.coerce.number().finite(),
    saveRatio: z.coerce.number().finite(),
    score: z.coerce.number().min(0).max(100),
  }),
});

module.exports = { advisorSchema };
