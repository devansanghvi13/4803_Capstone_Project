import { BrowserRouter, Routes, Route } from 'react-router-dom';
import React from 'react';
import ReactDOM from 'react-dom/client';
import Landing from './pages/Landing';
import Home from './pages/Home';
import ItemDetail from './pages/ItemDetail';
import { PlanProvider } from './helpers/PlanContext';
import Calendar from './pages/Calendar';
import Settings from './pages/Settings';
import Login from './pages/Login';
import AuthLayout from './components/AuthLayout';
import AppLayout from './components/AppLayout';
import ConnectPOS from './pages/ConnectPOS';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';
import './css/styles.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <PlanProvider>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/home" element={<Home />} />
        <Route path="/home/:item" element={<ItemDetail />} />
        <Route path="/calendar" element={<Calendar />} />
        <Route path="/settings" element={<Settings />} />
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login key="login" />} />
          <Route path="/signup" element={<Login key="signup" />} />
          <Route path="/connectPOS" element={<ConnectPOS />} />
        </Route>
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
      </Routes>
      </PlanProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
