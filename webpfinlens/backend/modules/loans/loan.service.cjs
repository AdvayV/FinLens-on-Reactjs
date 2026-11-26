const Loan = require('../../models/Loan.cjs');

async function list(userId) {
  const loans = await Loan.find({ userId }).sort({ date: -1 }).lean();
  return loans.map((loan) => ({ ...loan, calculationSource: loan.calculationSource ?? 'client-reported' }));
}

async function create(userId, input) {
  if (!Object.hasOwn(input, 'income')) {
    return Loan.create({ ...input, userId, calculationSource: 'client-reported' });
  }

  const { calculateLoanMetrics } = await import('../../../shared/loan-metrics.js');
  const { amount, tenure, income, dependents, credit, disciplineScore } = input;
  const metrics = calculateLoanMetrics({
    amount,
    tenure,
    income: Math.max(1, income - dependents * 2500),
    credit,
    disciplineScore,
  });

  return Loan.create({
    userId,
    amount,
    tenure,
    rate: metrics.baseRate,
    emi: Math.round(metrics.emi),
    foir: Number(metrics.foir.toFixed(1)),
    maxEligible: Math.round(metrics.maxEligible),
    verdict: metrics.verdict,
    calculationSource: 'server',
  });
}

module.exports = { list, create };
