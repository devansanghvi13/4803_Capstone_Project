import { BrowserRouter, Navigate, Outlet, Routes, Route } from 'react-router-dom';
import React from 'react';
import ReactDOM from 'react-dom/client';
import Landing from './pages/Landing';
import Home from './pages/Home';
import ItemDetail from './pages/ItemDetail';
import { PlanProvider } from './helpers/PlanContext';
import { SessionProvider, useSession } from './helpers/SessionContext';
import { useTabLoading } from './helpers/tabLoading';
import Calendar from './pages/Calendar';
import Predictions from './pages/Predictions';
import Settings from './pages/Settings';
import Login from './pages/Login';
import AuthLayout from './components/AuthLayout';
import AppLayout from './components/AppLayout';
import ConnectPOS from './pages/ConnectPOS';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';
import { applyBackground, loadBackground } from './helpers/background';
import './css/styles.css';

applyBackground(loadBackground());

function RequireAuth() {
  const session = useSession();
  useTabLoading(!session.sessionReady);
  if (!session.sessionReady) return <div className="session-loading" aria-hidden="true" />;
  if (!session.emailConfirmed && !session.user) return <Navigate to="/login" replace />;
  return <Outlet />;
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <SessionProvider>
      <PlanProvider>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route element={<RequireAuth />}>
          <Route path="/home" element={<Home />} />
          <Route path="/home/:item" element={<ItemDetail />} />
        </Route>
        <Route element={<AppLayout />}>
          <Route path="/predictions" element={<Predictions />} />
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
      </PlanProvider>
      </SessionProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
