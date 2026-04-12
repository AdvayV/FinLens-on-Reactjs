import { useEffect, useMemo, useState } from 'react';
import {
  createTransaction,
  deleteTransaction,
  getTransactions,
  uploadTransactions,
} from '../services/transactionService';

const emptyForm = {
  date: new Date().toISOString().slice(0, 10),
  desc: '',
  cat: 'Other',
  type: 'expense',
  amount: '',
};

const categoryIcons = {
  'Food & Dining': '🍽️',
  'Shopping': '🛍️',
  'Travel': '✈️',
  'Utilities': '💡',
  'Entertainment': '🎬',
  'Healthcare': '🏥',
  'Education': '📚',
  'Other': '📦',
  'Salary': '💰',
  'Freelance': '💼',
};

function safeDateParse(dateStr) {
  if (!dateStr) return new Date();
  const s = String(dateStr).trim();
  const isoAttempt = new Date(s);
  if (!Number.isNaN(isoAttempt.valueOf()) && /^\d{4}/.test(s)) return isoAttempt;
  
  const ddmmyyyy = s.match(/^(\d{1,2})[\-\/](\d{1,2})[\-\/](\d{4})$/);
  if (ddmmyyyy) {
    return new Date(`${ddmmyyyy[3]}-${ddmmyyyy[2].padStart(2, '0')}-${ddmmyyyy[1].padStart(2, '0')}`);
  }
  
  const fallback = new Date(s);
  return Number.isNaN(fallback.valueOf()) ? new Date() : fallback;
}

const ITEMS_PER_PAGE = 20;

export default function TransactionsPage() {
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [filterType, setFilterType] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [sortBy, setSortBy] = useState('date-desc');

  useEffect(() => {
    (async () => {
      try {
        const data = await getTransactions();
        setItems(data);
      } catch (e) {
        setError('Could not load transactions.');
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    let result = items.filter(
      (t) => t.desc.toLowerCase().includes(q) || t.cat.toLowerCase().includes(q)
    );
    
    if (filterType !== 'all') {
      result = result.filter(t => t.type === filterType);
    }
    
    if (filterCategory !== 'all') {
      result = result.filter(t => t.cat === filterCategory);
    }
    
    // Sorting
    result.sort((a, b) => {
      if (sortBy === 'date-desc') return safeDateParse(b.date) - safeDateParse(a.date);
      if (sortBy === 'date-asc') return safeDateParse(a.date) - safeDateParse(b.date);
      if (sortBy === 'amount-desc') return Number(b.amount) - Number(a.amount);
      if (sortBy === 'amount-asc') return Number(a.amount) - Number(b.amount);
      return 0;
    });
    
    return result;
  }, [items, query, filterType, filterCategory, sortBy]);

  const stats = useMemo(() => {
    const income = items.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
    const expense = items.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
    return { income, expense, count: items.length };
  }, [items]);

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const paginatedItems = filtered.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [query, filterType, filterCategory]);

  const onAdd = async (e) => {
    e.preventDefault();
    setStatus('');
    setError('');
    try {
      const created = await createTransaction({
        ...form,
        amount: Number(form.amount),
      });
      setItems((prev) => [created, ...prev]);
      setForm(emptyForm);
      setStatus('✓ Transaction added successfully');
      setShowForm(false);
      setTimeout(() => setStatus(''), 3000);
    } catch (err) {
      setError('Could not add transaction.');
    }
  };

  const onDelete = async (id) => {
    if (!confirm('Delete this transaction?')) return;
    try {
      await deleteTransaction(id);
      setItems((prev) => prev.filter((t) => t._id !== id));
      setStatus('✓ Transaction deleted');
      setTimeout(() => setStatus(''), 3000);
    } catch (err) {
      setError('Could not delete transaction.');
    }
  };

  const onUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const csv = await file.text();
    try {
      const result = await uploadTransactions(csv);
      setStatus(result.message || '✓ Upload complete');
      const fresh = await getTransactions();
      setItems(fresh);
      setTimeout(() => setStatus(''), 3000);
    } catch (err) {
      setError('CSV upload failed.');
    } finally {
      e.target.value = '';
    }
  };

  const resetFilters = () => {
    setQuery('');
    setFilterType('all');
    setFilterCategory('all');
    setSortBy('date-desc');
  };

  const PageButton = ({ page, active }) => (
    <button
      onClick={() => setCurrentPage(page)}
      style={{
        padding: '8px 14px',
        border: 'none',
        borderRadius: 8,
        background: active ? 'var(--gradient-primary)' : 'white',
        color: active ? 'white' : 'var(--text-secondary)',
        fontSize: 14,
        fontWeight: 600,
        cursor: 'pointer',
        transition: 'all 0.2s',
        border: active ? 'none' : '1px solid var(--border)',
      }}
    >
      {page}
    </button>
  );

  return (
    <section>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h2 className="page-title" style={{ marginBottom: 0 }}>Transactions</h2>
        <div style={{ display: 'flex', gap: 10 }}>
          <button 
            className="btn" 
            onClick={() => setShowForm(!showForm)}
            style={{ display: 'flex', alignItems: 'center', gap: 8 }}
          >
            <span style={{ fontSize: 18 }}>{showForm ? '✕' : '➕'}</span>
            <span>{showForm ? 'Cancel' : 'Add Transaction'}</span>
          </button>
          <label className="btn btn-secondary" style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 18 }}>📤</span>
            <span>Upload CSV</span>
            <input type="file" accept=".csv" onChange={onUpload} style={{ display: 'none' }} />
          </label>
        </div>
      </div>
      
      {/* Quick Stats */}
      <div className="card-grid" style={{ marginBottom: 20 }}>
        <article className="card" style={{ background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)', color: 'white', border: 'none' }}>
          <div style={{ fontSize: 28, marginBottom: 8 }}>📝</div>
          <h3 style={{ color: 'rgba(255,255,255,0.9)', marginBottom: 8 }}>Total Transactions</h3>
          <strong style={{ fontSize: 32, color: 'white' }}>{stats.count}</strong>
        </article>
        <article className="card" style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: 'white', border: 'none' }}>
          <div style={{ fontSize: 28, marginBottom: 8 }}>💰</div>
          <h3 style={{ color: 'rgba(255,255,255,0.9)', marginBottom: 8 }}>Total Income</h3>
          <strong style={{ fontSize: 32, color: 'white' }}>₹{stats.income.toLocaleString('en-IN')}</strong>
        </article>
        <article className="card" style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', color: 'white', border: 'none' }}>
          <div style={{ fontSize: 28, marginBottom: 8 }}>💳</div>
          <h3 style={{ color: 'rgba(255,255,255,0.9)', marginBottom: 8 }}>Total Expense</h3>
          <strong style={{ fontSize: 32, color: 'white' }}>₹{stats.expense.toLocaleString('en-IN')}</strong>
        </article>
      </div>

      {/* Add Transaction Form */}
      {showForm && (
        <div className="stat animate-fade-up" style={{ marginBottom: 20, background: 'linear-gradient(135deg, var(--primary-light) 0%, var(--accent-light) 100%)', border: '2px solid var(--primary)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
            <div style={{ 
              width: 40, 
              height: 40, 
              borderRadius: 12, 
              background: 'var(--gradient-primary)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              fontSize: 20,
              color: 'white'
            }}>➕</div>
            <span style={{ fontWeight: 700, fontSize: 18 }}>Add New Transaction</span>
          </div>
          <form onSubmit={onAdd}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
              <div className="field" style={{ margin: 0 }}>
                <label>📅 Date</label>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  required
                />
              </div>
              <div className="field" style={{ margin: 0, gridColumn: 'span 2' }}>
                <label>📝 Description</label>
                <input
                  placeholder="What was this for?"
                  value={form.desc}
                  onChange={(e) => setForm({ ...form, desc: e.target.value })}
                  required
                />
              </div>
              <div className="field" style={{ margin: 0 }}>
                <label>🏷️ Category</label>
                <select value={form.cat} onChange={(e) => setForm({ ...form, cat: e.target.value })}>
                  {Object.keys(categoryIcons).map((c) => (
                    <option key={c} value={c}>
                      {categoryIcons[c]} {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field" style={{ margin: 0 }}>
                <label>💼 Type</label>
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  <option value="income">💰 Income</option>
                  <option value="expense">💳 Expense</option>
                </select>
              </div>
              <div className="field" style={{ margin: 0 }}>
                <label>💵 Amount (₹)</label>
                <input
                  type="number"
                  placeholder="0"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  required
                  min="0"
                  step="0.01"
                />
              </div>
            </div>
            <button className="btn" type="submit" style={{ marginTop: 20, width: '100%', padding: '14px', fontSize: 15 }}>
              ✓ Save Transaction
            </button>
          </form>
        </div>
      )}

      {status && (
        <div style={{ 
          padding: 14, 
          background: 'var(--green-light)', 
          border: '1px solid var(--green)', 
          borderRadius: 12, 
          marginBottom: 16,
          color: 'var(--green)',
          fontWeight: 600,
          animation: 'fadeIn 0.3s'
        }}>
          {status}
        </div>
      )}
      {error && (
        <div style={{ 
          padding: 14, 
          background: 'var(--red-light)', 
          border: '1px solid var(--red)', 
          borderRadius: 12, 
          marginBottom: 16,
          color: 'var(--red)',
          fontWeight: 600,
          animation: 'fadeIn 0.3s'
        }}>
          {error}
        </div>
      )}

      {/* Advanced Search & Filters */}
      <div style={{ 
        background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.05) 0%, rgba(139, 92, 246, 0.05) 100%)',
        border: '1px solid var(--border)',
        borderRadius: 20,
        padding: 24,
        marginBottom: 20,
        boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
      }}>
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: 12, 
          marginBottom: 20 
        }}>
          <div style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            background: 'var(--gradient-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 20,
            color: 'white',
            boxShadow: '0 4px 12px rgba(6, 182, 212, 0.3)'
          }}>
            🔍
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: 'var(--text)' }}>
              Search & Filters
            </h3>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)' }}>
              {filtered.length} {filtered.length === 1 ? 'result' : 'results'} found
            </p>
          </div>
        </div>
        
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', 
          gap: 14
        }}>
          {/* Search Input */}
          <div style={{ position: 'relative' }}>
            <div style={{
              position: 'absolute',
              left: 16,
              top: '50%',
              transform: 'translateY(-50%)',
              fontSize: 18,
              pointerEvents: 'none',
              zIndex: 1
            }}>
              🔎
            </div>
            <input
              placeholder="Search description or category..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ 
                paddingLeft: 48,
                width: '100%',
                height: 48,
                border: '2px solid var(--border)',
                borderRadius: 12,
                fontSize: 14,
                fontWeight: 500,
                transition: 'all 0.2s',
                background: 'white'
              }}
              onFocus={(e) => {
                e.target.style.borderColor = 'var(--primary)';
                e.target.style.boxShadow = '0 0 0 3px rgba(6, 182, 212, 0.1)';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = 'var(--border)';
                e.target.style.boxShadow = 'none';
              }}
            />
          </div>

          {/* Type Filter */}
          <div style={{ position: 'relative' }}>
            <div style={{
              position: 'absolute',
              left: 16,
              top: '50%',
              transform: 'translateY(-50%)',
              fontSize: 18,
              pointerEvents: 'none',
              zIndex: 1
            }}>
              💼
            </div>
            <select 
              value={filterType} 
              onChange={(e) => setFilterType(e.target.value)}
              style={{
                paddingLeft: 48,
                width: '100%',
                height: 48,
                border: '2px solid var(--border)',
                borderRadius: 12,
                fontSize: 14,
                fontWeight: 600,
                background: 'white',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onFocus={(e) => {
                e.target.style.borderColor = 'var(--primary)';
                e.target.style.boxShadow = '0 0 0 3px rgba(6, 182, 212, 0.1)';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = 'var(--border)';
                e.target.style.boxShadow = 'none';
              }}
            >
              <option value="all">All Types</option>
              <option value="income">💰 Income Only</option>
              <option value="expense">💳 Expense Only</option>
            </select>
          </div>

          {/* Category Filter */}
          <div style={{ position: 'relative' }}>
            <div style={{
              position: 'absolute',
              left: 16,
              top: '50%',
              transform: 'translateY(-50%)',
              fontSize: 18,
              pointerEvents: 'none',
              zIndex: 1
            }}>
              🏷️
            </div>
            <select 
              value={filterCategory} 
              onChange={(e) => setFilterCategory(e.target.value)}
              style={{
                paddingLeft: 48,
                width: '100%',
                height: 48,
                border: '2px solid var(--border)',
                borderRadius: 12,
                fontSize: 14,
                fontWeight: 600,
                background: 'white',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onFocus={(e) => {
                e.target.style.borderColor = 'var(--primary)';
                e.target.style.boxShadow = '0 0 0 3px rgba(6, 182, 212, 0.1)';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = 'var(--border)';
                e.target.style.boxShadow = 'none';
              }}
            >
              <option value="all">All Categories</option>
              {Object.keys(categoryIcons).map((c) => (
                <option key={c} value={c}>
                  {categoryIcons[c]} {c}
                </option>
              ))}
            </select>
          </div>

          {/* Sort Dropdown */}
          <div style={{ position: 'relative' }}>
            <div style={{
              position: 'absolute',
              left: 16,
              top: '50%',
              transform: 'translateY(-50%)',
              fontSize: 18,
              pointerEvents: 'none',
              zIndex: 1
            }}>
              📊
            </div>
            <select 
              value={sortBy} 
              onChange={(e) => setSortBy(e.target.value)}
              style={{
                paddingLeft: 48,
                width: '100%',
                height: 48,
                border: '2px solid var(--border)',
                borderRadius: 12,
                fontSize: 14,
                fontWeight: 600,
                background: 'white',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onFocus={(e) => {
                e.target.style.borderColor = 'var(--primary)';
                e.target.style.boxShadow = '0 0 0 3px rgba(6, 182, 212, 0.1)';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = 'var(--border)';
                e.target.style.boxShadow = 'none';
              }}
            >
              <option value="date-desc">📅 Newest First</option>
              <option value="date-asc">📅 Oldest First</option>
              <option value="amount-desc">💰 Highest Amount</option>
              <option value="amount-asc">💰 Lowest Amount</option>
            </select>
          </div>
        </div>

        {/* Active Filters & Clear Button */}
        {(query || filterType !== 'all' || filterCategory !== 'all' || sortBy !== 'date-desc') && (
          <div style={{ 
            marginTop: 16, 
            display: 'flex', 
            gap: 10, 
            alignItems: 'center',
            flexWrap: 'wrap'
          }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--muted)' }}>
              Active filters:
            </span>
            {query && (
              <span style={{
                padding: '6px 12px',
                background: 'var(--primary-light)',
                color: 'var(--primary)',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6
              }}>
                🔎 "{query}"
              </span>
            )}
            {filterType !== 'all' && (
              <span style={{
                padding: '6px 12px',
                background: 'var(--accent-light)',
                color: 'var(--accent)',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6
              }}>
                💼 {filterType === 'income' ? 'Income' : 'Expense'}
              </span>
            )}
            {filterCategory !== 'all' && (
              <span style={{
                padding: '6px 12px',
                background: 'var(--green-light)',
                color: 'var(--green)',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6
              }}>
                {categoryIcons[filterCategory]} {filterCategory}
              </span>
            )}
            <button 
              onClick={resetFilters}
              style={{
                padding: '8px 16px',
                border: 'none',
                borderRadius: 8,
                background: 'var(--gradient-danger)',
                color: 'white',
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.2s',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                marginLeft: 'auto',
                boxShadow: '0 2px 8px rgba(239, 68, 68, 0.2)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(239, 68, 68, 0.3)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 2px 8px rgba(239, 68, 68, 0.2)';
              }}
            >
              ✕ Clear All Filters
            </button>
          </div>
        )}
      </div>

      {/* Transactions Table */}
      {filtered.length === 0 ? (
        <div className="stat" style={{ textAlign: 'center', padding: 60 }}>
          <div style={{ fontSize: 80, marginBottom: 20, opacity: 0.6 }}>📋</div>
          <p style={{ fontSize: 20, fontWeight: 700, color: 'var(--text)', marginBottom: 10 }}>
            {items.length === 0 ? 'No transactions yet' : 'No matching transactions'}
          </p>
          <p className="muted" style={{ maxWidth: 400, margin: '0 auto', fontSize: 15 }}>
            {items.length === 0 
              ? 'Add your first transaction or upload a CSV file to get started.'
              : 'Try adjusting your search query or filters to find what you\'re looking for.'}
          </p>
        </div>
      ) : (
        <>
          <div style={{ overflowX: 'auto', borderRadius: 16, border: '1px solid var(--border)', background: 'white' }}>
            <table style={{ margin: 0 }}>
              <thead>
                <tr style={{ background: 'var(--panel-soft)' }}>
                  <th style={{ padding: 16 }}>Date</th>
                  <th>Description</th>
                  <th>Category</th>
                  <th>Type</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                  <th style={{ textAlign: 'center' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {paginatedItems.map((t, idx) => (
                  <tr 
                    key={t._id}
                    style={{ 
                      animation: `fadeInUp 0.3s ease-out ${idx * 0.03}s backwards`,
                      borderBottom: idx === paginatedItems.length - 1 ? 'none' : '1px solid var(--border-light)'
                    }}
                  >
                    <td style={{ padding: 16, whiteSpace: 'nowrap', fontWeight: 600, color: 'var(--text-secondary)' }}>
                      {safeDateParse(t.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>
                    <td style={{ fontWeight: 600, color: 'var(--text)' }}>{t.desc}</td>
                    <td>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '6px 12px',
                        background: 'var(--primary-light)',
                        color: 'var(--primary)',
                        borderRadius: 8,
                        fontSize: 13,
                        fontWeight: 600,
                      }}>
                        {categoryIcons[t.cat] || '📦'} {t.cat}
                      </span>
                    </td>
                    <td>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '6px 12px',
                        background: t.type === 'income' ? 'var(--green-light)' : 'var(--amber-light)',
                        color: t.type === 'income' ? 'var(--green)' : 'var(--amber)',
                        borderRadius: 8,
                        fontSize: 13,
                        fontWeight: 600,
                      }}>
                        {t.type === 'income' ? '💰' : '💳'} {t.type === 'income' ? 'Income' : 'Expense'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', padding: 16 }}>
                      <strong style={{ 
                        fontSize: 16, 
                        color: t.type === 'income' ? 'var(--green)' : 'var(--text)',
                        fontWeight: 700
                      }}>
                        {t.type === 'income' ? '+' : '-'}₹{Number(t.amount).toLocaleString('en-IN')}
                      </strong>
                    </td>
                    <td style={{ textAlign: 'center', padding: 16 }}>
                      <button 
                        onClick={() => onDelete(t._id)}
                        style={{
                          padding: '8px 14px',
                          border: '1px solid var(--border)',
                          borderRadius: 8,
                          background: 'white',
                          color: 'var(--red)',
                          fontSize: 16,
                          cursor: 'pointer',
                          transition: 'all 0.2s',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'var(--red-light)';
                          e.currentTarget.style.borderColor = 'var(--red)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'white';
                          e.currentTarget.style.borderColor = 'var(--border)';
                        }}
                      >
                        🗑️
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center', 
              marginTop: 20,
              padding: '16px 20px',
              background: 'white',
              borderRadius: 12,
              border: '1px solid var(--border)'
            }}>
              <div style={{ color: 'var(--muted)', fontSize: 14, fontWeight: 600 }}>
                Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1} - {Math.min(currentPage * ITEMS_PER_PAGE, filtered.length)} of {filtered.length} transactions
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  style={{
                    padding: '8px 14px',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    background: 'white',
                    color: currentPage === 1 ? 'var(--muted)' : 'var(--text)',
                    fontSize: 14,
                    fontWeight: 600,
                    cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                    opacity: currentPage === 1 ? 0.5 : 1,
                  }}
                >
                  ← Prev
                </button>
                
                {[...Array(totalPages)].map((_, i) => {
                  const page = i + 1;
                  if (
                    page === 1 ||
                    page === totalPages ||
                    (page >= currentPage - 1 && page <= currentPage + 1)
                  ) {
                    return <PageButton key={page} page={page} active={page === currentPage} />;
                  } else if (page === currentPage - 2 || page === currentPage + 2) {
                    return <span key={page} style={{ color: 'var(--muted)' }}>...</span>;
                  }
                  return null;
                })}
                
                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  style={{
                    padding: '8px 14px',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    background: 'white',
                    color: currentPage === totalPages ? 'var(--muted)' : 'var(--text)',
                    fontSize: 14,
                    fontWeight: 600,
                    cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                    opacity: currentPage === totalPages ? 0.5 : 1,
                  }}
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
