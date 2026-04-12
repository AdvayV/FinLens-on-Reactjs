/**
 * Subscription Analyzer - Hybrid recurring payment detector
 * Path 1: Explicit detection from "Recurring Subscription:" descriptions
 * Path 2: Rule-based interval analysis for unlabeled recurring payments
 */

// Known subscription / service merchant patterns
const MERCHANT_PATTERNS = {
  Netflix:            /netflix/i,
  'Amazon Prime':     /amazon.*prime/i,
  Spotify:            /spotify/i,
  'YouTube Premium':  /youtube.*premium/i,
  'Disney+ Hotstar':  /disney|hotstar/i,
  JioTV:              /jiotv/i,
  Jio:                /\bjio\b/i,
  Airtel:             /airtel/i,
  Vi:                 /\bvi\b.*recharge/i,
  SonyLIV:            /sonyliv/i,
  'Apple Music':      /apple.*music/i,
  iCloud:             /icloud/i,
  'Google One':       /google.*one/i,
  Zee5:               /zee5/i,
  'Amazon Music':     /amazon.*music/i,
  Audible:            /audible/i,
  LinkedIn:           /linkedin.*premium/i,
  Swiggy:             /swiggy.*(one|super)/i,
  Zomato:             /zomato.*(pro|gold)/i,
};

// All expense categories that can contain subscriptions
const SUBSCRIPTION_CATEGORIES = new Set([
  'Entertainment',
  'Utilities',
  'Education',
  'Healthcare',
  'Shopping',
  'Food & Dining',
  'Other',
]);

/**
 * Parse a date string in any common format to a Date object
 */
function parseDate(dateStr) {
  if (!dateStr) return null;
  const s = String(dateStr).trim();

  // ISO / JS parseable string (YYYY-MM-DD...)
  const isoAttempt = new Date(s);
  if (!Number.isNaN(isoAttempt.valueOf()) && /^\d{4}/.test(s)) return isoAttempt;

  // DD-MM-YYYY or DD/MM/YYYY
  const ddmmyyyy = s.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/);
  if (ddmmyyyy) {
    return new Date(
      `${ddmmyyyy[3]}-${ddmmyyyy[2].padStart(2, '0')}-${ddmmyyyy[1].padStart(2, '0')}`,
    );
  }

  // Fallback
  const fallback = new Date(s);
  return Number.isNaN(fallback.valueOf()) ? null : fallback;
}

/**
 * Normalize merchant name from a transaction description.
 * Handles "Recurring Subscription: Netflix" format and raw descriptions.
 */
function normalizeMerchant(desc) {
  const raw = (desc || '').trim();

  // Extract name after "Recurring Subscription:" prefix if present
  const prefixMatch = raw.match(/^Recurring Subscription:\s*(.+)$/i);
  const nameToMatch = prefixMatch ? prefixMatch[1].trim() : raw;

  // Try known patterns
  const lower = nameToMatch.toLowerCase();
  for (const [label, pattern] of Object.entries(MERCHANT_PATTERNS)) {
    if (pattern.test(lower)) return label;
  }

  // If the description had the "Recurring Subscription:" prefix,
  // use the extracted name directly as the merchant label
  if (prefixMatch) return prefixMatch[1].trim();

  // Fallback: extract first meaningful word(s)
  const wordMatch = raw.match(/([A-Za-z][\w\s]{0,20})/);
  return wordMatch ? wordMatch[1].trim() : raw.substring(0, 15);
}

// ─── Interval-based recurrence detection (Path 2) ────────────────────────────

function daysBetween(dateStr1, dateStr2) {
  const d1 = parseDate(dateStr1);
  const d2 = parseDate(dateStr2);
  if (!d1 || !d2) return Infinity;
  return Math.abs((d2 - d1) / (1000 * 60 * 60 * 24));
}

function analyzeRecurrence(transactions) {
  if (transactions.length < 2) return null;

  const sorted = [...transactions].sort((a, b) => {
    const da = parseDate(a.date);
    const db = parseDate(b.date);
    return (da || 0) - (db || 0);
  });

  // Calculate intervals, ignoring 0-day duplicates
  const intervals = [];
  for (let i = 1; i < sorted.length; i++) {
    const gap = daysBetween(sorted[i - 1].date, sorted[i].date);
    if (gap !== Infinity && gap > 0) intervals.push(gap);
  }

  if (intervals.length === 0) return null;

  const avgInterval = intervals.reduce((sum, v) => sum + v, 0) / intervals.length;

  let frequency = 'unknown';
  let expectedInterval = 0;
  let tolerance = 0;

  if (avgInterval >= 25 && avgInterval <= 35) {
    frequency = 'monthly';
    expectedInterval = 30;
    tolerance = 5;
  } else if (avgInterval >= 85 && avgInterval <= 95) {
    frequency = 'quarterly';
    expectedInterval = 90;
    tolerance = 7;
  } else if (avgInterval >= 350 && avgInterval <= 375) {
    frequency = 'yearly';
    expectedInterval = 365;
    tolerance = 15;
  } else {
    return null;
  }

  const consistentIntervals = intervals.filter(
    (interval) => Math.abs(interval - expectedInterval) <= tolerance,
  );
  const consistencyScore = (consistentIntervals.length / intervals.length) * 100;
  if (consistencyScore < 60) return null;

  const amounts = sorted.map((t) => Number(t.amount));
  const avgAmount = amounts.reduce((s, v) => s + v, 0) / amounts.length;
  const maxAmount = Math.max(...amounts);
  const minAmount = Math.min(...amounts);
  const amountVariation = avgAmount > 0 ? ((maxAmount - minAmount) / avgAmount) * 100 : 0;
  if (amountVariation > 30) return null;

  const frequencyWeight = sorted.length >= 3 ? 40 : 20;
  const consistencyWeight = (consistencyScore / 100) * 40;
  const amountStabilityWeight = (1 - amountVariation / 100) * 20;
  const confidence = Math.min(100, frequencyWeight + consistencyWeight + amountStabilityWeight);

  return {
    frequency,
    avgAmount,
    avgInterval,
    occurrences: sorted.length,
    firstSeen: sorted[0].date,
    lastSeen: sorted[sorted.length - 1].date,
    confidence: Math.round(confidence),
    consistencyScore: Math.round(consistencyScore),
    history: sorted,
  };
}

// ─── Prediction & Active checks ──────────────────────────────────────────────

function predictNextPayment(lastPaymentDate, frequency) {
  const lastDate = parseDate(lastPaymentDate);
  if (!lastDate) return null;
  const nextDate = new Date(lastDate);

  switch (frequency) {
    case 'monthly':
      nextDate.setMonth(nextDate.getMonth() + 1);
      break;
    case 'quarterly':
      nextDate.setMonth(nextDate.getMonth() + 3);
      break;
    case 'yearly':
      nextDate.setFullYear(nextDate.getFullYear() + 1);
      break;
    default:
      return null;
  }

  return nextDate.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function isActive(lastPaymentDate, frequency, referenceDate) {
  const lastDate = parseDate(lastPaymentDate);
  if (!lastDate) return false;
  const today = referenceDate || new Date();
  const daysSince = (today - lastDate) / (1000 * 60 * 60 * 24);

  switch (frequency) {
    case 'monthly':
      return daysSince <= 45;
    case 'quarterly':
      return daysSince <= 105;
    case 'yearly':
      return daysSince <= 395;
    default:
      return false;
  }
}

// ─── Main detection ──────────────────────────────────────────────────────────

/**
 * Detect all subscriptions from transactions using two methods:
 *
 * PATH 1 — Explicit: Any transaction whose description starts with
 *          "Recurring Subscription:" is treated as a confirmed subscription
 *          regardless of how many occurrences exist.
 *
 * PATH 2 — Heuristic: Traditional interval-based pattern analysis for
 *          transactions that are NOT explicitly labeled.
 */
export function detectSubscriptions(transactions) {
  // Find the latest transaction date to use as "today"
  let latestDate = null;
  transactions.forEach((t) => {
    const d = parseDate(t.date);
    if (d && (!latestDate || d > latestDate)) latestDate = d;
  });
  if (!latestDate) latestDate = new Date();

  // ── PATH 1: Explicit subscriptions ──────────────────────────────────────
  const explicitSubs = {};   // merchant -> { txns[], amount }
  const nonExplicit = [];    // everything else for Path 2

  transactions.forEach((t) => {
    if (t.type !== 'expense') return;

    const isRecurring = /^Recurring Subscription:/i.test((t.desc || '').trim());

    if (isRecurring) {
      const merchant = normalizeMerchant(t.desc);
      if (!explicitSubs[merchant]) {
        explicitSubs[merchant] = { txns: [], category: t.cat };
      }
      explicitSubs[merchant].txns.push(t);
    } else if (SUBSCRIPTION_CATEGORIES.has(t.cat)) {
      nonExplicit.push(t);
    }
  });

  const subscriptions = [];

  // Build subscription objects from explicit entries
  Object.entries(explicitSubs).forEach(([merchant, { txns, category }]) => {
    const sorted = [...txns].sort((a, b) => {
      const da = parseDate(a.date);
      const db = parseDate(b.date);
      return (da || 0) - (db || 0);
    });

    const amounts = sorted.map((t) => Number(t.amount));
    const avgAmount = amounts.reduce((s, v) => s + v, 0) / amounts.length;
    const totalSpent = amounts.reduce((s, v) => s + v, 0);

    const lastSeen = sorted[sorted.length - 1].date;
    const active = isActive(lastSeen, 'monthly', latestDate);
    const nextPayment = active ? predictNextPayment(lastSeen, 'monthly') : null;

    subscriptions.push({
      merchant,
      category,
      frequency: 'monthly',
      avgAmount,
      avgInterval: 30,
      occurrences: sorted.length,
      firstSeen: sorted[0].date,
      lastSeen,
      confidence: 100,          // explicitly labeled = 100% confidence
      consistencyScore: 100,
      history: sorted,
      isActive: active,
      nextPayment,
      totalSpent,
      monthlyEquivalent: avgAmount,
      explicit: true,           // flag to distinguish in UI
    });
  });

  // ── PATH 2: Heuristic detection on remaining transactions ───────────────
  const merchantGroups = {};
  nonExplicit.forEach((t) => {
    const merchant = normalizeMerchant(t.desc);
    if (!merchantGroups[merchant]) merchantGroups[merchant] = [];
    merchantGroups[merchant].push(t);
  });

  Object.entries(merchantGroups).forEach(([merchant, txns]) => {
    // Skip if this merchant was already detected via Path 1
    if (explicitSubs[merchant]) return;

    const analysis = analyzeRecurrence(txns);
    if (analysis && analysis.confidence >= 50) {
      const active = isActive(analysis.lastSeen, analysis.frequency, latestDate);
      const nextPayment = active
        ? predictNextPayment(analysis.lastSeen, analysis.frequency)
        : null;
      const totalSpent = analysis.history.reduce(
        (sum, t) => sum + Number(t.amount || 0),
        0,
      );

      subscriptions.push({
        merchant,
        category: txns[0].cat,
        ...analysis,
        isActive: active,
        nextPayment,
        totalSpent,
        monthlyEquivalent:
          analysis.frequency === 'monthly'
            ? analysis.avgAmount
            : analysis.frequency === 'quarterly'
            ? analysis.avgAmount / 3
            : analysis.avgAmount / 12,
        explicit: false,
      });
    }
  });

  return subscriptions.sort((a, b) => b.monthlyEquivalent - a.monthlyEquivalent);
}

// ─── Metrics ─────────────────────────────────────────────────────────────────

export function getSubscriptionMetrics(subscriptions) {
  const active = subscriptions.filter((s) => s.isActive);
  const inactive = subscriptions.filter((s) => !s.isActive);

  const monthlyBurn = active.reduce((sum, s) => sum + s.monthlyEquivalent, 0);
  const yearlyBurn = monthlyBurn * 12;

  return {
    totalCount: subscriptions.length,
    activeCount: active.length,
    inactiveCount: inactive.length,
    monthlyBurn: Math.round(monthlyBurn),
    yearlyBurn: Math.round(yearlyBurn),
    highCostCount: active.filter((s) => s.monthlyEquivalent > 500).length,
    lowFrequencyCount: active.filter((s) => s.occurrences <= 3).length,
    duplicateRisk: findDuplicates(active),
  };
}

function findDuplicates(subscriptions) {
  const streaming = subscriptions.filter((s) =>
    /netflix|prime|disney|hotstar|sonyliv|youtube|zee5|spotify|apple.*music|amazon.*music/i.test(
      s.merchant,
    ),
  );
  return streaming.length > 1 ? streaming.length : 0;
}
