import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../context/AuthContext';
import './Navbar.css';

const BellIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
    <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
  </svg>
);

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      api.get('/notifications').then(({ data }) => setUnread(data.unread || 0)).catch(() => {});
    }
  }, [isAuthenticated, location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const getDashboardLink = () => {
    if (!user) return '/';
    if (user.role === 'jobseeker') return '/seeker/dashboard';
    if (user.role === 'employer') return '/employer/dashboard';
    if (user.role === 'admin') return '/admin/dashboard';
    return '/';
  };

  return (
    <nav className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`}>
      <div className="container navbar__inner">
        {/* Logo */}
        <Link to="/" className="navbar__logo">
          <span className="navbar__logo-icon">H</span>
          <span>HireHub <span className="navbar__logo-nepal">Nepal</span></span>
        </Link>

        {/* Desktop Nav */}
        <div className="navbar__links">
          <Link to="/jobs" className={`navbar__link ${location.pathname.startsWith('/jobs') ? 'active' : ''}`}>Browse Jobs</Link>
          {isAuthenticated && (
            <Link to={getDashboardLink()} className={`navbar__link ${location.pathname.includes('dashboard') ? 'active' : ''}`}>
              Dashboard
            </Link>
          )}
        </div>

        {/* Actions */}
        <div className="navbar__actions">
          {isAuthenticated ? (
            <>
              <Link to="/notifications" className="navbar__bell">
                <BellIcon />
                {unread > 0 && <span className="navbar__badge">{unread > 9 ? '9+' : unread}</span>}
              </Link>
              <div className="navbar__user">
                <div className="navbar__avatar">
                  {user.avatar ? (
                    <img src={user.avatar} alt={user.name} />
                  ) : (
                    <span>{user.name?.charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <div className="navbar__dropdown">
                  <div className="navbar__dropdown-header">
                    <strong>{user.name}</strong>
                    <span className="badge badge-primary" style={{ textTransform: 'capitalize', fontSize: '0.72rem' }}>{user.role}</span>
                  </div>
                  <Link to={getDashboardLink()} className="navbar__dropdown-item">Dashboard</Link>
                  {user.role === 'jobseeker' && <Link to="/seeker/profile" className="navbar__dropdown-item">My Profile</Link>}
                  {user.role === 'employer' && <Link to="/employer/profile" className="navbar__dropdown-item">Company Profile</Link>}
                  <Link to="/notifications" className="navbar__dropdown-item">Notifications {unread > 0 && <span className="badge badge-danger">{unread}</span>}</Link>
                  <hr style={{ margin: '8px 0', border: 'none', borderTop: '1px solid var(--border)' }} />
                  <button onClick={handleLogout} className="navbar__dropdown-item navbar__dropdown-item--danger">
                    Logout
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">Login</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Get Started</Link>
            </>
          )}

          {/* Hamburger */}
          <button className="navbar__hamburger" onClick={() => setMenuOpen(!menuOpen)}>
            <span /><span /><span />
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="navbar__mobile">
          <Link to="/jobs" onClick={() => setMenuOpen(false)}>Browse Jobs</Link>
          {isAuthenticated ? (
            <>
              <Link to={getDashboardLink()} onClick={() => setMenuOpen(false)}>Dashboard</Link>
              <Link to="/notifications" onClick={() => setMenuOpen(false)}>Notifications</Link>
              <button onClick={() => { handleLogout(); setMenuOpen(false); }}>Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={() => setMenuOpen(false)}>Login</Link>
              <Link to="/register" onClick={() => setMenuOpen(false)}>Register</Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}
