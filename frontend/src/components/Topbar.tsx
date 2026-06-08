import React from 'react';
import { Bell, Sun, Moon, Search } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

interface TopbarProps {
  collapsed: boolean;
}

const Topbar: React.FC<TopbarProps> = ({ collapsed }) => {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();

  return (
    <header className={`topbar ${collapsed ? 'sidebar-collapsed' : ''}`}>
      {/* Search Bar */}
      <div className="flex items-center relative w-full max-w-xs">
        <Search size={16} className="absolute left-3 text-muted" />
        <input 
          type="text" 
          placeholder="Search projects, tasks..." 
          className="input pl-9"
          style={{ paddingLeft: '34px' }}
        />
      </div>

      <div style={{ flex: 1 }} />

      {/* Action items */}
      <div className="flex items-center gap-3">
        {/* Theme toggle */}
        <button 
          onClick={toggleTheme} 
          className="btn btn-ghost btn-icon"
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {/* Notifications */}
        <button className="btn btn-ghost btn-icon relative" title="Notifications">
          <Bell size={18} />
          {/* Unread dot placeholder */}
          <span className="notif-dot" />
        </button>

        {/* User avatar */}
        {user && (
          <div 
            className="avatar avatar-md flex items-center justify-center text-white cursor-pointer select-none" 
            style={{ backgroundColor: user.avatarColor || 'var(--color-primary)' }}
            title={`${user.name} (${user.role})`}
          >
            {user.name.charAt(0).toUpperCase()}
          </div>
        )}
      </div>
    </header>
  );
};

export default Topbar;
