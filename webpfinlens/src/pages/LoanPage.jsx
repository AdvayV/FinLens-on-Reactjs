import { useEffect, useState } from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement } from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';
import { getTransactions } from '../services/transactionService';
import { createLoan } from '../services/loanService';
import {
  calculateLoanMetrics,
  computeDisciplineScore,
  summarizeTransactions,
} from '../utils/finance';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement);

export default function LoanPage() {
  const [income, setIncome] = useState(80000);
  const [amount, setAmount] = useState(400000);
  const [tenure, setTenure] = useState(24);
  const [credit, setCredit] = useState('avg');
  const [dependents, setDependents] = useState(2);
  const [discipline, setDiscipline] = useState(70);
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState('');
  const tenureOptions = [12, 24, 36, 48, 60];

  useEffect(() => {
    (async () => {
      try {
        const txs = await getTransactions();
        const agg = summarizeTransactions(txs);
        const score = computeDisciplineScore(agg);
        // Calculate monthly income by dividing total income by number of months
        const monthlyIncome = agg.months > 0 ? agg.income / agg.months : 80000;
        setIncome(Math.round(monthlyIncome || 80000));
        setDiscipline(score.score);
      } catch {
        // keep defaults
      }
    })();
  }, []);

  const evaluate = async () => {
    const adjustedIncome = Math.max(1, Number(income) - dependents * 2500);
    const metrics = calculateLoanMetrics({
      income: adjustedIncome,
      amount: Number(amount),
      tenure: Number(tenure),
      credit,
      disciplineScore: discipline,
    });
    setResult(metrics);
    try {
      await createLoan({
        income: Number(income),
        amount: Number(amount),
        tenure: Number(tenure),
        credit,
        dependents,
        disciplineScore: discipline,
      });
      setStatus('✓ Loan assessment saved successfully');
    } catch {
      setStatus('Loan assessed, but save failed.');
    }
  };

  const eligibilityFactors = result ? [
    { name: 'Income Adequacy', value: Math.min(100, Math.round((income / 150000) * 100)), icon: '💰' },
    { name: 'Savings Discipline', value: Math.min(100, Math.round(discipline)), icon: '📊' },
    { name: 'Behaviour Score', value: Math.min(100, Math.round(discipline)), icon: '🎯' },
    { name: 'EMI Affordability', value: Math.max(0, 100 - Math.round(result.foir)), icon: '💳' },
  ] : [];

  const tenureComparisonData = result ? {
    labels: tenureOptions.map(t => `${t}m`),
    datasets: [{
      label: 'EMI (₹)',
      data: tenureOptions.map(t => {
        const m = calculateLoanMetrics({
          income: Math.max(1, Number(income) - dependents * 2500),
          amount: Number(amount),
          tenure: t,
          credit,
          disciplineScore: discipline,
        });
        return Math.round(m.emi);
      }),
      backgroundColor: tenureOptions.map(t => t === tenure ? 'rgba(6, 182, 212, 0.9)' : 'rgba(6, 182, 212, 0.4)'),
      borderRadius: 8,
    }],
  } : null;

  return (
    <section>
      <h2 className="page-title">Loan Eligibility Simulator</h2>
      <p>Explore repayment scenarios using FinLens’s educational affordability model.</p>
      <div className="loan-grid">
        <article className="card loan-panel">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <span style={{ fontSize: 24 }}>🏦</span>
            <h3 style={{ margin: 0, fontSize: 16 }}>Loan Parameters</h3>
          </div>
          
          <div className="inline">
            <div className="field" style={{ flex: 1 }}>
              <label>Monthly Income</label>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#64748b' }}>₹</span>
                <input 
                  type="number" 
                  value={income} 
                  onChange={(e) => setIncome(Number(e.target.value) || 0)} 
                  style={{ paddingLeft: 28 }}
                />
              </div>
            </div>
            <div className="field" style={{ flex: 1 }}>
              <label>Existing EMI</label>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#64748b' }}>₹</span>
                <input value={Math.max(0, dependents * 2500)} readOnly style={{ paddingLeft: 28, background: '#f8fafc' }} />
              </div>
            </div>
          </div>
          
          <div className="inline">
            <div className="field" style={{ flex: 1 }}>
              <label>Employment Type</label>
              <select defaultValue="salaried">
                <option value="salaried">Salaried</option>
                <option value="self">Self-employed</option>
              </select>
            </div>
            <div className="field" style={{ flex: 1 }}>
              <label>Credit Score</label>
              <select value={credit} onChange={(e) => setCredit(e.target.value)}>
                <option value="good">Excellent (750+)</option>
                <option value="avg">Average (650-749)</option>
                <option value="poor">Poor (&lt;650)</option>
              </select>
            </div>
          </div>
          
          <div className="field">
            <label>Dependents</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {[0, 1, 2, 3, 4].map(n => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setDependents(n)}
                  className={dependents === n ? 'btn' : 'btn btn-secondary'}
                  style={{ flex: 1, padding: '10px 0' }}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          
          <div className="field" style={{ marginTop: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <label style={{ margin: 0 }}>Loan Amount</label>
              <span style={{ fontSize: 18, fontWeight: 700, color: '#7c3aed' }}>₹{Number(amount).toLocaleString('en-IN')}</span>
            </div>
            <input
              type="range"
              min="50000"
              max="5000000"
              step="10000"
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#64748b', marginTop: 4 }}>
              <span>₹50K</span>
              <span>₹25L</span>
              <span>₹50L</span>
            </div>
          </div>
          
          <div className="field">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <label style={{ margin: 0 }}>Tenure</label>
              <span style={{ fontSize: 18, fontWeight: 700, color: '#7c3aed' }}>{tenure} months</span>
            </div>
            <input
              type="range"
              min="6"
              max="120"
              value={tenure}
              onChange={(e) => setTenure(Number(e.target.value))}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#64748b', marginTop: 4 }}>
              <span>6 mo</span>
              <span>5 yrs</span>
              <span>10 yrs</span>
            </div>
          </div>
          
          <button className="btn btn-primary" onClick={evaluate} style={{ width: '100%', marginTop: 16, padding: '14px 18px' }}>
            🔍 Evaluate Eligibility
          </button>
          <p className="muted" style={{ marginTop: 10, fontSize: 11, textAlign: 'center' }}>
            Ethical assessment using behaviour score for fair, explainable results
          </p>
        </article>
        
        <article className="card loan-panel">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <span style={{ fontSize: 24 }}>📋</span>
            <h3 style={{ margin: 0, fontSize: 16 }}>Assessment Summary</h3>
          </div>
          
          {!result ? (
            <div style={{ textAlign: 'center', padding: '60px 20px' }}>
              <div style={{ fontSize: 64, marginBottom: 16 }}>🏦</div>
              <p style={{ fontSize: 16, fontWeight: 600, color: '#1e1b4b', marginBottom: 8 }}>Ready to Assess</p>
              <p className="muted" style={{ maxWidth: 280, margin: '0 auto' }}>
                Set your loan parameters and click "Evaluate Eligibility" to see your personalized assessment.
              </p>
            </div>
          ) : (
            <>
              {/* Verdict Card */}
              <div style={{
                padding: 20,
                borderRadius: 16,
                background: result.verdict === 'Eligible' 
                  ? 'linear-gradient(135deg, rgba(5, 150, 105, 0.08) 0%, rgba(16, 185, 129, 0.15) 100%)'
                  : 'linear-gradient(135deg, rgba(220, 38, 38, 0.08) 0%, rgba(239, 68, 68, 0.15) 100%)',
                border: `2px solid ${result.verdict === 'Eligible' ? 'rgba(5, 150, 105, 0.3)' : 'rgba(220, 38, 38, 0.3)'}`,
                textAlign: 'center',
                marginBottom: 16,
              }}>
                <div style={{ fontSize: 42, marginBottom: 8 }}>
                  {result.verdict === 'Eligible' ? '✅' : '⚠️'}
                </div>
                <div style={{ 
                  fontSize: 20, 
                  fontWeight: 700, 
                  color: result.verdict === 'Eligible' ? '#059669' : '#dc2626',
                  marginBottom: 4,
                }}>
                  {result.verdict === 'Eligible' ? 'Within affordability threshold' : 'Above affordability threshold'}
                </div>
                <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                  Based on income ₹{Number(income).toLocaleString('en-IN')} & discipline score {Math.round(discipline)}
                </p>
              </div>

              {/* Key Metrics */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, marginBottom: 16 }}>
                <div className="metric-tile">
                  <div className="metric-value" style={{ color: '#059669' }}>₹{Math.round(result.maxEligible).toLocaleString('en-IN')}</div>
                  <div className="metric-label">Max Eligible</div>
                </div>
                <div className="metric-tile">
                  <div className="metric-value" style={{ color: result.foir > 50 ? '#dc2626' : '#7c3aed' }}>{result.foir.toFixed(1)}%</div>
                  <div className="metric-label">FOIR</div>
                </div>
                <div className="metric-tile">
                  <div className="metric-value" style={{ color: '#b8860b' }}>{result.baseRate.toFixed(1)}%</div>
                  <div className="metric-label">Interest Rate</div>
                </div>
                <div className="metric-tile">
                  <div className="metric-value" style={{ color: '#2563eb' }}>₹{Math.round(result.emi).toLocaleString('en-IN')}</div>
                  <div className="metric-label">Monthly EMI</div>
                </div>
              </div>

              {/* Eligibility Factors */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#1e1b4b', marginBottom: 12 }}>
                  📊 Eligibility Factors
                </div>
                {eligibilityFactors.map((factor) => (
                  <div key={factor.name} style={{ marginBottom: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                        <span>{factor.icon}</span>
                        <span>{factor.name}</span>
                      </span>
                      <span style={{ 
                        fontSize: 12, 
                        fontWeight: 600,
                        color: factor.value >= 70 ? '#059669' : factor.value >= 50 ? '#b8860b' : '#dc2626',
                      }}>
                        {factor.value}%
                      </span>
                    </div>
                    <div className="progress-bar">
                      <div 
                        className={`progress-fill ${factor.value >= 70 ? 'progress-success' : factor.value >= 50 ? 'progress-warning' : 'progress-danger'}`}
                        style={{ width: `${factor.value}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* EMI Comparison Chart */}
              {tenureComparisonData && (
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#1e1b4b', marginBottom: 12 }}>
                    📈 EMI by Tenure
                  </div>
                  <div style={{ height: 140 }}>
                    <Bar
                      data={tenureComparisonData}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: { legend: { display: false } },
                        scales: {
                          y: { display: false },
                          x: { grid: { display: false } },
                        },
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Tenure Comparison Table */}
              <table>
                <thead>
                  <tr>
                    <th>Tenure</th>
                    <th>Rate</th>
                    <th>EMI</th>
                    <th>Total Interest</th>
                  </tr>
                </thead>
                <tbody>
                  {tenureOptions.map((t) => {
                    const m = calculateLoanMetrics({
                      income: Math.max(1, Number(income) - dependents * 2500),
                      amount: Number(amount),
                      tenure: t,
                      credit,
                      disciplineScore: discipline,
                    });
                    const totalInterest = (m.emi * t) - amount;
                    const isSelected = t === tenure;
                    return (
                      <tr key={t} style={{ background: isSelected ? 'rgba(124, 58, 237, 0.05)' : 'transparent' }}>
                        <td style={{ fontWeight: isSelected ? 600 : 400 }}>
                          {t} mo {isSelected && <span className="badge badge-purple" style={{ marginLeft: 4 }}>Selected</span>}
                        </td>
                        <td>{m.baseRate.toFixed(1)}%</td>
                        <td style={{ fontWeight: 600 }}>₹{Math.round(m.emi).toLocaleString('en-IN')}</td>
                        <td className={totalInterest > amount * 0.2 ? 'kpi-negative' : ''}>
                          ₹{Math.round(totalInterest).toLocaleString('en-IN')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </>
          )}
        </article>
      </div>
      {status && (
        <div className={status.includes('✓') ? 'ok' : 'muted'} style={{ marginTop: 12 }}>
          {status}
        </div>
      )}
    </section>
  );
}
