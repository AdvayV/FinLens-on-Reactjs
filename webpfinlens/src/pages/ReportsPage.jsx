import { useEffect, useState, useMemo } from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title, PointElement, LineElement, Filler } from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { getLoans } from '../services/loanService';
import { getTransactions } from '../services/transactionService';
import { computeDisciplineScore, summarizeTransactions } from '../utils/finance';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title, PointElement, LineElement, Filler);

export default function ReportsPage() {
  const [data, setData] = useState({
    txCount: 0,
    loanCount: 0,
    income: 0,
    expense: 0,
    score: 0,
    allTransactions: [],
  });
  const [timeRange, setTimeRange] = useState('6m');

  useEffect(() => {
    (async () => {
      try {
        const [txs, loans] = await Promise.all([getTransactions(), getLoans()]);
        const agg = summarizeTransactions(txs);
        const score = computeDisciplineScore(agg);
        setData({
          txCount: txs.length,
          loanCount: loans.length,
          income: agg.income,
          expense: agg.expense,
          score: score.score,
          allTransactions: txs,
        });
      } catch {
        // keep defaults
      }
    })();
  }, []);

  const timeSeriesData = useMemo(() => {
    const byMonth = {};
    data.allTransactions.forEach((tx) => {
      const d = new Date(tx.date);
      if (Number.isNaN(d.valueOf())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!byMonth[key]) byMonth[key] = { income: 0, expense: 0, count: 0 };
      if (tx.type === 'income') byMonth[key].income += Number(tx.amount) || 0;
      else byMonth[key].expense += Number(tx.amount) || 0;
      byMonth[key].count++;
    });
    const sorted = Object.entries(byMonth).sort((a, b) => a[0].localeCompare(b[0]));
    const rangeMonths = timeRange === '3m' ? 3 : timeRange === '6m' ? 6 : 12;
    return sorted.slice(-rangeMonths);
  }, [data.allTransactions, timeRange]);

  const cashFlowChart = useMemo(() => ({
    labels: timeSeriesData.map(([k]) => k.slice(5)),
    datasets: [
      {
        label: 'Income',
        data: timeSeriesData.map(([, v]) => v.income),
        borderColor: '#06b6d4',
        backgroundColor: 'rgba(6, 182, 212, 0.1)',
        fill: true,
        tension: 0.4,
        pointRadius: 4,
        pointBackgroundColor: '#06b6d4',
      },
      {
        label: 'Expense',
        data: timeSeriesData.map(([, v]) => v.expense),
        borderColor: '#8b5cf6',
        backgroundColor: 'rgba(139, 92, 246, 0.1)',
        fill: true,
        tension: 0.4,
        pointRadius: 4,
        pointBackgroundColor: '#8b5cf6',
      },
    ],
  }), [timeSeriesData]);

  const savingsData = useMemo(() => ({
    labels: timeSeriesData.map(([k]) => k.slice(5)),
    datasets: [{
      label: 'Net Savings',
      data: timeSeriesData.map(([, v]) => v.income - v.expense),
      backgroundColor: timeSeriesData.map(([, v]) => v.income - v.expense >= 0 ? 'rgba(16, 185, 129, 0.8)' : 'rgba(239, 68, 68, 0.8)'),
      borderRadius: 6,
    }],
  }), [timeSeriesData]);

  const typeDistribution = useMemo(() => {
    const income = data.allTransactions.filter(t => t.type === 'income').length;
    const expense = data.allTransactions.filter(t => t.type === 'expense').length;
    return {
      labels: ['Income', 'Expense'],
      datasets: [{
        data: [income, expense],
        backgroundColor: ['rgba(6, 182, 212, 0.9)', 'rgba(139, 92, 246, 0.9)'],
        borderColor: '#fff',
        borderWidth: 3,
      }],
    };
  }, [data.allTransactions]);

  const avgTransactionPerMonth = useMemo(() => {
    if (timeSeriesData.length === 0) return 0;
    const total = timeSeriesData.reduce((sum, [, v]) => sum + v.count, 0);
    return Math.round(total / timeSeriesData.length);
  }, [timeSeriesData]);

  const savingsRate = data.income > 0 ? ((data.income - data.expense) / data.income * 100).toFixed(1) : 0;

  return (
    <section>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h2 className="page-title">Reports & Analytics</h2>
        <div style={{ display: 'flex', gap: 8, background: 'white', padding: 4, borderRadius: 10, border: '1px solid var(--border)' }}>
          {['3m', '6m', '12m'].map(range => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              style={{
                padding: '6px 14px',
                border: 'none',
                borderRadius: 8,
                background: timeRange === range ? 'var(--gradient-primary)' : 'transparent',
                color: timeRange === range ? 'white' : 'var(--text-secondary)',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
            >
              {range.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="card-grid" style={{ marginBottom: 20 }}>
        <article className="card" style={{ background: 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)', color: 'white', border: 'none' }}>
          <div style={{ fontSize: 28, marginBottom: 8 }}>💰</div>
          <h3 style={{ color: 'rgba(255,255,255,0.9)', marginBottom: 8 }}>Total Income</h3>
          <strong style={{ fontSize: 32, color: 'white' }}>₹{Math.round(data.income).toLocaleString('en-IN')}</strong>
        </article>
        <article className="card" style={{ background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)', color: 'white', border: 'none' }}>
          <div style={{ fontSize: 28, marginBottom: 8 }}>💸</div>
          <h3 style={{ color: 'rgba(255,255,255,0.9)', marginBottom: 8 }}>Total Expense</h3>
          <strong style={{ fontSize: 32, color: 'white' }}>₹{Math.round(data.expense).toLocaleString('en-IN')}</strong>
        </article>
        <article className="card" style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: 'white', border: 'none' }}>
          <div style={{ fontSize: 28, marginBottom: 8 }}>📊</div>
          <h3 style={{ color: 'rgba(255,255,255,0.9)', marginBottom: 8 }}>Savings Rate</h3>
          <strong style={{ fontSize: 32, color: 'white' }}>{savingsRate}%</strong>
        </article>
        <article className="card" style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', color: 'white', border: 'none' }}>
          <div style={{ fontSize: 28, marginBottom: 8 }}>🎯</div>
          <h3 style={{ color: 'rgba(255,255,255,0.9)', marginBottom: 8 }}>Discipline Score</h3>
          <strong style={{ fontSize: 32, color: 'white' }}>{Math.round(data.score)}/100</strong>
        </article>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20, marginBottom: 20 }}>
        <div className="chart-container">
          <span className="chart-title">📈 Cash Flow Trends</span>
          <div style={{ height: 300 }}>
            <Line
              data={cashFlowChart}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'top' } },
                scales: {
                  y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.05)' } },
                  x: { grid: { display: false } },
                },
              }}
            />
          </div>
        </div>
        <div className="chart-container">
          <span className="chart-title">🔢 Transaction Distribution</span>
          <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Doughnut
              data={typeDistribution}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom' } },
              }}
            />
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <div className="chart-container">
          <span className="chart-title">💵 Monthly Net Savings</span>
          <div style={{ height: 240 }}>
            <Bar
              data={savingsData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                  y: { grid: { color: 'rgba(0,0,0,0.05)' } },
                  x: { grid: { display: false } },
                },
              }}
            />
          </div>
        </div>
        <div className="stat" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <span className="stat-title">📋 Summary Metrics</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="metric-tile">
              <div className="metric-value">{data.txCount}</div>
              <div className="metric-label">Total Transactions</div>
            </div>
            <div className="metric-tile">
              <div className="metric-value">{data.loanCount}</div>
              <div className="metric-label">Loan Assessments</div>
            </div>
            <div className="metric-tile">
              <div className="metric-value">{avgTransactionPerMonth}</div>
              <div className="metric-label">Avg Tx/Month</div>
            </div>
            <div className="metric-tile">
              <div className="metric-value">₹{data.expense > 0 ? Math.round(data.expense / data.txCount).toLocaleString('en-IN') : 0}</div>
              <div className="metric-label">Avg Expense/Tx</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
