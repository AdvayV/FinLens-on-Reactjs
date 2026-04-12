import { useEffect, useState, useMemo } from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, PointElement, LineElement, RadialLinearScale, Filler } from 'chart.js';
import { Doughnut, Bar, Radar } from 'react-chartjs-2';
import { getTransactions } from '../services/transactionService';
import { computeDisciplineScore, summarizeTransactions, BUDGETS } from '../utils/finance';
import { detectSubscriptions, getSubscriptionMetrics } from '../utils/subscriptionAnalyzer';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, PointElement, LineElement, RadialLinearScale, Filler);

/* ── SVG Icon Components ── */
const Icon = ({ children, size = 20, color = 'currentColor', style = {} }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={style}>
    {children}
  </svg>
);

const Icons = {
  savings: (c) => <Icon color={c}><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></Icon>,
  percent: (c) => <Icon color={c}><line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></Icon>,
  target: (c) => <Icon color={c}><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></Icon>,
  barChart: (c) => <Icon color={c}><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></Icon>,
  sliders: (c) => <Icon color={c}><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></Icon>,
  repeat: (c) => <Icon color={c}><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></Icon>,
  alertTriangle: (c) => <Icon color={c}><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></Icon>,
  lightbulb: (c) => <Icon color={c}><path d="M9 18h6"/><path d="M10 22h4"/><path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14"/></Icon>,
  trendUp: (c) => <Icon color={c}><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></Icon>,
  shield: (c) => <Icon color={c}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></Icon>,
  clock: (c) => <Icon color={c}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></Icon>,
  chevDown: (c) => <Icon color={c} size={14}><polyline points="6 9 12 15 18 9"/></Icon>,
  chevUp: (c) => <Icon color={c} size={14}><polyline points="18 15 12 9 6 15"/></Icon>,
  check: (c) => <Icon color={c} size={14}><polyline points="20 6 9 17 4 12"/></Icon>,
  x: (c) => <Icon color={c} size={14}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></Icon>,
  refresh: (c) => <Icon color={c} size={14}><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></Icon>,
  calendar: (c) => <Icon color={c} size={14}><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></Icon>,
};

/* ── Category metadata (no emojis — uses colored dot indicators) ── */
const CATEGORY_META = {
  'Shopping':      { label: 'SH', color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.08)', border: 'rgba(139, 92, 246, 0.18)' },
  'Utilities':     { label: 'UT', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.08)', border: 'rgba(245, 158, 11, 0.18)' },
  'Food & Dining': { label: 'FD', color: '#06b6d4', bg: 'rgba(6, 182, 212, 0.08)', border: 'rgba(6, 182, 212, 0.18)' },
  'Entertainment': { label: 'EN', color: '#ec4899', bg: 'rgba(236, 72, 153, 0.08)', border: 'rgba(236, 72, 153, 0.18)' },
  'Travel':        { label: 'TR', color: '#10b981', bg: 'rgba(16, 185, 129, 0.08)', border: 'rgba(16, 185, 129, 0.18)' },
  'Healthcare':    { label: 'HC', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.08)', border: 'rgba(239, 68, 68, 0.18)' },
  'Education':     { label: 'ED', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.08)', border: 'rgba(59, 130, 246, 0.18)' },
  'Other':         { label: 'OT', color: '#64748b', bg: 'rgba(100, 116, 139, 0.08)', border: 'rgba(100, 116, 139, 0.18)' },
};

const fallbackMeta = { label: '??', color: '#64748b', bg: 'rgba(100, 116, 139, 0.08)', border: 'rgba(100, 116, 139, 0.18)' };

/* ── Category icon badge ── */
const CatBadge = ({ cat, size = 36 }) => {
  const meta = CATEGORY_META[cat] || fallbackMeta;
  return (
    <span style={{
      width: size, height: size, borderRadius: 10,
      background: `${meta.color}14`, border: `1.5px solid ${meta.color}30`,
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.35, fontWeight: 800, color: meta.color, letterSpacing: 0.5,
      flexShrink: 0, textTransform: 'uppercase',
    }}>
      {meta.label}
    </span>
  );
};

export default function InsightsPage() {
  const [summary, setSummary] = useState(null);
  const [catCuts, setCatCuts] = useState({});
  const [allItems, setAllItems] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [subMetrics, setSubMetrics] = useState(null);
  const [expandedSub, setExpandedSub] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const items = await getTransactions();
        setAllItems(items);
        const agg = summarizeTransactions(items);
        const score = computeDisciplineScore(agg);
        const topCategories = Object.entries(agg.catSpend).sort((a, b) => b[1] - a[1]).slice(0, 6);
        setSummary({ ...agg, ...score, topCategories });
        const initialCuts = {};
        Object.keys(agg.catSpend).forEach((cat) => { initialCuts[cat] = 0; });
        setCatCuts(initialCuts);
        const detected = detectSubscriptions(items);
        setSubscriptions(detected);
        setSubMetrics(getSubscriptionMetrics(detected));
      } catch {
        setSummary(null);
      }
    })();
  }, []);

  const categoryChartData = useMemo(() => {
    if (!summary?.topCategories) return null;
    return {
      labels: summary.topCategories.map(([cat]) => cat),
      datasets: [{
        label: 'Spending',
        data: summary.topCategories.map(([, amt]) => amt),
        backgroundColor: [
          'rgba(6, 182, 212, 0.85)', 'rgba(139, 92, 246, 0.85)', 'rgba(16, 185, 129, 0.85)',
          'rgba(236, 72, 153, 0.85)', 'rgba(245, 158, 11, 0.85)', 'rgba(59, 130, 246, 0.85)',
        ],
        borderColor: '#fff', borderWidth: 2, borderRadius: 6,
      }],
    };
  }, [summary]);

  const radarData = useMemo(() => {
    if (!summary) return null;
    return {
      labels: ['Savings Rate', 'Discipline', 'Consistency', 'Discretion Control', 'Budget Adherence'],
      datasets: [{
        label: 'Your Score',
        data: [
          Math.min(100, summary.saveRatio * 2), summary.score,
          Math.max(0, 100 - (summary.discRatio * 0.8)),
          Math.max(0, 100 - summary.discRatio), Math.min(100, summary.score + 10),
        ],
        backgroundColor: 'rgba(6, 182, 212, 0.15)', borderColor: '#06b6d4',
        borderWidth: 2, pointBackgroundColor: '#06b6d4', pointBorderColor: '#fff', pointBorderWidth: 2,
      }],
    };
  }, [summary]);

  const overspendingAlerts = useMemo(() => {
    if (!summary) return [];
    const months = summary.months || 1;
    return Object.entries(summary.catSpend)
      .map(([cat, total]) => {
        const budget = BUDGETS[cat];
        if (!budget) return null;
        const monthly = total / months;
        const pct = (monthly / budget) * 100;
        if (pct <= 100) return null;
        return { cat, monthly: Math.round(monthly), budget, overBy: Math.round(monthly - budget), pct: Math.round(pct), severity: pct >= 150 ? 'critical' : 'warning' };
      })
      .filter(Boolean)
      .sort((a, b) => b.pct - a.pct);
  }, [summary]);

  const subConcerns = useMemo(() => {
    if (!summary || !subMetrics) return [];
    const concerns = [];
    const monthlyIncome = summary.income / (summary.months || 1);
    const subPct = monthlyIncome > 0 ? (subMetrics.monthlyBurn / monthlyIncome) * 100 : 0;
    if (subMetrics.monthlyBurn > 0 && subPct > 5) {
      concerns.push({ type: 'high_sub_ratio', msg: `Subscriptions consume ${subPct.toFixed(1)}% of your monthly income (₹${subMetrics.monthlyBurn.toLocaleString('en-IN')}/mo). Consider if all are essential.` });
    }
    if (subMetrics.monthlyBurn > 3000) {
      concerns.push({ type: 'high_sub_burn', msg: `You spend ₹${subMetrics.yearlyBurn.toLocaleString('en-IN')} per year on subscriptions alone. A quick audit could save thousands.` });
    }
    return concerns;
  }, [summary, subMetrics]);

  const whatIfDetails = useMemo(() => {
    if (!summary) return { totalSaved: 0, perCat: [], projectedRate: 0 };
    let totalSaved = 0;
    const perCat = Object.entries(summary.catSpend)
      .sort((a, b) => b[1] - a[1])
      .map(([cat, amount]) => {
        const cut = catCuts[cat] || 0;
        const saved = Math.round((amount * cut) / 100);
        totalSaved += saved;
        return { cat, amount, cut, saved };
      });
    const newSavings = (summary.income - summary.expense) + totalSaved;
    const projectedRate = summary.income > 0 ? ((newSavings / summary.income) * 100).toFixed(1) : '0.0';
    return { totalSaved, perCat, projectedRate };
  }, [summary, catCuts]);

  const handleCatCut = (cat, value) => setCatCuts((prev) => ({ ...prev, [cat]: Number(value) }));
  const resetAllCuts = () => setCatCuts((prev) => { const r = {}; Object.keys(prev).forEach((k) => { r[k] = 0; }); return r; });

  if (!summary) {
    return (
      <section>
        <h2 className="page-title">Smart Insights</h2>
        <div className="stat" style={{ textAlign: 'center', padding: 60 }}>
          <div style={{ marginBottom: 16, opacity: 0.4 }}>{Icons.barChart('#64748b')}</div>
          <p className="muted">Loading insights...</p>
        </div>
      </section>
    );
  }

  return (
    <section>
      <h2 className="page-title">Smart Insights</h2>

      {/* ── KPI Cards ── */}
      <div className="card-grid">
        <article className="card">
          <div className="card-icon card-icon-green">{Icons.savings('#059669')}</div>
          <h3>Savings Rate</h3>
          <strong className={summary.saveRatio >= 20 ? 'kpi-positive' : 'kpi-negative'}>
            {summary.saveRatio.toFixed(1)}%
          </strong>
        </article>
        <article className="card">
          <div className="card-icon card-icon-amber">{Icons.percent('#d97706')}</div>
          <h3>Discretionary Ratio</h3>
          <strong>{summary.discRatio.toFixed(1)}%</strong>
        </article>
        <article className="card">
          <div className="card-icon card-icon-primary">{Icons.target('#06b6d4')}</div>
          <h3>Discipline Score</h3>
          <strong>{Math.round(summary.score)}/100</strong>
        </article>
        <article className="card">
          <div className="card-icon card-icon-blue">{Icons.barChart('#3b82f6')}</div>
          <h3>Top Category</h3>
          <strong style={{ fontSize: 20 }}>{summary.topCategories?.[0]?.[0] || 'N/A'}</strong>
        </article>
      </div>

      {/* ── Charts ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 16 }}>
        <div className="chart-container">
          <span className="chart-title">Spending Distribution</span>
          <div style={{ height: 280 }}>
            {categoryChartData && (
              <Bar data={categoryChartData} options={{
                responsive: true, maintainAspectRatio: false,
                indexAxis: 'y',
                plugins: { legend: { display: false } },
                scales: { x: { grid: { color: 'rgba(0,0,0,0.05)' } }, y: { grid: { display: false } } },
              }} />
            )}
          </div>
        </div>
        <div className="chart-container">
          <span className="chart-title">Financial Health Radar</span>
          <div style={{ height: 280 }}>
            {radarData && (
              <Radar data={radarData} options={{
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: { r: { beginAtZero: true, max: 100, ticks: { display: false }, grid: { color: 'rgba(0,0,0,0.08)' }, pointLabels: { font: { size: 11, family: 'Inter' } } } },
              }} />
            )}
          </div>
        </div>
      </div>

      {/* ── Score Breakdown ── */}
      {summary.breakdown && (
        <div className="stat" style={{ marginTop: 16 }}>
          <div className="stat-header">
            <span className="stat-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              {Icons.target('#06b6d4')}
              Score <em style={{ fontWeight: 400, color: 'var(--primary)', fontStyle: 'italic' }}>Breakdown</em>
            </span>
          </div>
          <p className="muted" style={{ marginBottom: 20 }}>
            Exact deductions applied to reach your score
          </p>

          <div style={{ display: 'grid', gap: 0 }}>
            {/* Starting score */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 18px', borderBottom: '1px solid var(--border)' }}>
              <strong style={{ fontSize: 14, color: 'var(--text)' }}>Starting Score</strong>
              <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', fontVariantNumeric: 'tabular-nums' }}>100 pts</span>
            </div>

            {summary.breakdown.map((step, idx) => {
              const isPositive = step.delta > 0;
              const color = isPositive ? '#059669' : '#dc2626';
              const borderColor = isPositive ? 'rgba(5, 150, 105, 0.25)' : 'rgba(220, 38, 38, 0.25)';
              return (
                <div key={idx} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '14px 18px', borderBottom: '1px solid var(--border)',
                  borderLeft: `3px solid ${borderColor}`,
                  background: isPositive ? 'rgba(5, 150, 105, 0.02)' : 'rgba(220, 38, 38, 0.02)',
                }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text)' }}>{step.label}</div>
                    <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2, fontFamily: 'monospace' }}>{step.detail}</div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0, marginLeft: 24 }}>
                    <div style={{ fontSize: 15, fontWeight: 700, color, fontVariantNumeric: 'tabular-nums' }}>
                      {isPositive ? '+' : ''}{step.delta} pts
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--muted)', fontVariantNumeric: 'tabular-nums' }}>
                      → {step.runningScore} pts
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Final score */}
            <div style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '14px 18px', background: 'rgba(6, 182, 212, 0.06)',
              borderRadius: '0 0 12px 12px', borderTop: '2px solid rgba(6, 182, 212, 0.2)',
            }}>
              <strong style={{ fontSize: 15, color: 'var(--text)' }}>Final Score</strong>
              <span style={{ fontSize: 22, fontWeight: 800, color: 'var(--primary)', fontVariantNumeric: 'tabular-nums' }}>
                {Math.round(summary.score)} / 100
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ── What-If Simulator ── */}
      <div className="stat" style={{ marginTop: 16 }}>
        <div className="stat-header">
          <span className="stat-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            {Icons.sliders('#8b5cf6')}
            What-If Simulator
          </span>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span className="badge badge-purple">Interactive</span>
            {whatIfDetails.totalSaved > 0 && (
              <button onClick={resetAllCuts} style={{ padding: '4px 12px', fontSize: 11, fontWeight: 700, border: '1px solid var(--border)', borderRadius: 8, background: 'white', color: 'var(--muted)', cursor: 'pointer', transition: 'all 0.2s', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                {Icons.refresh('var(--muted)')} Reset
              </button>
            )}
          </div>
        </div>
        <p className="muted" style={{ marginBottom: 16 }}>
          Adjust individual category sliders to see how reducing spending impacts your savings.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 20 }}>
          <div className="metric-tile">
            <div className="metric-value kpi-positive">₹{whatIfDetails.totalSaved.toLocaleString('en-IN')}</div>
            <div className="metric-label">Total Extra Savings</div>
          </div>
          <div className="metric-tile">
            <div className="metric-value" style={{ color: 'var(--primary)' }}>{whatIfDetails.projectedRate}%</div>
            <div className="metric-label">New Savings Rate</div>
          </div>
          <div className="metric-tile">
            <div className="metric-value" style={{ color: 'var(--purple)' }}>₹{(whatIfDetails.totalSaved * 12).toLocaleString('en-IN')}</div>
            <div className="metric-label">Yearly Impact</div>
          </div>
        </div>

        <div style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <span style={{ fontSize: 13, width: 100, fontWeight: 600 }}>Current</span>
            <div className="progress-bar" style={{ flex: 1 }}>
              <div className="progress-fill progress-warning" style={{ width: `${Math.min(100, summary.saveRatio * 2)}%` }} />
            </div>
            <span style={{ fontSize: 13, fontWeight: 600, width: 50, textAlign: 'right' }}>{summary.saveRatio.toFixed(1)}%</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 13, width: 100, fontWeight: 600 }}>Projected</span>
            <div className="progress-bar" style={{ flex: 1 }}>
              <div className="progress-fill progress-success" style={{ width: `${Math.min(100, whatIfDetails.projectedRate * 2)}%` }} />
            </div>
            <span style={{ fontSize: 13, fontWeight: 600, width: 50, textAlign: 'right', color: 'var(--green)' }}>{whatIfDetails.projectedRate}%</span>
          </div>
        </div>

        <div style={{ display: 'grid', gap: 12 }}>
          {whatIfDetails.perCat.map(({ cat, amount, cut, saved }) => {
            const meta = CATEGORY_META[cat] || fallbackMeta;
            return (
              <div key={cat} style={{ display: 'grid', gridTemplateColumns: '200px 1fr 140px', alignItems: 'center', gap: 16, padding: '14px 18px', background: cut > 0 ? meta.bg : 'rgba(248, 250, 252, 0.6)', borderRadius: 14, border: `1px solid ${cut > 0 ? meta.border : 'var(--border)'}`, transition: 'all 0.25s ease' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <CatBadge cat={cat} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)' }}>{cat}</div>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>₹{Math.round(amount).toLocaleString('en-IN')} spent</div>
                  </div>
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: cut > 0 ? meta.color : 'var(--muted)' }}>Cut by {cut}%</span>
                    <span style={{ fontSize: 11, color: 'var(--muted)' }}>0% — 50%</span>
                  </div>
                  <input type="range" min="0" max="50" value={cut} onChange={(e) => handleCatCut(cat, e.target.value)} style={{ width: '100%', accentColor: meta.color }} />
                </div>
                <div style={{ textAlign: 'right', padding: '6px 14px', borderRadius: 10, background: saved > 0 ? 'rgba(5, 150, 105, 0.08)' : 'transparent', border: saved > 0 ? '1px solid rgba(5, 150, 105, 0.15)' : '1px solid transparent', transition: 'all 0.25s ease' }}>
                  <div style={{ fontSize: 16, fontWeight: 700, color: saved > 0 ? 'var(--green)' : 'var(--muted)' }}>{saved > 0 ? `+₹${saved.toLocaleString('en-IN')}` : '—'}</div>
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>saved</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Subscription Analyzer ── */}
      <div className="stat" style={{ marginTop: 16 }}>
        <div className="stat-header">
          <span className="stat-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            {Icons.repeat('#06b6d4')}
            Subscription Analyzer
          </span>
          <span className="badge badge-cyan">{subMetrics?.activeCount || 0} Active</span>
        </div>

        {subMetrics && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginTop: 16 }}>
              <div className="metric-tile">
                <div className="metric-value" style={{ color: 'var(--cyan)' }}>{subMetrics.activeCount}</div>
                <div className="metric-label">Active Subs</div>
              </div>
              <div className="metric-tile">
                <div className="metric-value" style={{ color: 'var(--purple)' }}>₹{subMetrics.monthlyBurn.toLocaleString('en-IN')}</div>
                <div className="metric-label">Monthly Burn</div>
              </div>
              <div className="metric-tile">
                <div className="metric-value" style={{ color: 'var(--amber)' }}>₹{subMetrics.yearlyBurn.toLocaleString('en-IN')}</div>
                <div className="metric-label">Yearly Cost</div>
              </div>
              <div className="metric-tile">
                <div className="metric-value" style={{ color: subMetrics.duplicateRisk > 0 ? 'var(--red)' : 'var(--green)' }}>{subMetrics.duplicateRisk || 0}</div>
                <div className="metric-label">Duplicate Risk</div>
              </div>
            </div>

            {subscriptions.length > 0 && (
              <div style={{ marginTop: 16 }}>
                <p className="muted" style={{ marginBottom: 12, fontSize: 13 }}>
                  Detected {subscriptions.length} recurring payment{subscriptions.length > 1 ? 's' : ''} based on transaction patterns
                </p>
                <div style={{ display: 'grid', gap: 10, maxHeight: 500, overflowY: 'auto', padding: 2 }}>
                  {subscriptions.map((sub, idx) => {
                    const isExpanded = expandedSub === sub.merchant;
                    return (
                      <div key={idx} style={{ display: 'flex', flexDirection: 'column', padding: '14px 18px', background: sub.isActive ? 'rgba(6, 182, 212, 0.03)' : 'rgba(100, 116, 139, 0.03)', borderRadius: 12, border: `1px solid ${sub.isActive ? 'rgba(6, 182, 212, 0.12)' : 'rgba(100, 116, 139, 0.08)'}`, transition: 'all 0.2s ease', cursor: 'pointer' }}
                        className="subscription-card"
                        onClick={() => setExpandedSub(isExpanded ? null : sub.merchant)}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                              <strong style={{ fontSize: 15, color: 'var(--text)' }}>{sub.merchant}</strong>
                              <span style={{ fontSize: 10, padding: '3px 8px', borderRadius: 6, background: sub.isActive ? 'rgba(5, 150, 105, 0.1)' : 'rgba(100, 116, 139, 0.08)', color: sub.isActive ? '#059669' : 'var(--muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                                {sub.isActive ? 'Active' : 'Inactive'}
                              </span>
                              <span style={{ fontSize: 10, padding: '3px 8px', borderRadius: 6, background: 'rgba(139, 92, 246, 0.08)', color: '#7c3aed', fontWeight: 700, textTransform: 'capitalize' }}>
                                {sub.frequency}
                              </span>
                            </div>
                            <div style={{ display: 'flex', gap: 20, fontSize: 12, color: 'var(--muted)' }}>
                              <span>₹{Math.round(sub.avgAmount).toLocaleString('en-IN')}/{sub.frequency === 'monthly' ? 'mo' : sub.frequency === 'quarterly' ? 'qtr' : 'yr'}</span>
                              <span>{sub.occurrences} payment{sub.occurrences > 1 ? 's' : ''}</span>
                              {sub.nextPayment && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>{Icons.calendar('var(--muted)')} Next: {sub.nextPayment}</span>}
                              <span style={{ color: sub.confidence > 80 ? '#059669' : '#d97706', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                {Icons.check(sub.confidence > 80 ? '#059669' : '#d97706')} {sub.confidence}%
                              </span>
                            </div>
                          </div>
                          <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                            <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--primary)' }}>₹{Math.round(sub.monthlyEquivalent).toLocaleString('en-IN')}</div>
                            <div style={{ fontSize: 11, color: 'var(--muted)' }}>per month</div>
                            <button style={{ padding: '4px 12px', background: isExpanded ? 'rgba(6, 182, 212, 0.08)' : 'transparent', border: `1px solid ${isExpanded ? 'var(--primary)' : 'var(--border)'}`, borderRadius: 6, color: isExpanded ? 'var(--primary)' : 'var(--muted)', fontSize: 11, fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              {isExpanded ? 'Hide' : 'History'} {isExpanded ? Icons.chevUp('var(--primary)') : Icons.chevDown('var(--muted)')}
                            </button>
                          </div>
                        </div>

                        {isExpanded && sub.history && (
                          <div style={{ marginTop: 16, paddingTop: 16, borderTop: `1px solid ${sub.isActive ? 'rgba(6, 182, 212, 0.15)' : 'var(--border)'}`, animation: 'fadeIn 0.3s ease-out' }}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                              <strong style={{ fontSize: 13, color: 'var(--text)' }}>Payment History</strong>
                              <div style={{ padding: '5px 12px', background: 'linear-gradient(135deg, #06b6d4, #0891b2)', color: 'white', borderRadius: 8, fontSize: 12, fontWeight: 700, letterSpacing: 0.3 }}>
                                Total: ₹{Math.round(sub.totalSpent || 0).toLocaleString('en-IN')}
                              </div>
                            </div>
                            <div style={{ display: 'grid', gap: 4, maxHeight: 200, overflowY: 'auto', paddingRight: 4 }}>
                              {sub.history.map((t, tid) => (
                                <div key={tid} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, padding: '8px 12px', background: tid % 2 === 0 ? 'rgba(248, 250, 252, 0.8)' : 'white', borderRadius: 6 }}>
                                  <div>
                                    <span style={{ fontWeight: 600, color: 'var(--text)' }}>{t.date}</span>
                                    <span style={{ fontSize: 11, color: 'var(--muted)', marginLeft: 12 }}>{t.desc}</span>
                                  </div>
                                  <span style={{ fontWeight: 700, color: 'var(--text)', fontVariantNumeric: 'tabular-nums' }}>₹{Number(t.amount).toLocaleString('en-IN')}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {subMetrics.activeCount === 0 && (
              <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                <div style={{ marginBottom: 12, opacity: 0.3 }}>{Icons.repeat('#64748b')}</div>
                <p className="muted">No active subscriptions detected</p>
                <p className="muted" style={{ fontSize: 12, marginTop: 4 }}>Add recurring transactions to see insights here</p>
              </div>
            )}

            {subMetrics.activeCount > 0 && (
              <div style={{ marginTop: 16, display: 'grid', gap: 10 }}>
                {subMetrics.duplicateRisk > 0 && (
                  <div style={{ display: 'flex', gap: 14, padding: '14px 18px', background: 'rgba(245, 158, 11, 0.04)', borderRadius: 12, border: '1px solid rgba(245, 158, 11, 0.1)', alignItems: 'flex-start' }}>
                    <span style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(245, 158, 11, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{Icons.alertTriangle('#d97706')}</span>
                    <div>
                      <strong style={{ color: '#b45309', fontSize: 14 }}>Potential Duplicate Streaming Services</strong>
                      <p className="muted" style={{ margin: '4px 0 0', fontSize: 13 }}>You have {subMetrics.duplicateRisk} streaming subscriptions. Consider consolidating to save money.</p>
                    </div>
                  </div>
                )}
                {subMetrics.highCostCount > 0 && (
                  <div style={{ display: 'flex', gap: 14, padding: '14px 18px', background: 'rgba(124, 58, 237, 0.04)', borderRadius: 12, border: '1px solid rgba(124, 58, 237, 0.08)', alignItems: 'flex-start' }}>
                    <span style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(124, 58, 237, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{Icons.shield('#7c3aed')}</span>
                    <div>
                      <strong style={{ color: '#7c3aed', fontSize: 14 }}>Premium Subscriptions Detected</strong>
                      <p className="muted" style={{ margin: '4px 0 0', fontSize: 13 }}>{subMetrics.highCostCount} subscription{subMetrics.highCostCount > 1 ? 's' : ''} cost over ₹500/month. Review usage to ensure value.</p>
                    </div>
                  </div>
                )}
                {subMetrics.monthlyBurn > 2000 && (
                  <div style={{ display: 'flex', gap: 14, padding: '14px 18px', background: 'rgba(6, 182, 212, 0.04)', borderRadius: 12, border: '1px solid rgba(6, 182, 212, 0.08)', alignItems: 'flex-start' }}>
                    <span style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(6, 182, 212, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{Icons.lightbulb('#0891b2')}</span>
                    <div>
                      <strong style={{ color: '#0891b2', fontSize: 14 }}>Optimization Opportunity</strong>
                      <p className="muted" style={{ margin: '4px 0 0', fontSize: 13 }}>Canceling just 1-2 unused subscriptions could save ₹{Math.round(subMetrics.monthlyBurn * 0.2).toLocaleString('en-IN')}-₹{Math.round(subMetrics.monthlyBurn * 0.4).toLocaleString('en-IN')} monthly.</p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Spending Alerts ── */}
      {(overspendingAlerts.length > 0 || subConcerns.length > 0) && (
        <div className="stat" style={{ marginTop: 16 }}>
          <div className="stat-header">
            <span className="stat-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              {Icons.alertTriangle('#dc2626')}
              Spending Alerts
            </span>
            <span className="badge" style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#dc2626', fontWeight: 700 }}>
              {overspendingAlerts.length + subConcerns.length} Warning{overspendingAlerts.length + subConcerns.length > 1 ? 's' : ''}
            </span>
          </div>
          <p className="muted" style={{ marginBottom: 16 }}>Categories where your spending exceeds the recommended budget.</p>

          <div style={{ display: 'grid', gap: 12 }}>
            {overspendingAlerts.map(({ cat, monthly, budget, overBy, pct, severity }) => {
              const isCritical = severity === 'critical';
              return (
                <div key={cat} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 18px', background: isCritical ? 'rgba(239, 68, 68, 0.04)' : 'rgba(245, 158, 11, 0.04)', borderRadius: 14, border: `1px solid ${isCritical ? 'rgba(239, 68, 68, 0.12)' : 'rgba(245, 158, 11, 0.12)'}` }}>
                  <CatBadge cat={cat} size={42} />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <strong style={{ color: isCritical ? '#dc2626' : '#b45309', fontSize: 14 }}>{cat} — {pct}% of budget</strong>
                      <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 6, textTransform: 'uppercase', letterSpacing: 0.5, background: isCritical ? 'rgba(239, 68, 68, 0.1)' : 'rgba(245, 158, 11, 0.1)', color: isCritical ? '#dc2626' : '#b45309' }}>
                        {isCritical ? 'Critical' : 'Over Budget'}
                      </span>
                    </div>
                    <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                      Spending ₹{monthly.toLocaleString('en-IN')}/mo vs budget of ₹{budget.toLocaleString('en-IN')}/mo.
                      {' '}That's <strong style={{ color: isCritical ? '#dc2626' : '#b45309' }}>₹{overBy.toLocaleString('en-IN')} over</strong>.
                      {' '}{isCritical ? 'Significantly above target — consider immediate cutbacks.' : 'Slightly over — small adjustments can bring this on track.'}
                    </p>
                    <div style={{ marginTop: 8 }}>
                      <div style={{ height: 5, borderRadius: 4, background: 'rgba(0,0,0,0.05)', overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${Math.min(100, (monthly / budget) * 60)}%`, borderRadius: 4, background: isCritical ? 'linear-gradient(90deg, #ef4444, #dc2626)' : 'linear-gradient(90deg, #f59e0b, #d97706)', transition: 'width 0.3s ease' }} />
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--muted)', marginTop: 3 }}>
                        <span>Budget: ₹{budget.toLocaleString('en-IN')}</span>
                        <span>Actual: ₹{monthly.toLocaleString('en-IN')}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {subConcerns.map((concern, idx) => (
              <div key={idx} style={{ display: 'flex', gap: 14, padding: '14px 18px', background: 'rgba(139, 92, 246, 0.04)', borderRadius: 12, border: '1px solid rgba(139, 92, 246, 0.08)', alignItems: 'flex-start' }}>
                <span style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(139, 92, 246, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{Icons.trendUp('#7c3aed')}</span>
                <div>
                  <strong style={{ color: '#7c3aed', fontSize: 14 }}>Subscription Spending Concern</strong>
                  <p className="muted" style={{ margin: '4px 0 0', fontSize: 13 }}>{concern.msg}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Personalized Tips ── */}
      <div className="stat" style={{ marginTop: 16 }}>
        <span className="stat-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          {Icons.lightbulb('#7c3aed')}
          Personalized Tips
        </span>
        <div style={{ marginTop: 16, display: 'grid', gap: 12 }}>
          {summary.saveRatio < 20 && (
            <div style={{ display: 'flex', gap: 14, padding: '14px 18px', background: 'rgba(220, 38, 38, 0.04)', borderRadius: 12, border: '1px solid rgba(220, 38, 38, 0.08)', alignItems: 'flex-start' }}>
              <span style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(220, 38, 38, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{Icons.alertTriangle('#dc2626')}</span>
              <div>
                <strong style={{ color: '#dc2626', fontSize: 14 }}>Low Savings Rate</strong>
                <p className="muted" style={{ margin: '4px 0 0', fontSize: 13 }}>Your savings rate is below the recommended 20%. Consider reviewing your spending categories above.</p>
              </div>
            </div>
          )}
          {summary.discRatio > 40 && (
            <div style={{ display: 'flex', gap: 14, padding: '14px 18px', background: 'rgba(245, 158, 11, 0.04)', borderRadius: 12, border: '1px solid rgba(245, 158, 11, 0.08)', alignItems: 'flex-start' }}>
              <span style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(245, 158, 11, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{Icons.percent('#d97706')}</span>
              <div>
                <strong style={{ color: '#b45309', fontSize: 14 }}>High Non-Essential Spending</strong>
                <p className="muted" style={{ margin: '4px 0 0', fontSize: 13 }}>{summary.discRatio.toFixed(0)}% of your expenses are in Shopping, Travel, Entertainment & Dining. Use the What-If sliders to plan cuts.</p>
              </div>
            </div>
          )}
          {summary.score >= 70 && (
            <div style={{ display: 'flex', gap: 14, padding: '14px 18px', background: 'rgba(5, 150, 105, 0.04)', borderRadius: 12, border: '1px solid rgba(5, 150, 105, 0.08)', alignItems: 'flex-start' }}>
              <span style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(5, 150, 105, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{Icons.shield('#059669')}</span>
              <div>
                <strong style={{ color: '#059669', fontSize: 14 }}>Great Financial Discipline</strong>
                <p className="muted" style={{ margin: '4px 0 0', fontSize: 13 }}>Your discipline score of {Math.round(summary.score)} shows excellent money management. Keep it up!</p>
              </div>
            </div>
          )}
          <div style={{ display: 'flex', gap: 14, padding: '14px 18px', background: 'rgba(124, 58, 237, 0.04)', borderRadius: 12, border: '1px solid rgba(124, 58, 237, 0.08)', alignItems: 'flex-start' }}>
            <span style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(124, 58, 237, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{Icons.trendUp('#7c3aed')}</span>
            <div>
              <strong style={{ color: '#7c3aed', fontSize: 14 }}>Top Spending: {summary.topCategories?.[0]?.[0]}</strong>
              <p className="muted" style={{ margin: '4px 0 0', fontSize: 13 }}>₹{Math.round(summary.topCategories?.[0]?.[1] || 0).toLocaleString('en-IN')} spent in this category. Review if this aligns with your priorities.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
