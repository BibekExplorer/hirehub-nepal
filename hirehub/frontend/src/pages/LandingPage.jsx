import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './LandingPage.css';

const CATEGORIES = [
  { icon: '💻', label: 'IT & Technology' },
  { icon: '📊', label: 'Finance & Accounting' },
  { icon: '📣', label: 'Marketing & Sales' },
  { icon: '🏥', label: 'Healthcare' },
  { icon: '🎓', label: 'Education' },
  { icon: '⚙️', label: 'Engineering' },
  { icon: '🎨', label: 'Design & Creative' },
  { icon: '⚖️', label: 'Legal' },
];

const FEATURES = [
  {
    icon: '🤖',
    title: 'AI-Powered Job Matching',
    desc: 'Our behavior-based recommendation engine analyzes your skills, activity, and interests to surface the most relevant opportunities.',
  },
  {
    icon: '🎥',
    title: 'Video Introductions',
    desc: 'Stand out with a short video resume. Let employers see your personality before the interview.',
  },
  {
    icon: '📈',
    title: 'Smart Resume Scorer',
    desc: 'Get an instant score and actionable feedback on your resume to maximize your chances.',
  },
  {
    icon: '✅',
    title: 'Verified Employers',
    desc: 'Every employer on HireHub Nepal is verified by our admin team — no scams, no fake listings.',
  },
  {
    icon: '🗂️',
    title: 'Categorized Matching',
    desc: 'Structured skill and experience categorization makes employer–candidate matching faster and more accurate.',
  },
  {
    icon: '🔔',
    title: 'Real-Time Notifications',
    desc: 'Know instantly when your application status changes or a new matching job is posted.',
  },
];

const STATS = [
  { value: '10,000+', label: 'Job Seekers' },
  { value: '500+', label: 'Verified Employers' },
  { value: '3,200+', label: 'Active Jobs' },
  { value: '8,400+', label: 'Placements' },
];

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="landing">
      {/* ─── Hero ─────────────────────────────────────────────────────────── */}
      <section className="hero">
        <div className="hero__bg-shapes">
          <div className="hero__shape hero__shape--1" />
          <div className="hero__shape hero__shape--2" />
          <div className="hero__shape hero__shape--3" />
        </div>
        <div className="container hero__inner">
          <div className="hero__text fade-up">
            <span className="hero__eyebrow">🇳🇵 Nepal's Smartest Job Portal</span>
            <h1 className="hero__title">
              Find Your Dream Job <br />
              <span className="hero__title-accent">Faster & Smarter</span>
            </h1>
            <p className="hero__subtitle">
              HireHub Nepal connects talented professionals with verified employers through
              AI-powered matching, video resumes, and intelligent career tools — built for Nepal's job market.
            </p>
            <div className="hero__cta">
              {isAuthenticated ? (
                <Link
                  to={user.role === 'employer' ? '/employer/dashboard' : user.role === 'admin' ? '/admin/dashboard' : '/seeker/dashboard'}
                  className="btn btn-primary btn-lg"
                >
                  Go to Dashboard →
                </Link>
              ) : (
                <>
                  <Link to="/register" className="btn btn-primary btn-lg">Get Started Free</Link>
                  <Link to="/jobs" className="btn btn-outline btn-lg">Browse Jobs</Link>
                </>
              )}
            </div>
            <div className="hero__trust">
              <span>🔒 Verified employers</span>
              <span>⚡ Instant notifications</span>
              <span>🆓 Free for job seekers</span>
            </div>
          </div>
          <div className="hero__visual fade-up" style={{ animationDelay: '0.15s' }}>
            <div className="hero__card hero__card--main">
              <div className="hero__card-top">
                <div className="hero__card-logo">N</div>
                <div>
                  <strong>Nepal Bank Limited</strong>
                  <span>✅ Verified</span>
                </div>
              </div>
              <h3 className="hero__card-title">Senior Software Engineer</h3>
              <div className="hero__card-tags">
                <span className="tag">React.js</span>
                <span className="tag">Node.js</span>
                <span className="tag">MongoDB</span>
              </div>
              <div className="hero__card-footer">
                <span>📍 Kathmandu</span>
                <span>💰 NPR 80,000–120,000</span>
              </div>
            </div>
            <div className="hero__card hero__card--float hero__card--float-1">
              <span>🎯</span>
              <div>
                <strong>98% Match</strong>
                <p>Based on your skills</p>
              </div>
            </div>
            <div className="hero__card hero__card--float hero__card--float-2">
              <span>📬</span>
              <div>
                <strong>Shortlisted!</strong>
                <p>Senior Dev at Yatri Motors</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Stats ────────────────────────────────────────────────────────── */}
      <section className="stats-bar">
        <div className="container stats-bar__inner">
          {STATS.map((s, i) => (
            <div key={i} className="stats-bar__item">
              <strong>{s.value}</strong>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ─── Categories ───────────────────────────────────────────────────── */}
      <section className="section">
        <div className="container">
          <div className="section__header">
            <h2>Explore by Category</h2>
            <p>Find jobs tailored to your field</p>
          </div>
          <div className="categories-grid">
            {CATEGORIES.map((cat, i) => (
              <Link key={i} to={`/jobs?category=${encodeURIComponent(cat.label)}`} className="category-card">
                <span className="category-card__icon">{cat.icon}</span>
                <span className="category-card__label">{cat.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Features ─────────────────────────────────────────────────────── */}
      <section className="section section--alt">
        <div className="container">
          <div className="section__header">
            <h2>Why HireHub Nepal?</h2>
            <p>We've built features that actually matter for Nepal's job market</p>
          </div>
          <div className="features-grid">
            {FEATURES.map((f, i) => (
              <div key={i} className="feature-card">
                <div className="feature-card__icon">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Dual CTA ─────────────────────────────────────────────────────── */}
      <section className="section">
        <div className="container">
          <div className="dual-cta">
            <div className="dual-cta__card dual-cta__card--seeker">
              <span className="dual-cta__emoji">🎯</span>
              <h3>Looking for a Job?</h3>
              <p>Create your free profile, upload your resume, record a video intro, and let AI find the best matches for you.</p>
              <Link to="/register?role=jobseeker" className="btn btn-primary">Join as Job Seeker</Link>
            </div>
            <div className="dual-cta__card dual-cta__card--employer">
              <span className="dual-cta__emoji">🏢</span>
              <h3>Hiring Talent?</h3>
              <p>Post jobs, filter candidates by skills and experience, and find your next great hire with our intelligent matching engine.</p>
              <Link to="/register?role=employer" className="btn btn-accent">Post Jobs as Employer</Link>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Footer ───────────────────────────────────────────────────────── */}
      <footer className="footer">
        <div className="container footer__inner">
          <div className="footer__brand">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: 'linear-gradient(135deg, var(--primary), #4f46e5)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 900 }}>H</div>
              <strong style={{ fontFamily: 'var(--font-heading)', fontSize: '1.1rem' }}>HireHub Nepal</strong>
            </div>
            <p>Nepal's modern job recruitment and career support platform.</p>
          </div>
          <div className="footer__links">
            <div>
              <h4>For Job Seekers</h4>
              <Link to="/jobs">Browse Jobs</Link>
              <Link to="/register?role=jobseeker">Create Profile</Link>
            </div>
            <div>
              <h4>For Employers</h4>
              <Link to="/register?role=employer">Post Jobs</Link>
              <Link to="/employer/dashboard">Dashboard</Link>
            </div>
          </div>
        </div>
        <div className="footer__bottom">
          <p>© {new Date().getFullYear()} HireHub Nepal. Built for Nepal's job market.</p>
        </div>
      </footer>
    </div>
  );
}
