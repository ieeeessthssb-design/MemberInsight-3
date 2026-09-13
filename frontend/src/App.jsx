import { useState } from 'react';
import './App.css';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import DashboardOverview from './pages/DashboardOverview';
import MembersPage from './pages/MembersPage';

function AppContent() {
  const { isAuthenticated, logout } = useAuth();
  const [authView, setAuthView] = useState('login');
  const [page, setPage] = useState('overview');

  if (!isAuthenticated) {
    return authView === 'login'
      ? <LoginPage onSwitchToSignup={() => setAuthView('signup')} />
      : <SignupPage onSwitchToLogin={() => setAuthView('login')} />;
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-logo">Member<span>Insight</span></div>
        <div className="sidebar-section-label">Menu</div>
        <nav className="sidebar-nav">
          <div className={`sidebar-item ${page === 'overview' ? 'active' : ''}`} onClick={() => setPage('overview')}>📊 Overview</div>
          <div className={`sidebar-item ${page === 'members' ? 'active' : ''}`} onClick={() => setPage('members')}>👥 Members</div>
        </nav>
        <div className="sidebar-item" style={{ marginTop: 'auto', cursor: 'pointer' }} onClick={logout}>🚪 Log out</div>
      </aside>
      <div className="main-area">
        <div className="topbar">
          <input className="topbar-search" placeholder="Search members..." disabled />
          <span className="officer-pill">Officer view</span>
        </div>
        <div className="main-content">
          {page === 'overview' ? <DashboardOverview /> : <MembersPage />}
        </div>
      </div>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
