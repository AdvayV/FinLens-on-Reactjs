const { z } = require('zod');

const loanSchema = z.strictObject({
  amount: z.coerce.number().positive().max(1_000_000_000),
  rate: z.coerce.number().min(0).max(100),
  tenure: z.coerce.number().int().min(1).max(600),
  emi: z.coerce.number().nonnegative(),
  foir: z.coerce.number().nonnegative(),
  maxEligible: z.coerce.number().nonnegative(),
  verdict: z.enum(['Eligible', 'Conditional', 'Rejected']),
});

module.exports = { loanSchema };
