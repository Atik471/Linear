import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import toast from 'react-hot-toast';
import { Lock, Mail, Key } from 'lucide-react';

const Login: React.FC = () => {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  // If already logged in, redirect to dashboard
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/auth/login', { email, password });
      const { token, user } = response.data;
      login(token, user);
      toast.success(`Welcome back, ${user.name}!`);
      navigate('/', { replace: true });
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || 'Invalid email or password';
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (role: 'admin' | 'pm' | 'member') => {
    setLoading(true);
    let demoEmail = '';
    let demoPass = '';

    if (role === 'admin') {
      demoEmail = 'admin@linear.dev';
      demoPass = 'Admin@123';
    } else if (role === 'pm') {
      demoEmail = 'pm@linear.dev';
      demoPass = 'Pm@123';
    } else {
      demoEmail = 'member@linear.dev';
      demoPass = 'Member@123';
    }

    setEmail(demoEmail);
    setPassword(demoPass);

    try {
      const response = await api.post('/auth/login', { email: demoEmail, password: demoPass });
      const { token, user } = response.data;
      login(token, user);
      toast.success(`Logged in as Demo ${user.role}!`);
      navigate('/', { replace: true });
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || 'Demo login failed';
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-app" style={{ backgroundColor: 'var(--bg-app)', padding: 20 }}>
      <div className="card w-full max-w-md p-8" style={{ background: 'var(--bg-surface)' }}>
        {/* Brand */}
        <div className="flex items-center justify-center gap-3 mb-6">
          <div className="flex items-center justify-center bg-primary text-white font-bold rounded-lg" style={{ width: 36, height: 36, backgroundColor: 'var(--color-primary)' }}>
            L
          </div>
          <span className="font-semibold text-gradient text-2xl tracking-tight">
            Linear
          </span>
        </div>

        <h2 className="text-gradient text-xl font-semibold text-center mb-2">Sign In to Your Workspace</h2>
        <p className="text-secondary text-xs text-center mb-6">Enter your workspace credentials or select a demo role below.</p>

        <form onSubmit={handleSubmit} className="flex-col gap-4 flex">
          {/* Email */}
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <div className="relative">
              <Mail size={16} className="absolute left-3 text-muted" style={{ top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="email"
                placeholder="you@example.com"
                className="input"
                style={{ paddingLeft: 34 }}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
              />
            </div>
          </div>

          {/* Password */}
          <div className="form-group">
            <label className="form-label">Password</label>
            <div className="relative">
              <Lock size={16} className="absolute left-3 text-muted" style={{ top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="password"
                placeholder="••••••••"
                className="input"
                style={{ paddingLeft: 34 }}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
              />
            </div>
          </div>

          {/* Submit */}
          <button type="submit" className="btn btn-primary w-full mt-2" disabled={loading}>
            {loading ? <div className="spinner" style={{ borderTopColor: '#fff', width: 16, height: 16 }} /> : 'Sign In'}
          </button>
        </form>

        <div className="divider" />

        {/* Quick Demo Logins */}
        <div className="flex-col gap-2 flex">
          <span className="text-muted text-xs font-semibold uppercase tracking-wider text-center mb-1">
            Demo Shortcuts
          </span>
          <div className="flex gap-2 justify-between">
            <button
              onClick={() => handleQuickLogin('admin')}
              className="btn btn-secondary flex-1 text-xs px-2 flex"
              style={{ fontSize: 11 }}
              disabled={loading}
            >
              <Key size={12} /> Admin
            </button>
            <button
              onClick={() => handleQuickLogin('pm')}
              className="btn btn-secondary flex-1 text-xs px-2 flex"
              style={{ fontSize: 11 }}
              disabled={loading}
            >
              <Key size={12} /> PM
            </button>
            <button
              onClick={() => handleQuickLogin('member')}
              className="btn btn-secondary flex-1 text-xs px-2 flex"
              style={{ fontSize: 11 }}
              disabled={loading}
            >
              <Key size={12} /> Member
            </button>
          </div>
        </div>

        {/* Register redirect */}
        <div className="text-center mt-6">
          <span className="text-secondary text-xs">
            Don't have an account?{' '}
            <Link to="/register" className="font-medium hover:underline" style={{ color: 'var(--color-primary)' }}>
              Create an account
            </Link>
          </span>
        </div>
      </div>
    </div>
  );
};

export default Login;
