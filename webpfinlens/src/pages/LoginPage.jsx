import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/auth-context';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [registerForm, setRegisterForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirm: '',
  });
  const [busy, setBusy] = useState(false);
  const [authMode, setAuthMode] = useState('login');

  const onLogin = async (e) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    setOk('');
    setBusy(true);
    try {
      await login(loginForm);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setBusy(false);
    }
  };

  const onRegister = async (e) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    setOk('');
    if (registerForm.password !== registerForm.confirm) {
      setError('Passwords do not match');
      return;
    }
    if (registerForm.password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    setBusy(true);
    try {
      await register({
        firstName: registerForm.firstName,
        lastName: registerForm.lastName,
        email: registerForm.email,
        password: registerForm.password,
      });
      setOk('Account created successfully.');
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-box">
        <section className="auth-pane">
          <h2 className="auth-hero-text">
            Know your
            <br />
            <span className="accent">money,</span>
            <br />
            deeply.
          </h2>
          <p className="muted" style={{ maxWidth: 380, marginTop: 16, lineHeight: 1.6 }}>
            Behaviour-aware personal finance analytics with explainable loan eligibility and AI-powered insights.
          </p>
          <div className="auth-stat-grid">
            <div className="auth-stat">
              <strong>95%</strong>
              <div className="label">Transparency</div>
            </div>
            <div className="auth-stat">
              <strong>₹2.4L</strong>
              <div className="label">Avg Savings</div>
            </div>
            <div className="auth-stat">
              <strong>14+</strong>
              <div className="label">Signals</div>
            </div>
          </div>
          <div style={{ marginTop: 28 }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 10 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--green)' }} />
              <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Real-time transaction analysis</span>
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 10 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--primary)' }} />
              <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Spending pattern visualization</span>
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent)' }} />
              <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>AI-powered financial advisor</span>
            </div>
          </div>
        </section>
        <section className="auth-pane">
          <div className="auth-tabs">
            <button
              className={`auth-tab ${authMode === 'login' ? 'active' : ''}`}
              type="button"
              onClick={() => { setAuthMode('login'); setError(''); setOk(''); }}
            >
              Sign In
            </button>
            <button
              className={`auth-tab ${authMode === 'register' ? 'active' : ''}`}
              type="button"
              onClick={() => { setAuthMode('register'); setError(''); setOk(''); }}
            >
              Create Account
            </button>
          </div>
          
          {authMode === 'register' ? (
            <div className="animate-fade-up">
              <h2 style={{ fontSize: 24, marginBottom: 4 }}>Create your account</h2>
              <p className="muted" style={{ marginBottom: 20 }}>Start tracking your financial behaviour today.</p>
              <form onSubmit={onRegister}>
                <div className="inline">
                  <div className="field" style={{ flex: 1 }}>
                    <label>First name</label>
                    <input
                      value={registerForm.firstName}
                      onChange={(e) => setRegisterForm({ ...registerForm, firstName: e.target.value })}
                      placeholder="John"
                      required
                    />
                  </div>
                  <div className="field" style={{ flex: 1 }}>
                    <label>Last name</label>
                    <input
                      value={registerForm.lastName}
                      onChange={(e) => setRegisterForm({ ...registerForm, lastName: e.target.value })}
                      placeholder="Doe"
                      required
                    />
                  </div>
                </div>
                <div className="field">
                  <label>Email address</label>
                  <input
                    type="email"
                    value={registerForm.email}
                    onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                    placeholder="john@example.com"
                    required
                  />
                </div>
                <div className="field">
                  <label>Password</label>
                  <input
                    type="password"
                    value={registerForm.password}
                    onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                    placeholder="Min. 6 characters"
                    required
                  />
                </div>
                <div className="field">
                  <label>Confirm password</label>
                  <input
                    type="password"
                    value={registerForm.confirm}
                    onChange={(e) => setRegisterForm({ ...registerForm, confirm: e.target.value })}
                    placeholder="Re-enter password"
                    required
                  />
                </div>
                <button className="btn" type="submit" style={{ width: '100%', padding: '14px 18px', marginTop: 8 }}>
                  {busy ? '⏳ Creating account...' : '🚀 Create My Account'}
                </button>
              </form>
            </div>
          ) : (
            <div className="animate-fade-up">
              <h2 style={{ fontSize: 24, marginBottom: 4 }}>Welcome back!</h2>
              <p className="muted" style={{ marginBottom: 20 }}>Continue your financial journey.</p>
              <form onSubmit={onLogin}>
                <div className="field">
                  <label>Email address</label>
                  <input
                    type="email"
                    value={loginForm.email}
                    onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                    placeholder="john@example.com"
                    required
                  />
                </div>
                <div className="field">
                  <label>Password</label>
                  <input
                    type="password"
                    value={loginForm.password}
                    onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                    placeholder="Enter your password"
                    required
                  />
                </div>
                <button className="btn" type="submit" style={{ width: '100%', padding: '14px 18px', marginTop: 8 }}>
                  {busy ? '⏳ Signing in...' : '✨ Sign In'}
                </button>
              </form>
              <p className="muted" style={{ textAlign: 'center', marginTop: 16, fontSize: 13 }}>
                Don't have an account?{' '}
                <button 
                  type="button" 
                  onClick={() => setAuthMode('register')}
                  style={{ background: 'none', border: 'none', color: '#7c3aed', fontWeight: 600, cursor: 'pointer' }}
                >
                  Sign up
                </button>
              </p>
            </div>
          )}
          
          {error && <div className="error">{error}</div>}
          {ok && <div className="ok">{ok}</div>}
        </section>
      </div>
    </div>
  );
}
