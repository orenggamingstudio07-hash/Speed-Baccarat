import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useGameStore } from './store/useGameStore';
import { BaccaratPlayPage } from './pages/BaccaratPlayPage';

const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const RulesPage = lazy(() => import('./pages/RulesPage').then((m) => ({ default: m.RulesPage })));
const HistoryPage = lazy(() => import('./pages/HistoryPage').then((m) => ({ default: m.HistoryPage })));
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminRoundsPage = lazy(() =>
  import('./pages/AdminSubPages').then((m) => ({ default: m.AdminRoundsPage }))
);
const AdminBetsPage = lazy(() =>
  import('./pages/AdminSubPages').then((m) => ({ default: m.AdminBetsPage }))
);
const AdminUsersPage = lazy(() =>
  import('./pages/AdminSubPages').then((m) => ({ default: m.AdminUsersPage }))
);
const AdminConfigPage = lazy(() =>
  import('./pages/AdminSubPages').then((m) => ({ default: m.AdminConfigPage }))
);

function RequireAdmin({ children }) {
  const { accessToken, user } = useGameStore();
  if (!accessToken || user?.role !== 'ADMIN') return <Navigate to="/play/baccarat" replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Suspense fallback={null}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/rules" element={<RulesPage />} />
          <Route path="/play/baccarat" element={<BaccaratPlayPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/admin" element={<RequireAdmin><AdminDashboardPage /></RequireAdmin>} />
          <Route path="/admin/rounds" element={<RequireAdmin><AdminRoundsPage /></RequireAdmin>} />
          <Route path="/admin/bets" element={<RequireAdmin><AdminBetsPage /></RequireAdmin>} />
          <Route path="/admin/users" element={<RequireAdmin><AdminUsersPage /></RequireAdmin>} />
          <Route path="/admin/config" element={<RequireAdmin><AdminConfigPage /></RequireAdmin>} />
          <Route path="*" element={<Navigate to="/play/baccarat" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
