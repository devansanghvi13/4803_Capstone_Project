import { BrowserRouter, Routes, Route, Link, useParams } from 'react-router-dom';
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './Landing';
import Login from './Login';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/login" element={<Login />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
);
