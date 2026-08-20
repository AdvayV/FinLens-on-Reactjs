const test = require('node:test');
const assert = require('node:assert/strict');

test('financial summary and loan calculation produce bounded results', async () => {
  const { summarizeTransactions, computeDisciplineScore, calculateLoanMetrics } = await import('../../src/utils/finance.js');
  const summary = summarizeTransactions([
    { date: '2026-01-01', type: 'income', amount: 100_000, cat: 'Salary' },
    { date: '2026-01-02', type: 'expense', amount: 30_000, cat: 'Food & Dining' },
  ]);
  const discipline = computeDisciplineScore(summary);
  const loan = calculateLoanMetrics({ income: 100_000, amount: 500_000, tenure: 60, credit: 'good', disciplineScore: discipline.score });
  assert.equal(summary.income, 100_000);
  assert.ok(discipline.score >= 0 && discipline.score <= 100);
  assert.ok(Number.isFinite(loan.emi));
});
