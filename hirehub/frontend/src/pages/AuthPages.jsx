import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import './AuthPages.css';

// ─── LOGIN ────────────────────────────────────────────────────────────────────
export function LoginPage() {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated) redirectByRole(user.role, navigate);
  }, [isAuthenticated]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const u = await login(form.email, form.password);
      toast.success(`Welcome back, ${u.name.split(' ')[0]}!`);
      redirectByRole(u.role, navigate);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-page__visual">
        <div className="auth-page__visual-content">
          <h2>Welcome back to <br /><span>HireHub Nepal</span></h2>
          <p>Nepal's smartest job recruitment platform</p>
          <div className="auth-page__badges">
            <span>✅ Verified Employers</span>
            <span>🤖 AI Job Matching</span>
            <span>📊 Resume Scoring</span>
          </div>
        </div>
      </div>
      <div className="auth-page__form-side">
        <div className="auth-card">
          <Link to="/" className="auth-card__back">← Back to home</Link>
          <h1>Sign in</h1>
          <p className="auth-card__sub">Don't have an account? <Link to="/register">Register here</Link></p>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                type="email" className="form-input" placeholder="you@example.com"
                value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
                required autoFocus
              />
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                type="password" className="form-input" placeholder="••••••••"
                value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}
                required
              />
            </div>
            <div className="auth-card__forgot">
              <Link to="/forgot-password">Forgot password?</Link>
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
              {loading ? 'Signing in…' : 'Sign In →'}
            </button>
          </form>

          <div className="auth-card__demo">
            <p>Demo accounts:</p>
            <div className="auth-card__demo-btns">
              <button className="btn btn-ghost btn-sm" onClick={() => setForm({ email: 'seeker@demo.com', password: 'demo123' })}>Job Seeker</button>
              <button className="btn btn-ghost btn-sm" onClick={() => setForm({ email: 'employer@demo.com', password: 'demo123' })}>Employer</button>
              <button className="btn btn-ghost btn-sm" onClick={() => setForm({ email: 'admin@demo.com', password: 'demo123' })}>Admin</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── REGISTER ─────────────────────────────────────────────────────────────────
export function RegisterPage() {
  const { register, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: '',
    role: searchParams.get('role') || 'jobseeker', companyName: '',
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated) redirectByRole(user.role, navigate);
  }, [isAuthenticated]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      return toast.error('Passwords do not match');
    }
    if (form.password.length < 6) {
      return toast.error('Password must be at least 6 characters');
    }
    setLoading(true);
    try {
      const u = await register(form);
      toast.success('Account created! Welcome to HireHub Nepal 🎉');
      redirectByRole(u.role, navigate);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-page__visual">
        <div className="auth-page__visual-content">
          <h2>Join <span>HireHub Nepal</span></h2>
          <p>Start your journey — it's completely free for job seekers</p>
          <div className="auth-page__badges">
            <span>🆓 Free for seekers</span>
            <span>🎯 AI Recommendations</span>
            <span>🔒 Secure & Private</span>
          </div>
        </div>
      </div>
      <div className="auth-page__form-side">
        <div className="auth-card">
          <Link to="/" className="auth-card__back">← Back to home</Link>
          <h1>Create account</h1>
          <p className="auth-card__sub">Already have one? <Link to="/login">Sign in</Link></p>

          {/* Role selector */}
          <div className="role-selector">
            {['jobseeker', 'employer'].map(role => (
              <button
                key={role}
                type="button"
                className={`role-btn ${form.role === role ? 'role-btn--active' : ''}`}
                onClick={() => setForm({ ...form, role })}
              >
                {role === 'jobseeker' ? '🎯 Job Seeker' : '🏢 Employer'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input type="text" className="form-input" placeholder="Bibek Singh Bhandari"
                value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
            </div>
            {form.role === 'employer' && (
              <div className="form-group">
                <label className="form-label">Company Name</label>
                <input type="text" className="form-input" placeholder="Your Company Ltd."
                  value={form.companyName} onChange={e => setForm({ ...form, companyName: e.target.value })} required />
              </div>
            )}
            <div className="form-group">
              <label className="form-label">Email</label>
              <input type="email" className="form-input" placeholder="you@example.com"
                value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <input type="password" className="form-input" placeholder="Min. 6 characters"
                value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Confirm Password</label>
              <input type="password" className="form-input" placeholder="Repeat password"
                value={form.confirmPassword} onChange={e => setForm({ ...form, confirmPassword: e.target.value })} required />
            </div>
            {form.role === 'employer' && (
              <div className="auth-card__notice">
                <span>ℹ️</span>
                <p>Employer accounts require admin verification before you can post jobs. You'll be notified once verified.</p>
              </div>
            )}
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
              {loading ? 'Creating account…' : 'Create Account →'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

// ─── Helper ───────────────────────────────────────────────────────────────────
function redirectByRole(role, navigate) {
  if (role === 'jobseeker') navigate('/seeker/dashboard');
  else if (role === 'employer') navigate('/employer/dashboard');
  else if (role === 'admin') navigate('/admin/dashboard');
  else navigate('/');
}
