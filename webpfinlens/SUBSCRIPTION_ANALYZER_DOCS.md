# Subscription Analyzer - Technical Documentation

## Overview

The Subscription Analyzer is a rule-based system that automatically detects recurring subscription payments from transaction data and provides actionable insights for cost optimization.

## How It Works

### 1. Detection Algorithm

The analyzer uses a multi-step pattern recognition approach:

#### Step 1: Transaction Filtering

- Filters all expense transactions
- Focuses on categories likely to contain subscriptions:
  - Entertainment (Netflix, Spotify, etc.)
  - Utilities (telecom, cloud services)
  - Education (online courses)
  - Healthcare (health apps)

#### Step 2: Merchant Normalization

- Groups transactions by merchant using pattern matching
- Normalizes merchant names (e.g., "Netflix Payment" → "Netflix")
- Supported patterns:
  ```javascript
  netflix, amazonprime, spotify, youtube premium,
  disney/hotstar, jio, airtel, vi, sonyliv
  ```

#### Step 3: Recurrence Detection

For each merchant group:

1. **Sort transactions by date** chronologically
2. **Calculate intervals** between consecutive payments
3. **Determine frequency**:
   - Monthly: 25-35 days (avg ~30)
   - Quarterly: 85-95 days (avg ~90)
   - Yearly: 350-375 days (avg ~365)
4. **Check consistency**: At least 70% of intervals must match expected pattern
5. **Verify amount stability**: Amount variation must be <25%

#### Step 4: Confidence Scoring

```
Confidence = Frequency Weight (40%)
           + Consistency Weight (40%)
           + Amount Stability Weight (20%)
```

Only subscriptions with ≥60% confidence are reported.

### 2. Metrics Calculation

**Active Subscriptions**: Last payment within expected cycle

- Monthly: <45 days ago
- Quarterly: <105 days ago
- Yearly: <395 days ago

**Monthly Burn Rate**: Sum of all active subscriptions normalized to monthly equivalent

- Monthly subs: use actual amount
- Quarterly subs: amount / 3
- Yearly subs: amount / 12

**Yearly Cost**: Monthly burn × 12

**Duplicate Risk**: Count of overlapping streaming services (>2 triggers warning)

### 3. Real-Life Example

#### Input Transactions:

```
Netflix - ₹199 - 05-06-2024
Netflix - ₹199 - 03-07-2024
Netflix - ₹199 - 05-08-2024
Netflix - ₹199 - 02-09-2024
```

#### Analysis Process:

1. **Group by merchant**: 4 Netflix transactions
2. **Calculate intervals**: 28, 33, 28 days → avg 29.67 days
3. **Determine frequency**: Monthly (within 25-35 day range)
4. **Check consistency**: 3/3 intervals match → 100% consistent
5. **Amount stability**: All ₹199 → 0% variation
6. **Calculate confidence**: 40 + 40 + 20 = 100%

#### Output:

```javascript
{
  merchant: "Netflix",
  category: "Entertainment",
  frequency: "monthly",
  avgAmount: 199,
  occurrences: 4,
  confidence: 100,
  isActive: true,
  nextPayment: "05-10-2024",
  monthlyEquivalent: 199
}
```

## Integration in FinLens

### UI Components

**Subscription Analyzer Section** (InsightsPage.jsx):

- 4 metric tiles showing key stats
- Scrollable list of detected subscriptions (max 8 shown)
- Each subscription card displays:
  - Merchant name with active/inactive badge
  - Frequency badge (monthly/quarterly/yearly)
  - Amount and payment history
  - Next payment prediction
  - Confidence score
  - Monthly equivalent cost

**Smart Insights**:

- Duplicate streaming service warning
- Premium subscription alerts (>₹500/month)
- Optimization suggestions

### Data Flow

```
1. User loads Insights page
   ↓
2. Frontend fetches all transactions via getTransactions()
   ↓
3. detectSubscriptions() analyzes patterns
   ↓
4. getSubscriptionMetrics() calculates aggregates
   ↓
5. UI renders subscription cards + insights
```

## Customization

### Adding New Merchant Patterns

Edit `webpfinlens/src/utils/subscriptionAnalyzer.js`:

```javascript
const MERCHANT_PATTERNS = {
  // Add your pattern here
  zomato: /zomato.*gold/i,
  swiggy: /swiggy.*one/i,
  ...
};
```

### Adjusting Detection Sensitivity

```javascript
// Change tolerance for monthly detection
if (avgInterval >= 27 && avgInterval <= 33) { // Stricter
  frequency = 'monthly';
  expectedInterval = 30;
  tolerance = 3;
}

// Change minimum confidence threshold
if (analysis && analysis.confidence >= 70) { // More strict
  subscriptions.push(...);
}
```

### Adding New Categories

```javascript
const SUBSCRIPTION_CATEGORIES = new Set([
  "Entertainment",
  "Utilities",
  "Education",
  "Healthcare",
  "Software", // Add new category
]);
```

## Limitations & Known Issues

1. **Date Format Dependency**: Requires DD-MM-YYYY format
2. **Minimum Occurrences**: Needs ≥2 payments to detect pattern
3. **False Positives**: May detect some non-subscriptions with regular timing (e.g., monthly rent)
4. **Name Variations**: Merchant name changes can break grouping
5. **Bundle Deals**: Doesn't detect shared/family plans

## Future Enhancements

- [ ] Detect price increases over time
- [ ] Identify unused subscriptions (>60 days since last login)
- [ ] Family/shared plan suggestions
- [ ] Annual vs monthly cost comparison
- [ ] Auto-categorize trial periods vs paid subscriptions
- [ ] Integration with calendar for payment reminders

## Testing

### Seeding Test Data

```bash
cd backend
npm run seed:subscriptions
```

This creates 50 subscription transactions across 8 providers with realistic patterns.

### Manual Testing Checklist

- [ ] Load Insights page - subscription section appears
- [ ] Verify active subscription count matches expected
- [ ] Check monthly burn calculation is accurate
- [ ] Confirm next payment dates are ~30 days from last payment
- [ ] Test with 0 subscriptions - shows empty state
- [ ] Test duplicate warning triggers with 3+ streaming services
- [ ] Verify inactive subscriptions marked correctly

## Performance

- **Complexity**: O(n log n) per merchant group (sorting dominates)
- **Expected load**: <100ms for 1000 transactions
- **Memory**: Minimal (processes in-memory, no persistence)

## Code Location

```
webpfinlens/
  src/
    utils/
      subscriptionAnalyzer.js    # Core detection logic
    pages/
      InsightsPage.jsx           # UI integration

backend/
  seed_subscriptions.js          # Test data generator
```

---

**Version**: 1.0.0  
**Last Updated**: 2024  
**Author**: FinLens Development Team
