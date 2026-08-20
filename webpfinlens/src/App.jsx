import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import './App.css';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/auth-context';
import Layout from './components/Layout';
import ErrorBoundary from './components/ErrorBoundary';

const LoginPage = lazy(() => import('./pages/LoginPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const TransactionsPage = lazy(() => import('./pages/TransactionsPage'));
const InsightsPage = lazy(() => import('./pages/InsightsPage'));
const LoanPage = lazy(() => import('./pages/LoanPage'));
const AdvisorPage = lazy(() => import('./pages/AdvisorPage'));
const BehaviourPage = lazy(() => import('./pages/BehaviourPage'));
const ReportsPage = lazy(() => import('./pages/ReportsPage'));
const InfluencePage = lazy(() => import('./pages/InfluencePage'));

function ProtectedRoute({ children }) {
  const { isAuthenticated, status } = useAuth();
  if (status === 'loading') return <div className="route-status">Loading FinLens…</div>;
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

function AppRoutes() {
  return (
    <Suspense fallback={<div className="route-status">Loading page…</div>}>
      <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/transactions" element={<TransactionsPage />} />
        <Route path="/insights" element={<InsightsPage />} />
        <Route path="/loan" element={<LoanPage />} />
        <Route path="/advisor" element={<AdvisorPage />} />
        <Route path="/behaviour" element={<BehaviourPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/influence" element={<InfluencePage />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ErrorBoundary>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </ErrorBoundary>
    </AuthProvider>
  );
}
