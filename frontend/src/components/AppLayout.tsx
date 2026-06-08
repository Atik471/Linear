import React, { useState } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { useAuth } from '../context/AuthContext';

const AppLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(() => window.innerWidth < 768);
  const { isAuthenticated, loading } = useAuth();

  // Show a full page loader while verifying session
  if (loading) {
    return (
      <div className="flex items-center justify-center w-full min-h-screen bg-app" style={{ backgroundColor: 'var(--bg-app)' }}>
        <div className="spinner" style={{ width: 40, height: 40 }} />
      </div>
    );
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="app-layout">
      {/* Sidebar Navigation */}
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />

      {/* Mobile Drawer Overlay */}
      {!collapsed && (
        <div 
          className="mobile-overlay" 
          onClick={() => setCollapsed(true)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            zIndex: 98,
            display: 'none'
          }}
        />
      )}

      {/* Main Workspace Area */}
      <div className={`main-content ${collapsed ? 'sidebar-collapsed' : ''}`}>
        {/* Topbar Actions */}
        <Topbar collapsed={collapsed} setCollapsed={setCollapsed} />

        {/* Dynamic Nested Page Routes */}
        <main className="page-container">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
