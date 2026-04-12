import { useEffect, useState, useMemo } from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, RadialLinearScale, PointElement, LineElement, Filler, BarElement, CategoryScale, LinearScale } from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';
import { getTransactions } from '../services/transactionService';
import { computeDisciplineScore, summarizeTransactions, BUDGETS } from '../utils/finance';

ChartJS.register(ArcElement, Tooltip, Legend, RadialLinearScale, PointElement, LineElement, Filler, BarElement, CategoryScale, LinearScale);

// Category icons for the simulator
const categoryIcons = {
  'Food & Dining': '🍽️',
  'Shopping': '🛍️',
  'Travel': '✈️',
  'Utilities': '⚡',
  'Entertainment': '🎬',
  'Healthcare': '🏥',
  'Education': '📚',
  'Other': '📦',
};

export default function BehaviourPage() {
  const [metrics, setMetrics] = useState(null);
  const [allItems, setAllItems] = useState([]);
  const [activeTab, setActiveTab] = useState('analysis'); // 'analysis' or 'simulator'
  
  // What-If Simulator state
  const [categoryAdjustments, setCategoryAdjustments] = useState({});
  const [months, setMonths] = useState(1);

  useEffect(() => {
    (async () => {
      try {
        const txs = await getTransactions();
        setAllItems(txs);
        const agg = summarizeTransactions(txs);
        const score = computeDisciplineScore(agg);
        setMetrics({
          income: agg.income,
          expense: agg.expense,
          discretionary: agg.discretionary,
          essential: agg.expense - agg.discretionary,
          catSpend: agg.catSpend,
          months: agg.months || 1,
          ...score,
        });
        setMonths(agg.months || 1);
        
        // Initialize adjustments to 0% for each category
        const initialAdjustments = {};
        Object.keys(agg.catSpend).forEach(cat => {
          initialAdjustments[cat] = 0;
        });
        setCategoryAdjustments(initialAdjustments);
      } catch {
        setMetrics(null);
      }
    })();
  }, []);

  // Calculate simulated metrics based on adjustments
  const simulatedMetrics = useMemo(() => {
    if (!metrics) return null;
    
    let newExpense = 0;
    let newDiscretionary = 0;
    const newCatSpend = {};
    const discretionaryCategories = new Set(['Shopping', 'Travel', 'Entertainment', 'Food & Dining']);
    
    Object.entries(metrics.catSpend).forEach(([cat, amount]) => {
      const adjustment = categoryAdjustments[cat] || 0;
      const adjustedAmount = amount * (1 + adjustment / 100);
      newCatSpend[cat] = adjustedAmount;
      newExpense += adjustedAmount;
      if (discretionaryCategories.has(cat)) {
        newDiscretionary += adjustedAmount;
      }
    });
    
    const newSavings = metrics.income - newExpense;
    const newSaveRatio = metrics.income > 0 ? (newSavings / metrics.income) * 100 : 0;
    const newDiscRatio = newExpense > 0 ? (newDiscretionary / newExpense) * 100 : 0;
    
    // Recalculate score
    let newScore = 100;
    Object.entries(newCatSpend).forEach(([cat, total]) => {
      const budget = BUDGETS[cat];
      if (!budget) return;
      if (total / months > budget) newScore -= 8;
    });
    
    if (newSaveRatio < 0) newScore -= 25;
    else if (newSaveRatio < 10) newScore -= 20;
    else if (newSaveRatio < 20) newScore -= 10;
    else if (newSaveRatio > 20 && newSaveRatio <= 30) newScore += 5;
    else if (newSaveRatio > 30 && newSaveRatio <= 50) newScore += 10;
    else if (newSaveRatio > 50) newScore += 15;
    
    if (newDiscRatio > 70) newScore -= 10;
    else if (newDiscRatio > 50) newScore -= 15;
    
    newScore = Math.max(0, Math.min(100, newScore));
    
    return {
      expense: newExpense,
      savings: newSavings,
      saveRatio: newSaveRatio,
      discRatio: newDiscRatio,
      score: newScore,
      catSpend: newCatSpend,
    };
  }, [metrics, categoryAdjustments, months]);

  // Calculate the difference from current state
  const differences = useMemo(() => {
    if (!metrics || !simulatedMetrics) return null;
    return {
      expense: simulatedMetrics.expense - metrics.expense,
      savings: simulatedMetrics.savings - (metrics.income - metrics.expense),
      saveRatio: simulatedMetrics.saveRatio - metrics.saveRatio,
      score: simulatedMetrics.score - metrics.score,
    };
  }, [metrics, simulatedMetrics]);

  // Comparison chart data
  const comparisonChartData = useMemo(() => {
    if (!metrics || !simulatedMetrics) return null;
    const categories = Object.keys(metrics.catSpend).slice(0, 6);
    return {
      labels: categories,
      datasets: [
        {
          label: 'Current',
          data: categories.map(cat => Math.round((metrics.catSpend[cat] || 0) / months)),
          backgroundColor: 'rgba(6, 182, 212, 0.7)',
          borderRadius: 6,
        },
        {
          label: 'Projected',
          data: categories.map(cat => Math.round((simulatedMetrics.catSpend[cat] || 0) / months)),
          backgroundColor: 'rgba(139, 92, 246, 0.7)',
          borderRadius: 6,
        },
      ],
    };
  }, [metrics, simulatedMetrics, months]);

  const scoreGaugeData = useMemo(() => {
    if (!metrics) return null;
    const score = Math.round(metrics.score);
    return {
      labels: ['Score', 'Remaining'],
      datasets: [{
        data: [score, 100 - score],
        backgroundColor: [
          score >= 80 ? 'rgba(16, 185, 129, 0.9)' : score >= 60 ? 'rgba(6, 182, 212, 0.9)' : score >= 40 ? 'rgba(245, 158, 11, 0.9)' : 'rgba(239, 68, 68, 0.9)',
          'rgba(241, 245, 249, 0.8)',
        ],
        borderWidth: 0,
        cutout: '75%',
        circumference: 270,
        rotation: 225,
      }],
    };
  }, [metrics]);

  const spendingBreakdownData = useMemo(() => {
    if (!metrics) return null;
    return {
      labels: ['Essential', 'Discretionary', 'Savings'],
      datasets: [{
        data: [
          metrics.essential,
          metrics.discretionary,
          Math.max(0, metrics.income - metrics.expense),
        ],
        backgroundColor: [
          'rgba(6, 182, 212, 0.9)',
          'rgba(139, 92, 246, 0.9)',
          'rgba(16, 185, 129, 0.9)',
        ],
        borderColor: '#fff',
        borderWidth: 3,
      }],
    };
  }, [metrics]);

  if (!metrics) {
    return (
      <section>
        <h2 className="page-title">Behaviour Analysis</h2>
        <div className="stat" style={{ textAlign: 'center', padding: 60 }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>📊</div>
          <p className="muted">Loading behaviour analysis...</p>
        </div>
      </section>
    );
  }

  const grade = metrics.score >= 80 ? 'A' : metrics.score >= 60 ? 'B' : metrics.score >= 40 ? 'C' : 'D';
  const gradeColor = grade === 'A' ? '#059669' : grade === 'B' ? '#b8860b' : grade === 'C' ? '#f59e0b' : '#dc2626';
  
  const scoreItems = [
    { name: 'Savings Score', value: Math.max(0, Math.round(metrics.saveRatio)), icon: '💰', desc: 'Based on your savings rate' },
    { name: 'Discretion Control', value: Math.max(0, 100 - Math.round(metrics.discRatio)), icon: '🎮', desc: 'How well you control non-essentials' },
    { name: 'Overall Discipline', value: Math.round(metrics.score), icon: '🎯', desc: 'Combined financial health' },
  ];

  // Reset all adjustments
  const resetSimulator = () => {
    const reset = {};
    Object.keys(metrics.catSpend).forEach(cat => {
      reset[cat] = 0;
    });
    setCategoryAdjustments(reset);
  };

  return (
    <section>
      <h2 className="page-title">Behaviour Analysis</h2>
      
      {/* Tab Navigation */}
      <div className="behaviour-tabs">
        <button 
          className={`behaviour-tab ${activeTab === 'analysis' ? 'active' : ''}`}
          onClick={() => setActiveTab('analysis')}
        >
          📊 Analysis
        </button>
        <button 
          className={`behaviour-tab ${activeTab === 'simulator' ? 'active' : ''}`}
          onClick={() => setActiveTab('simulator')}
        >
          🔮 What-If Simulator
        </button>
      </div>

      {activeTab === 'analysis' ? (
        <>
          {/* Original Analysis Content */}
          <div className="card-grid">
        <article className="card" style={{ textAlign: 'center', position: 'relative' }}>
          <div style={{ position: 'relative', width: 180, height: 140, margin: '0 auto' }}>
            {scoreGaugeData && (
              <Doughnut
                data={scoreGaugeData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false }, tooltip: { enabled: false } },
                }}
              />
            )}
            <div style={{ position: 'absolute', bottom: 10, left: '50%', transform: 'translateX(-50%)', textAlign: 'center' }}>
              <div style={{ fontSize: 36, fontWeight: 700, color: '#1e1b4b' }}>{Math.round(metrics.score)}</div>
              <div style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase' }}>Score</div>
            </div>
          </div>
          <h3 style={{ marginTop: 12 }}>Discipline Score</h3>
        </article>
        
        <article className="card" style={{ textAlign: 'center' }}>
          <div style={{ 
            width: 80, 
            height: 80, 
            borderRadius: '50%', 
            background: `linear-gradient(135deg, ${gradeColor}20, ${gradeColor}40)`,
            border: `3px solid ${gradeColor}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 12px',
            fontSize: 42,
            fontWeight: 700,
            color: gradeColor,
          }}>
            {grade}
          </div>
          <h3>Your Grade</h3>
          <p className="muted" style={{ fontSize: 12, marginTop: 8 }}>
            {grade === 'A' ? 'Excellent financial health!' : 
             grade === 'B' ? 'Good discipline, room for improvement' :
             grade === 'C' ? 'Fair - consider reviewing habits' : 'Needs attention'}
          </p>
        </article>
        
        <article className="card">
          <div className="card-icon card-icon-green">💰</div>
          <h3>Savings Rate</h3>
          <strong className={metrics.saveRatio >= 20 ? 'kpi-positive' : 'kpi-negative'}>
            {metrics.saveRatio.toFixed(1)}%
          </strong>
          <p className="muted" style={{ fontSize: 11, marginTop: 6 }}>
            Target: 20%+
          </p>
        </article>
        
        <article className="card">
          <div className="card-icon card-icon-purple">🎮</div>
          <h3>Discretionary Ratio</h3>
          <strong>{metrics.discRatio.toFixed(1)}%</strong>
          <p className="muted" style={{ fontSize: 11, marginTop: 6 }}>
            {metrics.discRatio > 40 ? 'Above recommended' : 'Within healthy range'}
          </p>
        </article>
      </div>

      <div className="card-grid" style={{ marginTop: 16 }}>
        <div className="chart-container">
          <span className="chart-title">💳 Money Allocation</span>
          <div style={{ height: 240 }}>
            {spendingBreakdownData && (
              <Doughnut
                data={spendingBreakdownData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      position: 'bottom',
                      labels: {
                        padding: 16,
                        usePointStyle: true,
                        font: { family: 'Inter', size: 12 },
                      },
                    },
                  },
                }}
              />
            )}
          </div>
        </div>
        
        <div className="stat" style={{ marginTop: 0 }}>
          <span className="stat-title">📈 Score Breakdown</span>
          <div style={{ marginTop: 16 }}>
            {scoreItems.map((s, i) => (
              <div key={s.name} style={{ marginBottom: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 18 }}>{s.icon}</span>
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#1e1b4b' }}>{s.name}</span>
                  </div>
                  <span style={{ 
                    fontSize: 14, 
                    fontWeight: 700,
                    color: s.value >= 75 ? '#059669' : s.value >= 50 ? '#b8860b' : '#dc2626',
                  }}>
                    {s.value}%
                  </span>
                </div>
                <div className="progress-bar">
                  <div
                    className={`progress-fill ${s.value >= 75 ? 'progress-success' : s.value >= 50 ? 'progress-warning' : 'progress-danger'}`}
                    style={{ width: `${Math.min(100, Math.max(0, s.value))}%` }}
                  />
                </div>
                <p className="muted" style={{ fontSize: 11, marginTop: 4 }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="stat" style={{ marginTop: 16 }}>
        <span className="stat-title">🏆 Behaviour Insights</span>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16, marginTop: 16 }}>
          <div style={{ 
            padding: 16, 
            background: metrics.saveRatio >= 20 ? 'rgba(5, 150, 105, 0.05)' : 'rgba(220, 38, 38, 0.05)',
            borderRadius: 14,
            border: `1px solid ${metrics.saveRatio >= 20 ? 'rgba(5, 150, 105, 0.15)' : 'rgba(220, 38, 38, 0.15)'}`,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <span style={{ fontSize: 24 }}>{metrics.saveRatio >= 20 ? '✅' : '⚠️'}</span>
              <strong style={{ color: metrics.saveRatio >= 20 ? '#059669' : '#dc2626' }}>
                {metrics.saveRatio >= 20 ? 'Healthy Savings' : 'Low Savings Rate'}
              </strong>
            </div>
            <p className="muted" style={{ fontSize: 13, lineHeight: 1.5 }}>
              {metrics.saveRatio >= 20 
                ? `You're saving ${metrics.saveRatio.toFixed(1)}% of your income - great job! This habit will build wealth over time.`
                : `Your savings rate of ${metrics.saveRatio.toFixed(1)}% is below the recommended 20%. Consider reducing discretionary spending.`
              }
            </p>
          </div>
          
          <div style={{ 
            padding: 16, 
            background: metrics.discRatio <= 40 ? 'rgba(5, 150, 105, 0.05)' : 'rgba(245, 158, 11, 0.05)',
            borderRadius: 14,
            border: `1px solid ${metrics.discRatio <= 40 ? 'rgba(5, 150, 105, 0.15)' : 'rgba(245, 158, 11, 0.15)'}`,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <span style={{ fontSize: 24 }}>{metrics.discRatio <= 40 ? '🎯' : '🎮'}</span>
              <strong style={{ color: metrics.discRatio <= 40 ? '#059669' : '#b45309' }}>
                {metrics.discRatio <= 40 ? 'Good Spending Control' : 'High Discretionary Spending'}
              </strong>
            </div>
            <p className="muted" style={{ fontSize: 13, lineHeight: 1.5 }}>
              {metrics.discRatio <= 40 
                ? `Only ${metrics.discRatio.toFixed(1)}% of your spending is discretionary - you prioritize essentials well.`
                : `${metrics.discRatio.toFixed(1)}% discretionary spending is above ideal. Review entertainment, dining, and shopping habits.`
              }
            </p>
          </div>
        </div>
      </div>
        </>
      ) : (
        /* What-If Simulator Tab */
        <>
          <div className="stat" style={{ marginBottom: 16 }}>
            <div className="stat-header">
              <span className="stat-title">🔮 What-If Simulator</span>
              <button className="btn btn-secondary" onClick={resetSimulator} style={{ padding: '8px 16px', fontSize: 13 }}>
                🔄 Reset All
              </button>
            </div>
            <p className="muted" style={{ marginTop: 8, marginBottom: 0 }}>
              Adjust category spending with sliders to see how changes affect your financial health score and savings.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            {/* Category Sliders */}
            <div className="stat" style={{ marginTop: 0 }}>
              <span className="stat-title">📊 Adjust Spending by Category</span>
              <p className="muted" style={{ fontSize: 12, marginTop: 4, marginBottom: 16 }}>
                Move sliders left to reduce (-50%) or right to increase (+50%) spending
              </p>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                {Object.entries(metrics.catSpend)
                  .sort((a, b) => b[1] - a[1])
                  .slice(0, 8)
                  .map(([cat, amount]) => {
                    const monthlyAmount = Math.round(amount / months);
                    const adjustment = categoryAdjustments[cat] || 0;
                    const adjustedAmount = Math.round(monthlyAmount * (1 + adjustment / 100));
                    const diff = adjustedAmount - monthlyAmount;
                    
                    return (
                      <div key={cat}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ fontSize: 18 }}>{categoryIcons[cat] || '💳'}</span>
                            <span style={{ fontSize: 13, fontWeight: 600 }}>{cat}</span>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <span style={{ 
                              fontSize: 13, 
                              fontWeight: 600,
                              color: adjustment < 0 ? '#059669' : adjustment > 0 ? '#dc2626' : 'var(--text)'
                            }}>
                              ₹{adjustedAmount.toLocaleString('en-IN')}/mo
                            </span>
                            {diff !== 0 && (
                              <span style={{ 
                                fontSize: 11, 
                                marginLeft: 6,
                                color: diff < 0 ? '#059669' : '#dc2626'
                              }}>
                                ({diff > 0 ? '+' : ''}{diff.toLocaleString('en-IN')})
                              </span>
                            )}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span style={{ fontSize: 11, color: 'var(--muted)', minWidth: 35 }}>-50%</span>
                          <input
                            type="range"
                            min="-50"
                            max="50"
                            value={adjustment}
                            onChange={(e) => setCategoryAdjustments(prev => ({
                              ...prev,
                              [cat]: Number(e.target.value)
                            }))}
                            style={{ flex: 1 }}
                          />
                          <span style={{ fontSize: 11, color: 'var(--muted)', minWidth: 35 }}>+50%</span>
                        </div>
                        <div style={{ 
                          textAlign: 'center', 
                          fontSize: 12, 
                          fontWeight: 600,
                          color: adjustment === 0 ? 'var(--muted)' : adjustment < 0 ? '#059669' : '#dc2626',
                          marginTop: 4
                        }}>
                          {adjustment === 0 ? 'No change' : `${adjustment > 0 ? '+' : ''}${adjustment}%`}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* Results Panel */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Score Comparison */}
              <div className="stat" style={{ marginTop: 0 }}>
                <span className="stat-title">📈 Projected Impact</span>
                
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12, marginTop: 16 }}>
                  <div className="metric-tile">
                    <div className="metric-value" style={{ 
                      color: differences?.score >= 0 ? '#059669' : '#dc2626',
                      fontSize: 28 
                    }}>
                      {simulatedMetrics ? Math.round(simulatedMetrics.score) : 0}
                    </div>
                    <div className="metric-label">New Score</div>
                    {differences && differences.score !== 0 && (
                      <div style={{ 
                        fontSize: 12, 
                        color: differences.score >= 0 ? '#059669' : '#dc2626',
                        marginTop: 4 
                      }}>
                        {differences.score > 0 ? '+' : ''}{Math.round(differences.score)} pts
                      </div>
                    )}
                  </div>
                  
                  <div className="metric-tile">
                    <div className="metric-value" style={{ 
                      color: differences?.saveRatio >= 0 ? '#059669' : '#dc2626',
                      fontSize: 28 
                    }}>
                      {simulatedMetrics ? simulatedMetrics.saveRatio.toFixed(1) : 0}%
                    </div>
                    <div className="metric-label">Savings Rate</div>
                    {differences && Math.abs(differences.saveRatio) > 0.1 && (
                      <div style={{ 
                        fontSize: 12, 
                        color: differences.saveRatio >= 0 ? '#059669' : '#dc2626',
                        marginTop: 4 
                      }}>
                        {differences.saveRatio > 0 ? '+' : ''}{differences.saveRatio.toFixed(1)}%
                      </div>
                    )}
                  </div>
                  
                  <div className="metric-tile">
                    <div className="metric-value" style={{ 
                      color: differences?.savings >= 0 ? '#059669' : '#dc2626',
                      fontSize: 22 
                    }}>
                      ₹{simulatedMetrics ? Math.round(simulatedMetrics.savings / months).toLocaleString('en-IN') : 0}
                    </div>
                    <div className="metric-label">Monthly Savings</div>
                    {differences && Math.abs(differences.savings) > 100 && (
                      <div style={{ 
                        fontSize: 12, 
                        color: differences.savings >= 0 ? '#059669' : '#dc2626',
                        marginTop: 4 
                      }}>
                        {differences.savings > 0 ? '+' : ''}₹{Math.round(differences.savings / months).toLocaleString('en-IN')}
                      </div>
                    )}
                  </div>
                  
                  <div className="metric-tile">
                    <div className="metric-value" style={{ fontSize: 22 }}>
                      ₹{simulatedMetrics ? Math.round(simulatedMetrics.expense / months).toLocaleString('en-IN') : 0}
                    </div>
                    <div className="metric-label">Monthly Expense</div>
                    {differences && Math.abs(differences.expense) > 100 && (
                      <div style={{ 
                        fontSize: 12, 
                        color: differences.expense <= 0 ? '#059669' : '#dc2626',
                        marginTop: 4 
                      }}>
                        {differences.expense > 0 ? '+' : ''}₹{Math.round(differences.expense / months).toLocaleString('en-IN')}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Comparison Chart */}
              <div className="chart-container" style={{ marginTop: 0 }}>
                <span className="chart-title">📊 Current vs Projected Spending</span>
                <div style={{ height: 220 }}>
                  {comparisonChartData && (
                    <Bar
                      data={comparisonChartData}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        indexAxis: 'y',
                        plugins: {
                          legend: {
                            position: 'bottom',
                            labels: { padding: 12, usePointStyle: true, font: { size: 11 } },
                          },
                        },
                        scales: {
                          x: { grid: { color: 'rgba(0,0,0,0.05)' } },
                          y: { grid: { display: false } },
                        },
                      }}
                    />
                  )}
                </div>
              </div>

              {/* Insights */}
              <div className="stat" style={{ marginTop: 0, background: 'linear-gradient(135deg, var(--primary-light) 0%, var(--accent-light) 100%)', border: '1px solid var(--primary)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                  <span style={{ fontSize: 24 }}>💡</span>
                  <span className="stat-title">Simulation Insight</span>
                </div>
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: 'var(--text-secondary)' }}>
                  {differences && differences.savings > 0 
                    ? `These changes would save you ₹${Math.round(differences.savings / months).toLocaleString('en-IN')} more per month. Over a year, that's ₹${Math.round(differences.savings * 12 / months).toLocaleString('en-IN')} in additional savings!`
                    : differences && differences.savings < 0
                    ? `⚠️ These changes would reduce your savings by ₹${Math.abs(Math.round(differences.savings / months)).toLocaleString('en-IN')}/month. Consider adjusting.`
                    : 'Adjust the sliders above to simulate spending changes and see their impact on your finances.'
                  }
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
