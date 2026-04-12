export const DISC_CATEGORIES = new Set(['Shopping', 'Travel', 'Entertainment', 'Food & Dining']);

export const BUDGETS = {
  'Food & Dining': 12000,
  Shopping: 8000,
  Travel: 10000,
  Utilities: 4000,
  Entertainment: 3000,
  Healthcare: 5000,
  Education: 6000,
  Other: 4000,
};

export function summarizeTransactions(items) {
  let income = 0;
  let expense = 0;
  let discretionary = 0;
  const catSpend = {};
  const monthSet = new Set();

  for (const t of items) {
    const d = new Date(t.date);
    if (!Number.isNaN(d.valueOf())) {
      monthSet.add(`${d.getFullYear()}-${d.getMonth()}`);
    }
    if (t.type === 'income') {
      income += Number(t.amount) || 0;
    } else {
      expense += Number(t.amount) || 0;
      if (DISC_CATEGORIES.has(t.cat)) discretionary += Number(t.amount) || 0;
      catSpend[t.cat] = (catSpend[t.cat] || 0) + (Number(t.amount) || 0);
    }
  }

  const months = Math.max(monthSet.size, 1);
  return { income, expense, discretionary, catSpend, months };
}

export function computeDisciplineScore({ income, expense, discretionary, catSpend, months }) {
  let score = 100;
  const breakdown = [];        // { label, detail, delta, runningScore }
  const saveRatio = income > 0 ? ((income - expense) / income) * 100 : 0;
  const discRatio = expense > 0 ? (discretionary / expense) * 100 : 0;

  // ── Per-category budget checks ──
  Object.entries(catSpend).forEach(([cat, total]) => {
    const budget = BUDGETS[cat];
    if (!budget) return;
    const monthly = total / months;
    if (monthly > budget) {
      score -= 8;
      breakdown.push({
        label: `${cat} avg over budget`,
        detail: `Avg ₹${Math.round(monthly).toLocaleString('en-IN')}/mo > limit ₹${budget.toLocaleString('en-IN')}/mo`,
        delta: -8,
        runningScore: score,
      });
    }
  });

  // ── Savings-rate adjustments ──
  if (saveRatio < 0) {
    score -= 25;
    breakdown.push({ label: 'Negative savings rate', detail: `${saveRatio.toFixed(1)}% — spending exceeds income`, delta: -25, runningScore: score });
  } else if (saveRatio < 10) {
    score -= 20;
    breakdown.push({ label: 'Very low savings rate', detail: `${saveRatio.toFixed(1)}% < 10%`, delta: -20, runningScore: score });
  } else if (saveRatio < 20) {
    score -= 10;
    breakdown.push({ label: 'Below-target savings rate', detail: `${saveRatio.toFixed(1)}% < 20%`, delta: -10, runningScore: score });
  } else if (saveRatio > 20 && saveRatio <= 30) {
    score += 5;
    breakdown.push({ label: 'Good savings rate bonus', detail: `${saveRatio.toFixed(1)}% > 20%`, delta: +5, runningScore: score });
  } else if (saveRatio > 30 && saveRatio <= 50) {
    score += 10;
    breakdown.push({ label: 'Great savings rate bonus', detail: `${saveRatio.toFixed(1)}% > 30%`, delta: +10, runningScore: score });
  } else if (saveRatio > 50) {
    score += 15;
    breakdown.push({ label: 'Exceptional savings rate', detail: `${saveRatio.toFixed(1)}% > 50%`, delta: +15, runningScore: score });
  }

  // ── Discretionary-ratio penalty ──
  if (discRatio > 70) {
    score -= 10;
    breakdown.push({ label: 'Very high discretionary spend', detail: `${discRatio.toFixed(1)}% of expenses`, delta: -10, runningScore: score });
  } else if (discRatio > 50) {
    score -= 15;
    breakdown.push({ label: 'High discretionary spend', detail: `${discRatio.toFixed(1)}% of expenses`, delta: -15, runningScore: score });
  }

  if (income === 0 && expense === 0) score = 0;

  return {
    score: Math.max(0, Math.min(100, score)),
    saveRatio,
    discRatio,
    breakdown,
  };
}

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
