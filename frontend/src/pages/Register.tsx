import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import toast from 'react-hot-toast';
import { Lock, Mail, User as UserIcon, Shield } from 'lucide-react';

const Register: React.FC = () => {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'ADMIN' | 'PM' | 'MEMBER'>('MEMBER');
  const [loading, setLoading] = useState(false);

  // If already logged in, redirect to dashboard
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password || !role) {
      toast.error('Please fill in all fields');
      return;
    }

    if (password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/auth/register', {
        name,
        email,
        password,
        role,
      });
      const { token, user } = response.data;
      login(token, user);
      toast.success(`Welcome to Linear, ${user.name}!`);
      navigate('/', { replace: true });
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || 'Registration failed';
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

        <h2 className="text-gradient text-xl font-semibold text-center mb-2">Create Workspace Account</h2>
        <p className="text-secondary text-xs text-center mb-6">Create a new profile and join collaboration teams.</p>

        <form onSubmit={handleSubmit} className="flex-col gap-4 flex">
          {/* Full Name */}
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <div className="relative">
              <UserIcon size={16} className="absolute left-3 text-muted" style={{ top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                placeholder="Morgan Freeman"
                className="input"
                style={{ paddingLeft: 34 }}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                disabled={loading}
              />
            </div>
          </div>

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
            <label className="form-label">Password (Min. 6 chars)</label>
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

          {/* Role selection */}
          <div className="form-group">
            <label className="form-label">Workspace Role</label>
            <div className="relative">
              <Shield size={16} className="absolute left-3 text-muted" style={{ top: '50%', transform: 'translateY(-50%)' }} />
              <select
                className="input cursor-pointer"
                style={{ paddingLeft: 34 }}
                value={role}
                onChange={(e) => setRole(e.target.value as any)}
                required
                disabled={loading}
              >
                <option value="MEMBER">Team Member</option>
                <option value="PM">Project Manager (PM)</option>
                <option value="ADMIN">Administrator</option>
              </select>
            </div>
          </div>

          {/* Submit */}
          <button type="submit" className="btn btn-primary w-full mt-2" disabled={loading}>
            {loading ? <div className="spinner" style={{ borderTopColor: '#fff', width: 16, height: 16 }} /> : 'Create Account'}
          </button>
        </form>

        {/* Login redirect */}
        <div className="text-center mt-6">
          <span className="text-secondary text-xs">
            Already have an account?{' '}
            <Link to="/login" className="font-medium hover:underline" style={{ color: 'var(--color-primary)' }}>
              Sign In
            </Link>
          </span>
        </div>
      </div>
    </div>
  );
};

export default Register;
