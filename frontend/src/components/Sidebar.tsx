import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  FolderKanban, 
  CheckSquare, 
  Users, 
  ChevronLeft, 
  ChevronRight,
  LogOut
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface SidebarProps {
  collapsed: boolean;
  setCollapsed: (val: boolean) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ collapsed, setCollapsed }) => {
  const { user, logout } = useAuth();

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Projects', path: '/projects', icon: FolderKanban },
    { name: 'Tasks', path: '/tasks', icon: CheckSquare },
    { name: 'Team', path: '/team', icon: Users },
  ];

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      {/* Brand logo/name */}
      <div className="flex items-center gap-3 p-4 border-b border-color overflow-hidden" style={{ minHeight: 'var(--topbar-height)' }}>
        <div className="flex items-center justify-center bg-primary text-white font-bold rounded-lg flex-shrink-0" style={{ width: 32, height: 32, backgroundColor: 'var(--color-primary)' }}>
          L
        </div>
        {!collapsed && (
          <span className="font-semibold text-gradient text-lg tracking-tight truncate">
            Linear
          </span>
        )}
      </div>

      {/* Nav links */}
      <nav className="flex-col gap-2 mt-4" style={{ flex: 1, display: 'flex' }}>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => 
                `sidebar-nav-item ${isActive ? 'active' : ''}`
              }
              title={item.name}
              onClick={() => {
                if (window.innerWidth <= 768) {
                  setCollapsed(true);
                }
              }}
            >
              <Icon size={18} className="icon" />
              {!collapsed && <span>{item.name}</span>}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom controls */}
      <div className="p-3 border-t border-color flex-col gap-2 flex">
        {user && !collapsed && (
          <div className="flex items-center gap-3 px-2 py-1 mb-2">
            <div 
              className="avatar avatar-sm flex items-center justify-center text-white" 
              style={{ backgroundColor: user.avatarColor || 'var(--color-primary)' }}
            >
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="flex-col truncate flex" style={{ maxWidth: 120 }}>
              <span className="text-sm font-semibold truncate leading-tight">{user.name}</span>
              <span className="text-xs text-muted truncate">{user.role}</span>
            </div>
          </div>
        )}

        <button 
          onClick={logout} 
          className="sidebar-nav-item text-danger border border-transparent hover:border-color"
          style={{ margin: 0, padding: '8px 12px' }}
          title="Logout"
        >
          <LogOut size={18} className="icon" />
          {!collapsed && <span>Logout</span>}
        </button>

        <button 
          onClick={() => setCollapsed(!collapsed)}
          className="sidebar-nav-item"
          style={{ margin: 0, padding: '8px 12px', justifyContent: collapsed ? 'center' : 'flex-start' }}
          title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          {collapsed ? <ChevronRight size={18} /> : (
            <div className="flex items-center gap-2">
              <ChevronLeft size={18} />
              <span>Collapse</span>
            </div>
          )}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
