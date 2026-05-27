import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../context/AuthContext';
import toast from 'react-hot-toast';
import './SeekerDashboard.css';

const StatusBadge = ({ status }) => {
  const map = {
    applied: ['badge-neutral', 'Applied'],
    reviewed: ['badge-primary', 'Reviewed'],
    shortlisted: ['badge-success', '⭐ Shortlisted'],
    interview: ['badge-warning', '📅 Interview'],
    rejected: ['badge-danger', 'Rejected'],
    hired: ['badge-success', '🎊 Hired!'],
  };
  const [cls, label] = map[status] || ['badge-neutral', status];
  return <span className={`badge ${cls}`}>{label}</span>;
};

const ScoreRing = ({ score }) => {
  const r = 44; const circ = 2 * Math.PI * r;
  const dash = circ * (score / 100);
  const color = score >= 70 ? '#10b981' : score >= 40 ? '#f59e0b' : '#ef4444';

  return (
    <div className="score-ring" style={{ '--size': '110px' }}>
      <svg width="110" height="110" viewBox="0 0 110 110">
        <circle cx="55" cy="55" r={r} fill="none" stroke="var(--border)" strokeWidth="8" />
        <circle cx="55" cy="55" r={r} fill="none" stroke={color} strokeWidth="8"
          strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 1s ease' }}
        />
      </svg>
      <div className="score-ring__text" style={{ color }}>
        <strong>{score}</strong>
        <span>/ 100</span>
      </div>
    </div>
  );
};

export default function SeekerDashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [applications, setApplications] = useState([]);
  const [recommended, setRecommended] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scoring, setScoring] = useState(false);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const [profileRes, appsRes, recRes] = await Promise.all([
        api.get('/seeker/profile'),
        api.get('/applications/my'),
        api.get('/jobs/recommended'),
      ]);
      setProfile(profileRes.data.profile);
      setApplications(appsRes.data.applications?.slice(0, 5) || []);
      setRecommended(recRes.data.jobs?.slice(0, 4) || []);
    } catch (err) {
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleScoreResume = async () => {
    setScoring(true);
    try {
      const { data } = await api.post('/seeker/score-resume');
      setProfile(prev => ({ ...prev, resumeScore: data.resumeScore, resumeScoreDetails: data.resumeScoreDetails }));
      toast.success('Resume scored!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Scoring failed');
    } finally {
      setScoring(false);
    }
  };

  if (loading) return <div className="page-loader"><div className="spinner" /></div>;

  const completion = profile?.profileCompletion || 0;

  return (
    <div className="seeker-dash">
      <div className="container">
        {/* Header */}
        <div className="seeker-dash__header">
          <div>
            <h1>Good day, {user.name.split(' ')[0]}! 👋</h1>
            <p className="text-muted">Here's your career overview</p>
          </div>
          <div className="seeker-dash__header-actions">
            <Link to="/jobs" className="btn btn-primary">Browse Jobs</Link>
            <Link to="/seeker/profile" className="btn btn-outline">Edit Profile</Link>
          </div>
        </div>

        <div className="seeker-dash__grid">
          {/* Left column */}
          <div className="seeker-dash__main">

            {/* Profile Completion */}
            <div className="card seeker-dash__completion">
              <div className="seeker-dash__completion-top">
                <div>
                  <h3>Profile Completion</h3>
                  <p className="text-muted" style={{ fontSize: '0.9rem' }}>
                    {completion < 100 ? 'Complete your profile to get better job recommendations' : 'Your profile is complete 🎉'}
                  </p>
                </div>
                <strong style={{ fontSize: '1.5rem', color: completion > 70 ? 'var(--success)' : 'var(--primary)' }}>{completion}%</strong>
              </div>
              <div className="progress-bar">
                <div className="progress-bar__fill" style={{ width: `${completion}%` }} />
              </div>
              {completion < 100 && (
                <div className="seeker-dash__complete-tips">
                  {!profile?.bio && <Link to="/seeker/profile" className="tip-chip">+ Add Bio</Link>}
                  {!profile?.skills?.length && <Link to="/seeker/profile" className="tip-chip">+ Add Skills</Link>}
                  {!profile?.resumeURL && <Link to="/seeker/profile" className="tip-chip">+ Upload Resume</Link>}
                  {!profile?.videoURL && <Link to="/seeker/profile" className="tip-chip">+ Record Video Intro</Link>}
                </div>
              )}
            </div>

            {/* Recent Applications */}
            <div className="card">
              <div className="card-header">
                <h3>Recent Applications</h3>
                <Link to="/seeker/applications" className="btn btn-ghost btn-sm">View All</Link>
              </div>
              {applications.length === 0 ? (
                <div className="empty-state">
                  <span>📭</span>
                  <p>No applications yet. <Link to="/jobs">Browse jobs</Link> to start applying.</p>
                </div>
              ) : (
                <div className="application-list">
                  {applications.map(app => (
                    <div key={app._id} className="application-item">
                      <div className="application-item__company">
                        <div className="company-avatar">
                          {app.jobId?.employerProfile?.logoURL
                            ? <img src={app.jobId.employerProfile.logoURL} alt="" />
                            : <span>{app.jobId?.employerProfile?.companyName?.charAt(0) || 'C'}</span>
                          }
                        </div>
                        <div>
                          <strong>{app.jobId?.title || 'Job'}</strong>
                          <span>{app.jobId?.employerProfile?.companyName}</span>
                        </div>
                      </div>
                      <div className="application-item__meta">
                        <span className="text-muted" style={{ fontSize: '0.82rem' }}>
                          {new Date(app.appliedAt).toLocaleDateString()}
                        </span>
                        <StatusBadge status={app.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recommended Jobs */}
            <div className="card">
              <div className="card-header">
                <h3>Recommended For You 🤖</h3>
                <Link to="/jobs" className="btn btn-ghost btn-sm">See All Jobs</Link>
              </div>
              {recommended.length === 0 ? (
                <div className="empty-state">
                  <span>🔍</span>
                  <p>Complete your profile to get personalized job recommendations.</p>
                </div>
              ) : (
                <div className="recommended-grid">
                  {recommended.map(job => (
                    <Link key={job._id} to={`/jobs/${job._id}`} className="rec-job-card">
                      <div className="rec-job-card__top">
                        <div className="company-avatar company-avatar--sm">
                          {job.employerProfile?.logoURL
                            ? <img src={job.employerProfile.logoURL} alt="" />
                            : <span>{job.employerProfile?.companyName?.charAt(0) || 'C'}</span>
                          }
                        </div>
                        <span className={`badge ${job.jobType === 'remote' ? 'badge-success' : 'badge-primary'}`}>
                          {job.jobType}
                        </span>
                      </div>
                      <h4>{job.title}</h4>
                      <p className="text-muted rec-job-card__company">{job.employerProfile?.companyName}</p>
                      <div className="rec-job-card__footer">
                        <span>📍 {job.location}</span>
                        {job.salary?.min && (
                          <span>💰 NPR {(job.salary.min / 1000).toFixed(0)}k+</span>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right sidebar */}
          <div className="seeker-dash__sidebar">

            {/* Resume Score */}
            <div className="card seeker-dash__score-card">
              <h3>Resume Score</h3>
              {profile?.resumeScore != null ? (
                <>
                  <div style={{ display: 'flex', justifyContent: 'center', margin: '20px 0' }}>
                    <ScoreRing score={profile.resumeScore} />
                  </div>
                  {profile.resumeScoreDetails?.feedback?.slice(0, 2).map((fb, i) => (
                    <p key={i} className="score-feedback">{fb}</p>
                  ))}
                  <button className="btn btn-outline btn-sm" style={{ width: '100%', marginTop: 12 }}
                    onClick={handleScoreResume} disabled={scoring}>
                    {scoring ? 'Analyzing…' : 'Re-analyze'}
                  </button>
                </>
              ) : (
                <>
                  <p className="text-muted" style={{ fontSize: '0.9rem', marginBottom: 16 }}>
                    {profile?.resumeURL ? 'Click to analyze your resume' : 'Upload a resume first to get scored'}
                  </p>
                  <button className="btn btn-primary" style={{ width: '100%' }}
                    onClick={handleScoreResume} disabled={scoring || !profile?.resumeURL}>
                    {scoring ? 'Analyzing…' : '📊 Score My Resume'}
                  </button>
                </>
              )}
            </div>

            {/* Quick Stats */}
            <div className="card">
              <h3>Quick Stats</h3>
              <div className="quick-stats">
                <div className="quick-stat">
                  <strong>{applications.length}</strong>
                  <span>Applications</span>
                </div>
                <div className="quick-stat">
                  <strong>{applications.filter(a => a.status === 'shortlisted' || a.status === 'interview').length}</strong>
                  <span>Shortlisted</span>
                </div>
                <div className="quick-stat">
                  <strong>{profile?.savedJobs?.length || 0}</strong>
                  <span>Saved Jobs</span>
                </div>
                <div className="quick-stat">
                  <strong>{profile?.skills?.length || 0}</strong>
                  <span>Skills</span>
                </div>
              </div>
            </div>

            {/* Profile snapshot */}
            <div className="card seeker-dash__profile-snap">
              <div className="seeker-dash__avatar">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <strong>{user.name}</strong>
              <span className="text-muted">{profile?.headline || 'Add a headline'}</span>
              <div className="seeker-dash__skills">
                {profile?.skills?.slice(0, 5).map(s => (
                  <span key={s} className="tag">{s}</span>
                ))}
                {(profile?.skills?.length || 0) > 5 && (
                  <span className="tag">+{profile.skills.length - 5}</span>
                )}
              </div>
              <Link to="/seeker/profile" className="btn btn-outline btn-sm" style={{ width: '100%' }}>
                Edit Profile
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
