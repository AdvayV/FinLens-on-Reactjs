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

test('loan simulation computes saved fields from validated inputs', async (t) => {
  const Loan = require('../models/Loan.cjs');
  const { create } = require('../modules/loans/loan.service.cjs');
  const input = { amount: 400_000, tenure: 24, income: 80_000, credit: 'avg', dependents: 2, disciplineScore: 70 };
  const { calculateLoanMetrics } = await import('../../shared/loan-metrics.js');
  const expected = calculateLoanMetrics({ ...input, income: 75_000 });
  assert.equal(loanSchema.safeParse({ ...input, verdict: 'Eligible' }).success, false);
  t.mock.method(Loan, 'create', (record) => record);

  const saved = await create('owner', loanSchema.parse(input));
  assert.deepEqual(saved, {
    userId: 'owner',
    amount: 400_000,
    tenure: 24,
    rate: expected.baseRate,
    emi: Math.round(expected.emi),
    foir: Number(expected.foir.toFixed(1)),
    maxEligible: Math.round(expected.maxEligible),
    verdict: expected.verdict,
    calculationSource: 'server',
  });
});

test('legacy loan submissions and historical rows retain client-reported provenance', async (t) => {
  const Loan = require('../models/Loan.cjs');
  const { create, list } = require('../modules/loans/loan.service.cjs');
  const legacy = loanSchema.parse({ amount: 400_000, tenure: 24, rate: 9, emi: 1000, foir: 2, maxEligible: 3000, verdict: 'Conditional' });
  t.mock.method(Loan, 'create', (record) => record);
  t.mock.method(Loan, 'find', (query) => {
    assert.deepEqual(query, { userId: 'owner' });
    return { sort: () => ({ lean: async () => [legacy, { ...legacy, calculationSource: 'server' }] }) };
  });

  assert.equal((await create('owner', legacy)).calculationSource, 'client-reported');
  assert.deepEqual((await list('owner')).map((record) => record.calculationSource), ['client-reported', 'server']);
});

test('checked-in synthetic CSV imports as three months of transactions', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const csv = fs.readFileSync(path.join(__dirname, '../../examples/synthetic-transactions.csv'), 'utf8');
  const rows = parseCsv(csv);
  assert.equal(rows.length, 12);
  assert.deepEqual([...new Set(rows.map((row) => row.date.slice(0, 7)))], ['2026-08', '2026-09', '2026-10']);
});
