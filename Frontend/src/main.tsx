import { BrowserRouter, Navigate, Outlet, Routes, Route } from 'react-router-dom';
import React, { lazy, Suspense } from 'react';
import ReactDOM from 'react-dom/client';
import Landing from './pages/Landing';
import { PlanProvider } from './helpers/home/PlanContext';
import { SessionProvider, useSession } from './helpers/login/SessionContext';
import { useTabLoading } from './helpers/shared/tabLoading';
import { loadHomeTheme } from './helpers/settings/background';
import './css/styles.css';
import './css/buttons.css';

const Home = lazy(() => import('./pages/Home'));
const ItemDetail = lazy(() => import('./pages/ItemDetail'));
const Calendar = lazy(() => import('./pages/Calendar'));
const Settings = lazy(() => import('./pages/Settings'));
const Login = lazy(() => import('./pages/Login'));
const AuthLayout = lazy(() => import('./components/login/AuthLayout'));
const AppLayout = lazy(() => import('./components/workspace/AppLayout'));
const ConnectPOS = lazy(() => import('./pages/ConnectPOS'));
const Privacy = lazy(() => import('./pages/Privacy'));
const Terms = lazy(() => import('./pages/Terms'));

function RequireAuth() {
  const session = useSession();
  useTabLoading(!session.sessionReady);
  // While the session loads, show an empty workspace in the chosen theme so the page never flashes white
  if (!session.sessionReady) return <div className={loadHomeTheme() === 'dark' ? 'plan-page workspace-dark' : 'plan-page'} aria-hidden="true" />;
  if (!session.emailConfirmed) return <Navigate to="/login" replace />;
  return <Outlet />;
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <SessionProvider>
      <PlanProvider>
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/home" element={<Home />} />
          <Route element={<RequireAuth />}>
            <Route path="/home/:item" element={<ItemDetail />} />
          </Route>
          <Route element={<AppLayout />}>
            <Route path="/predictions" element={<Navigate to="/home" replace />} />
            <Route path="/calendar" element={<Calendar />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<Login key="login" />} />
            <Route path="/signup" element={<Login key="signup" />} />
            <Route path="/connectPOS" element={<ConnectPOS />} />
          </Route>
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
        </Routes>
      </Suspense>
      </PlanProvider>
      </SessionProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
