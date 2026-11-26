export function calculateLoanMetrics({ income, amount, tenure, credit, disciplineScore }) {
  let baseRate = credit === 'good' ? 9.5 : credit === 'avg' ? 11.5 : 14.5;
  if (disciplineScore > 80) baseRate -= 0.5;
  if (disciplineScore < 50) baseRate += 1;
  const monthlyRate = baseRate / 100 / 12;
  const emi =
    amount * monthlyRate * Math.pow(1 + monthlyRate, tenure) /
    (Math.pow(1 + monthlyRate, tenure) - 1);
  const foir = income > 0 ? (emi / income) * 100 : 0;
  const maxEligible = income * 12 * (disciplineScore / 100);
  const eligible = foir <= 60;

  return {
    baseRate,
    emi,
    foir,
    maxEligible,
    verdict: eligible ? 'Eligible' : 'Rejected',
  };
}
