import { useEffect, useMemo, useState } from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title, PointElement, LineElement, Filler } from 'chart.js';
import { Doughnut, Bar, Line } from 'react-chartjs-2';
import { getTransactions } from '../services/transactionService';
import { computeDisciplineScore, summarizeTransactions } from '../utils/finance';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title, PointElement, LineElement, Filler);

export default function DashboardPage() {
  const [allItems, setAllItems] = useState([]);
  const [summary, setSummary] = useState({
    income: 0,
    expense: 0,
    score: 0,
    saveRatio: 0,
  });
  const [recent, setRecent] = useState([]);
  const [topCats, setTopCats] = useState([]);
  const [compareMonths, setCompareMonths] = useState(6);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const items = await getTransactions();
        setAllItems(items);
        setRecent(items.slice(0, 6));
        const agg = summarizeTransactions(items);
        const scoreRes = computeDisciplineScore(agg);
        const sortedCats = Object.entries(agg.catSpend)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5);
        setTopCats(sortedCats);
        setSummary({
          income: agg.income,
          expense: agg.expense,
          score: Math.round(scoreRes.score),
          saveRatio: scoreRes.saveRatio,
        });
      } catch (e) {
        setError('Could not load dashboard data. Add a few transactions in Transactions page.');
      }
    })();
  }, []);

  const hasData = summary.income > 0 || summary.expense > 0;
  const net = summary.income - summary.expense;
  
  const monthlySeries = useMemo(() => {
    const byMonth = {};
    allItems.forEach((t) => {
      const d = new Date(t.date);
      if (Number.isNaN(d.valueOf())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!byMonth[key]) byMonth[key] = { income: 0, expense: 0 };
      if (t.type === 'income') byMonth[key].income += Number(t.amount) || 0;
      else byMonth[key].expense += Number(t.amount) || 0;
    });
    return Object.entries(byMonth).sort((a, b) => a[0].localeCompare(b[0]));
  }, [allItems]);

  const chartData = useMemo(() => {
    const sliced = monthlySeries.slice(-compareMonths);
    return {
      labels: sliced.map(([k]) => k.slice(5)),
      datasets: [
        {
          label: 'Income',
          data: sliced.map(([, v]) => v.income),
          backgroundColor: 'rgba(6, 182, 212, 0.9)',
          borderColor: '#06b6d4',
          borderWidth: 2,
          borderRadius: 8,
        },
        {
          label: 'Expense',
          data: sliced.map(([, v]) => v.expense),
          backgroundColor: 'rgba(139, 92, 246, 0.9)',
          borderColor: '#8b5cf6',
          borderWidth: 2,
          borderRadius: 8,
        },
      ],
    };
  }, [monthlySeries, compareMonths]);

  const trendData = useMemo(() => {
    const sliced = monthlySeries.slice(-compareMonths);
    const savings = sliced.map(([, v]) => v.income - v.expense);
    return {
      labels: sliced.map(([k]) => k.slice(5)),
      datasets: [
        {
          label: 'Net Savings',
          data: savings,
          borderColor: '#10b981',
          backgroundColor: 'rgba(16, 185, 129, 0.15)',
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#10b981',
          pointBorderColor: '#fff',
          pointBorderWidth: 2,
          pointRadius: 5,
        },
      ],
    };
  }, [monthlySeries, compareMonths]);

  const doughnutData = useMemo(() => ({
    labels: topCats.map(([cat]) => cat),
    datasets: [{
      data: topCats.map(([, amt]) => amt),
      backgroundColor: [
        'rgba(6, 182, 212, 0.9)',
        'rgba(139, 92, 246, 0.9)',
        'rgba(16, 185, 129, 0.9)',
        'rgba(236, 72, 153, 0.9)',
        'rgba(245, 158, 11, 0.9)',
      ],
      borderColor: '#fff',
      borderWidth: 3,
    }],
  }), [topCats]);

  const chartOptions = {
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
    scales: {
      y: {
        beginAtZero: true,
        grid: { color: 'rgba(0,0,0,0.05)' },
        ticks: { font: { family: 'Inter', size: 11 } },
      },
      x: {
        grid: { display: false },
        ticks: { font: { family: 'Inter', size: 11 } },
      },
    },
  };

  return (
    <section>
      <h2 className="page-title">Dashboard</h2>
      {error ? <p className="error">{error}</p> : null}
      
      <div className="card-grid">
        <article className="card">
          <div className="card-icon card-icon-green">💰</div>
          <h3>Total Income</h3>
          <strong className="kpi-positive">₹{Math.round(summary.income).toLocaleString('en-IN')}</strong>
        </article>
        <article className="card">
          <div className="card-icon card-icon-purple">💳</div>
          <h3>Total Expense</h3>
          <strong>₹{Math.round(summary.expense).toLocaleString('en-IN')}</strong>
        </article>
        <article className="card">
          <div className="card-icon card-icon-gold">📈</div>
          <h3>Net Savings</h3>
          <strong className={net >= 0 ? 'kpi-positive' : 'kpi-negative'}>
            ₹{Math.round(net).toLocaleString('en-IN')}
          </strong>
        </article>
        <article className="card">
          <div className="card-icon card-icon-blue">🎯</div>
          <h3>Discipline Score</h3>
          <strong>{summary.score}/100</strong>
        </article>
      </div>

      <div className="stat">
        <div className="stat-header">
          <span className="stat-title">Savings Rate</span>
          <span className={`badge ${summary.saveRatio >= 20 ? 'badge-success' : 'badge-warning'}`}>
            {summary.saveRatio.toFixed(1)}%
          </span>
        </div>
        <div className="progress-bar">
          <div 
            className={`progress-fill ${summary.saveRatio >= 20 ? 'progress-success' : 'progress-warning'}`}
            style={{ width: `${Math.min(100, Math.max(0, summary.saveRatio * 2))}%` }}
          />
        </div>
      </div>

      {hasData && (
        <>
          <div className="chart-container">
            <div className="stat-header">
              <span className="chart-title">📊 Income vs Expense Comparison</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span className="muted" style={{ fontSize: 12 }}>Months: {compareMonths}</span>
                <input
                  type="range"
                  min="3"
                  max="12"
                  value={compareMonths}
                  onChange={(e) => setCompareMonths(Number(e.target.value))}
                  style={{ width: 100 }}
                />
              </div>
            </div>
            <div style={{ height: 280 }}>
              <Bar data={chartData} options={chartOptions} />
            </div>
          </div>

          <div className="card-grid" style={{ marginTop: 16 }}>
            <div className="chart-container">
              <span className="chart-title">📈 Savings Trend</span>
              <div style={{ height: 220 }}>
                <Line data={trendData} options={{ ...chartOptions, plugins: { ...chartOptions.plugins, legend: { display: false } } }} />
              </div>
            </div>
            <div className="chart-container">
              <span className="chart-title">🍩 Spending by Category</span>
              <div style={{ height: 220 }}>
                <Doughnut 
                  data={doughnutData} 
                  options={{ 
                    responsive: true, 
                    maintainAspectRatio: false,
                    plugins: { 
                      legend: { 
                        position: 'right',
                        labels: { 
                          padding: 12, 
                          usePointStyle: true,
                          font: { family: 'Inter', size: 11 },
                        } 
                      } 
                    } 
                  }} 
                />
              </div>
            </div>
          </div>
        </>
      )}

      {!hasData ? (
        <div className="stat" style={{ marginTop: 16, textAlign: 'center', padding: 40 }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>📊</div>
          <strong style={{ fontSize: 18, color: '#1e1b4b' }}>No financial data yet</strong>
          <p className="muted" style={{ marginTop: 8, maxWidth: 400, margin: '8px auto 0' }}>
            Go to <strong>Transactions</strong> and add or upload transactions to see beautiful charts, insights, and behaviour analysis.
          </p>
        </div>
      ) : (
        <div className="card-grid" style={{ marginTop: 16 }}>
          <article className="card">
            <h3>🏆 Top Spending Categories</h3>
            {topCats.map(([cat, amt], i) => (
              <div key={cat} style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 12 }}>
                <span className="badge badge-purple" style={{ minWidth: 24, justifyContent: 'center' }}>{i + 1}</span>
                <span style={{ flex: 1, fontWeight: 500 }}>{cat}</span>
                <strong>₹{Math.round(amt).toLocaleString('en-IN')}</strong>
              </div>
            ))}
          </article>
          <article className="card">
            <h3>🕐 Recent Transactions</h3>
            {recent.map((t) => (
              <div key={t._id || `${t.date}-${t.desc}`} style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10 }}>
                <span style={{ flex: 1, fontSize: 13 }}>
                  <span style={{ fontWeight: 500 }}>{t.desc}</span>
                  <span className="muted" style={{ marginLeft: 6, fontSize: 11 }}>{t.cat}</span>
                </span>
                <strong className={t.type === 'income' ? 'kpi-positive' : 'kpi-negative'} style={{ fontSize: 13 }}>
                  {t.type === 'income' ? '+' : '-'}₹{Math.round(t.amount).toLocaleString('en-IN')}
                </strong>
              </div>
            ))}
          </article>
        </div>
      )}
    </section>
  );
}
