import React, { useEffect, useState, useRef } from 'react';
import { Bell, Sun, Moon, Search, CheckCheck, Clock, Menu } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import toast from 'react-hot-toast';

interface TopbarProps {
  collapsed: boolean;
  setCollapsed: (val: boolean) => void;
}

interface Notification {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

const Topbar: React.FC<TopbarProps> = ({ collapsed, setCollapsed }) => {
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = async () => {
    try {
      const response = await api.get<Notification[]>('/notifications');
      setNotifications(response.data);
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    }
  };

  useEffect(() => {
    if (user) {
      fetchNotifications();
      // Poll every 30 seconds for new notifications
      const interval = setInterval(fetchNotifications, 30000);
      return () => clearInterval(interval);
    }
  }, [user]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkAsRead = async (id: string) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications(prev => 
        prev.map(n => n.id === id ? { ...n, isRead: true } : n)
      );
    } catch (err) {
      toast.error('Failed to mark notification as read');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      toast.success('All marked as read');
    } catch (err) {
      toast.error('Failed to mark all as read');
    }
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const formatTimeAgo = (dateStr: string) => {
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return new Date(dateStr).toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  return (
    <header className={`topbar ${collapsed ? 'sidebar-collapsed' : ''}`}>
      {/* Hamburger Menu Toggle */}
      <button 
        className="mobile-menu-btn"
        onClick={() => setCollapsed(!collapsed)}
        title="Toggle Menu"
      >
        <Menu size={18} />
      </button>

      {/* Search Bar Placeholder */}
      <div className="flex items-center relative w-full max-w-xs">
        <Search size={16} className="absolute left-3 text-muted" />
        <input 
          type="text" 
          placeholder="Search projects, tasks..." 
          className="input pl-9"
          style={{ paddingLeft: '34px' }}
          readOnly
          onClick={() => toast('Global search is under development. Search filters are available in Projects and Tasks views!')}
        />
      </div>

      <div style={{ flex: 1 }} />

      {/* Actions */}
      <div className="flex items-center gap-3">
        {/* Theme Toggle */}
        <button 
          onClick={toggleTheme} 
          className="btn btn-ghost btn-icon"
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {/* Notifications Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button 
            onClick={() => setDropdownOpen(!dropdownOpen)} 
            className="btn btn-ghost btn-icon relative"
            title="Notifications"
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span 
                className="flex items-center justify-center bg-danger text-white rounded-full font-bold"
                style={{ 
                  position: 'absolute', 
                  top: -2, right: -2, 
                  backgroundColor: 'var(--color-danger)', 
                  width: 14, height: 14, 
                  fontSize: 8,
                  border: '1.5px solid var(--bg-sidebar)'
                }}
              >
                {unreadCount}
              </span>
            )}
          </button>

          {/* Dropdown Menu */}
          {dropdownOpen && (
            <div 
              className="card p-3 flex-col flex"
              style={{
                position: 'absolute',
                top: '100%',
                right: 0,
                marginTop: 8,
                width: 320,
                maxHeight: 380,
                overflowY: 'auto',
                zIndex: 1000,
                boxShadow: 'var(--shadow-lg)',
                background: 'var(--bg-surface)'
              }}
            >
              <div className="flex justify-between items-center pb-2 border-b border-color mb-2">
                <span className="font-semibold text-xs text-secondary">Notifications</span>
                {unreadCount > 0 && (
                  <button 
                    onClick={handleMarkAllRead}
                    className="text-primary hover:underline font-semibold flex items-center gap-1"
                    style={{ fontSize: 10, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-primary)' }}
                  >
                    <CheckCheck size={12} /> Mark all read
                  </button>
                )}
              </div>

              <div className="flex-col gap-2 overflow-y-auto flex" style={{ maxHeight: 300 }}>
                {notifications.length > 0 ? (
                  notifications.map((notif) => (
                    <div 
                      key={notif.id}
                      onClick={() => !notif.isRead && handleMarkAsRead(notif.id)}
                      className={`p-2.5 rounded-lg border border-transparent transition cursor-pointer flex-col flex ${
                        notif.isRead ? 'hover:bg-hover' : 'bg-surface-2 hover:bg-hover'
                      }`}
                      style={{ 
                        backgroundColor: notif.isRead ? 'transparent' : 'var(--bg-surface-2)',
                        borderLeft: notif.isRead ? '2px solid transparent' : '2px solid var(--color-primary)'
                      }}
                    >
                      <div className="flex justify-between items-start gap-1">
                        <span className="font-semibold text-xs leading-normal" style={{ color: 'var(--text-primary)' }}>
                          {notif.title}
                        </span>
                        <span className="text-muted flex items-center gap-0.5" style={{ fontSize: 9 }}>
                          <Clock size={9} />
                          {formatTimeAgo(notif.createdAt)}
                        </span>
                      </div>
                      <p className="text-secondary text-xs mt-1 leading-normal" style={{ fontSize: 11 }}>
                        {notif.message}
                      </p>
                    </div>
                  ))
                ) : (
                  <div className="text-center text-muted p-8 text-xs font-medium">
                    No notifications yet
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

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
