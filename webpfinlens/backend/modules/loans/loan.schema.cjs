const { z } = require('zod');

const loanTerms = {
  amount: z.coerce.number().min(1).max(1_000_000_000),
  tenure: z.coerce.number().int().min(1).max(600),
};

const simulationInput = z.strictObject({
  ...loanTerms,
  income: z.coerce.number().min(0).max(1_000_000_000),
  credit: z.enum(['good', 'avg', 'poor']),
  dependents: z.coerce.number().int().min(0).max(4),
  disciplineScore: z.coerce.number().min(0).max(100),
});

const clientReportedInput = z.strictObject({
  ...loanTerms,
  rate: z.coerce.number().min(0).max(100),
  emi: z.coerce.number().nonnegative(),
  foir: z.coerce.number().nonnegative(),
  maxEligible: z.coerce.number().nonnegative(),
  verdict: z.enum(['Eligible', 'Conditional', 'Rejected']),
});

const loanSchema = z.union([simulationInput, clientReportedInput]);

module.exports = { loanSchema };
