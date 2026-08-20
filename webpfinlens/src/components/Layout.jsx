import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/auth-context';

/* ── Inline SVG nav icons ── */
const S = ({ children }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
);

const navIcons = {
  dashboard: <S><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></S>,
  transactions: <S><line x1="17" y1="10" x2="3" y2="10"/><polyline points="11 4 3 10 11 16"/><line x1="7" y1="14" x2="21" y2="14"/><polyline points="13 20 21 14 13 8"/></S>,
  insights: <S><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></S>,
  loan: <S><rect x="2" y="6" width="20" height="14" rx="2"/><path d="M2 10h20"/><line x1="6" y1="14" x2="6" y2="14.01"/><line x1="10" y1="14" x2="14" y2="14"/></S>,
  advisor: <S><circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></S>,
  behaviour: <S><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></S>,
  reports: <S><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></S>,
  influence: <S><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></S>,
};

const links = [
  [navIcons.dashboard,    'Dashboard',    '/dashboard'],
  [navIcons.transactions, 'Transactions', '/transactions'],
  [navIcons.insights,     'Insights',     '/insights'],
  [navIcons.loan,         'Loan',         '/loan'],
  [navIcons.advisor,      'Advisor',      '/advisor'],
  [navIcons.behaviour,    'Behaviour',    '/behaviour'],
  [navIcons.reports,      'Reports',      '/reports'],
  [navIcons.influence,    'Influence',    '/influence'],
];

export default function Layout() {
  const { user, logout } = useAuth();
  return (
    <div className="layout app-shell">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="brand-logo">F</div>
          <div>
            <h1 className="brand">FinLens</h1>
            <span className="brand-sub">Analytics</span>
          </div>
        </div>
        
        <nav className="nav-section">
          <span className="nav-label">Menu</span>
          {links.slice(0, 4).map(([icon, label, to]) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              <span className="nav-icon">{icon}</span>
              <span className="nav-text">{label}</span>
            </NavLink>
          ))}
        </nav>
        
        <nav className="nav-section">
          <span className="nav-label">Analysis</span>
          {links.slice(4).map(([icon, label, to]) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              <span className="nav-icon">{icon}</span>
              <span className="nav-text">{label}</span>
            </NavLink>
          ))}
        </nav>
        
        <div className="sidebar-footer">
          <div className="user-card">
            <div className="user-avatar">
              {user?.firstName?.[0] || 'U'}
            </div>
            <div className="user-info">
              <span className="user-name">{user?.firstName || 'User'}</span>
              <span className="user-role">Premium</span>
            </div>
          </div>
          <button className="logout-btn" onClick={logout}>
            <span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
            </span>
          </button>
        </div>
      </aside>
      
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
