import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppProvider } from './context/AppContext';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { DailyTask } from './pages/DailyTask';
import { TimeTracking } from './pages/TimeTracking';
import { Goals } from './pages/Goals';
import { Missions } from './pages/Missions';
import { Age } from './pages/Age';
import { TargetByAge } from './pages/TargetByAge';
import { Expenses } from './pages/Expenses';
import { GoldenRules } from './pages/GoldenRules';
import { Health } from './pages/Health';
import { Earning } from './pages/Earning';
import { Login } from './pages/Login';

function ProtectedApp() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="daily-task" element={<DailyTask />} />
            <Route path="golden-rules" element={<GoldenRules />} />
            <Route path="health" element={<Health />} />
            <Route path="time" element={<TimeTracking />} />
            <Route path="earning" element={<Earning />} />
            <Route path="goals" element={<Goals />} />
            <Route path="missions" element={<Missions />} />
            <Route path="age" element={<Age />} />
            <Route path="target-by-age" element={<TargetByAge />} />
            <Route path="expenses" element={<Expenses />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}

function Gate() {
  const { loading, authenticated } = useAuth();
  if (loading) {
    return (
      <div className="login-page">
        <div className="login-card">
          <div className="login-brand-mark">Checking session…</div>
        </div>
      </div>
    );
  }
  if (!authenticated) return <Login />;
  return <ProtectedApp />;
}

export default function App() {
  return (
    <AuthProvider>
      <Gate />
    </AuthProvider>
  );
}
