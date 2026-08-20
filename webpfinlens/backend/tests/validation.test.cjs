const test = require('node:test');
const assert = require('node:assert/strict');
const { registerSchema } = require('../modules/auth/auth.schema.cjs');
const { loanSchema } = require('../modules/loans/loan.schema.cjs');
const { parseCsv } = require('../modules/transactions/transaction.service.cjs');

test('registration normalizes email and rejects weak passwords', () => {
  const valid = registerSchema.parse({ firstName: 'Advay', lastName: 'V', email: ' USER@Example.COM ', password: 'strong-pass' });
  assert.equal(valid.email, 'user@example.com');
  assert.equal(registerSchema.safeParse({ firstName: 'A', lastName: 'V', email: 'a@b.com', password: 'short' }).success, false);
});

test('loan validation rejects impossible values', () => {
  assert.equal(loanSchema.safeParse({ amount: -1, rate: 9, tenure: 12, emi: 1, foir: 2, maxEligible: 3, verdict: 'Eligible' }).success, false);
});

test('CSV parser supports quoted commas and normalizes transaction type', () => {
  const [row] = parseCsv('Date,Description,Category,Type,Amount\n01-03-2024,"Coffee, snacks",Food & Dining,Expense,250');
  assert.equal(row.desc, 'Coffee, snacks');
  assert.equal(row.type, 'expense');
  assert.equal(row.amount, 250);
});
