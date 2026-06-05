import { BrowserRouter, Routes, Route, Navigate, useLocation, Link } from 'react-router-dom';
import { MeiliProvider, useMeili } from './context/MeiliContext';
import { useEffect } from 'react';
import Connection from './pages/Connection';
import Dashboard from './pages/Dashboard';
import IndexDetail from './pages/IndexDetail';
import Search from './pages/Search';
import './App.css';

function AppRoutes() {
  const { connected, initializing } = useMeili();
  const location = useLocation();

  // Show loading state while initializing
  if (initializing) {
    return (
      <div className="app-shell">
        <main className="main-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
          <div className="page-loading">Connecting...</div>
        </main>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left">
          <svg width="28" height="28" viewBox="0 0 48 48" fill="none">
            <rect width="48" height="48" rx="12" fill="#FF5CAA"/>
            <path d="M14 14h20v4H14zm0 8h20v4H14zm0 8h14v4H14z" fill="white"/>
          </svg>
          <span className="topbar-title">Meili Dashboard</span>
          {connected && (
            <nav className="topbar-nav">
              <Link to="/dashboard" className={`nav-link ${location.pathname === '/dashboard' ? 'active' : ''}`}>
                Dashboard
              </Link>
              <Link to="/search" className={`nav-link ${location.pathname === '/search' ? 'active' : ''}`}>
                Search
              </Link>
            </nav>
          )}
        </div>
        <div className="topbar-right">
          {connected && (
            <span className="status-badge connected small">
              <span className="dot" /> Connected
            </span>
          )}
        </div>
      </header>

      <main className="main-content">
        <Routes>
          <Route path="/" element={
            connected ? <Navigate to="/dashboard" replace /> : <Connection />
          } />
          <Route path="/dashboard" element={
            connected ? <Dashboard /> : <Navigate to="/" replace />
          } />
          <Route path="/search" element={
            connected ? <Search /> : <Navigate to="/" replace />
          } />
          <Route path="/index/:uid" element={
            connected ? <IndexDetail /> : <Navigate to="/" replace />
          } />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <MeiliProvider>
        <AppRoutes />
      </MeiliProvider>
    </BrowserRouter>
  );
}
