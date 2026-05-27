import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../context/AuthContext';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import './JobDetailPage.css';

export default function JobDetailPage() {
  const { id } = useParams();
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [hasApplied, setHasApplied] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    fetchJob();
    if (isAuthenticated && user?.role === 'jobseeker') checkApplicationStatus();
  }, [id]);

  const fetchJob = async () => {
    try {
      const { data } = await api.get(`/jobs/${id}`);
      setJob(data.job);
    } catch {
      toast.error('Job not found');
      navigate('/jobs');
    } finally {
      setLoading(false);
    }
  };

  const checkApplicationStatus = async () => {
    try {
      const { data } = await api.get('/applications/my');
      const applied = data.applications?.some(a => a.jobId?._id === id || a.jobId === id);
      setHasApplied(applied);
      const profileData = await api.get('/seeker/profile');
      setIsSaved(profileData.data.profile?.savedJobs?.includes(id));
    } catch {}
  };

  const handleApply = async () => {
    if (!isAuthenticated) return navigate('/login');
    if (user.role !== 'jobseeker') return toast.error('Only job seekers can apply');
    setApplying(true);
    try {
      await api.post(`/applications/${id}`, { coverLetter });
      setHasApplied(true);
      setShowModal(false);
      toast.success('Application submitted successfully! 🎉');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Application failed');
    } finally {
      setApplying(false);
    }
  };

  const toggleSave = async () => {
    if (!isAuthenticated) return navigate('/login');
    try {
      const { data } = await api.post(`/seeker/saved-jobs/${id}`);
      setIsSaved(data.saved);
      toast.success(data.message);
    } catch { toast.error('Failed'); }
  };

  if (loading) return <div className="page-loader"><div className="spinner" /></div>;
  if (!job) return null;

  const emp = job.employerProfile;
  const isDeadlinePassed = job.deadline && new Date() > new Date(job.deadline);

  return (
    <div className="job-detail">
      <div className="container">
        <Link to="/jobs" className="job-detail__back">← Back to Jobs</Link>

        <div className="job-detail__grid">
          {/* Main content */}
          <div className="job-detail__main">

            {/* Header */}
            <div className="card job-detail__header-card">
              <div className="job-detail__company-row">
                <div className="job-detail__logo">
                  {emp?.logoURL
                    ? <img src={emp.logoURL} alt={emp.companyName} />
                    : <span>{emp?.companyName?.charAt(0) || 'C'}</span>
                  }
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <h2 style={{ fontSize: '1.05rem', color: 'var(--text-muted)' }}>{emp?.companyName}</h2>
                    {emp?.isVerified && <span className="badge badge-success" style={{ fontSize: '0.75rem' }}>✅ Verified</span>}
                  </div>
                  <span style={{ fontSize: '0.88rem', color: 'var(--text-light)' }}>📍 {emp?.location || job.location}</span>
                </div>
              </div>

              <h1 className="job-detail__title">{job.title}</h1>

              <div className="job-detail__meta-chips">
                <span className={`badge ${job.jobType === 'remote' ? 'badge-success' : 'badge-primary'}`}>{job.jobType}</span>
                <span className="badge badge-neutral">{job.experienceLevel}</span>
                <span className="badge badge-accent">{job.category}</span>
                {job.isRemote && <span className="badge badge-success">Remote</span>}
              </div>

              <div className="job-detail__info-grid">
                <div className="job-detail__info-item">
                  <span className="job-detail__info-icon">📍</span>
                  <div>
                    <strong>Location</strong>
                    <span>{job.location}</span>
                  </div>
                </div>
                {job.salary?.min && (
                  <div className="job-detail__info-item">
                    <span className="job-detail__info-icon">💰</span>
                    <div>
                      <strong>Salary</strong>
                      <span>NPR {job.salary.min.toLocaleString()}{job.salary.max ? `–${job.salary.max.toLocaleString()}` : '+'} / {job.salary.period}</span>
                    </div>
                  </div>
                )}
                {job.deadline && (
                  <div className="job-detail__info-item">
                    <span className="job-detail__info-icon">📅</span>
                    <div>
                      <strong>Deadline</strong>
                      <span style={{ color: isDeadlinePassed ? 'var(--danger)' : 'inherit' }}>
                        {isDeadlinePassed ? '⛔ Expired' : new Date(job.deadline).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                )}
                <div className="job-detail__info-item">
                  <span className="job-detail__info-icon">👥</span>
                  <div>
                    <strong>Applicants</strong>
                    <span>{job.totalApplications || 0} applied</span>
                  </div>
                </div>
              </div>

              {/* Skills */}
              {job.skills?.length > 0 && (
                <div className="job-detail__skills">
                  <strong>Required Skills</strong>
                  <div className="job-detail__skills-list">
                    {job.skills.map(s => <span key={s} className="tag">{s}</span>)}
                  </div>
                </div>
              )}
            </div>

            {/* Description */}
            <div className="card">
              <h2 className="section-heading">Job Description</h2>
              <div className="job-detail__content">
                {job.description?.split('\n').map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>
            </div>

            {/* Requirements */}
            {job.requirements && (
              <div className="card">
                <h2 className="section-heading">Requirements</h2>
                <div className="job-detail__content">
                  {job.requirements?.split('\n').map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </div>
              </div>
            )}

            {/* Responsibilities */}
            {job.responsibilities && (
              <div className="card">
                <h2 className="section-heading">Responsibilities</h2>
                <div className="job-detail__content">
                  {job.responsibilities?.split('\n').map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="job-detail__sidebar">

            {/* Apply card */}
            <div className="card job-detail__apply-card">
              {hasApplied ? (
                <div className="job-detail__applied">
                  <span>✅</span>
                  <strong>Already Applied</strong>
                  <p>You submitted this application. Check your <Link to="/seeker/applications">applications</Link>.</p>
                </div>
              ) : isDeadlinePassed ? (
                <div className="job-detail__applied">
                  <span>⛔</span>
                  <strong>Deadline Passed</strong>
                  <p>Applications for this job are closed.</p>
                </div>
              ) : (
                <>
                  <button
                    className="btn btn-primary"
                    style={{ width: '100%', fontSize: '1rem', padding: '14px' }}
                    onClick={() => isAuthenticated ? setShowModal(true) : navigate('/login')}
                  >
                    {isAuthenticated ? 'Apply Now →' : 'Login to Apply'}
                  </button>
                  {isAuthenticated && user?.role === 'jobseeker' && (
                    <button
                      className={`btn ${isSaved ? 'btn-danger' : 'btn-outline'}`}
                      style={{ width: '100%', marginTop: 10 }}
                      onClick={toggleSave}
                    >
                      {isSaved ? '♥ Unsave Job' : '♡ Save Job'}
                    </button>
                  )}
                </>
              )}
            </div>

            {/* Company info */}
            {emp && (
              <div className="card">
                <h3 style={{ marginBottom: 16 }}>About the Company</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                  <div className="job-detail__logo job-detail__logo--sm">
                    {emp.logoURL ? <img src={emp.logoURL} alt="" /> : <span>{emp.companyName?.charAt(0)}</span>}
                  </div>
                  <div>
                    <strong style={{ fontSize: '0.95rem' }}>{emp.companyName}</strong>
                    {emp.isVerified && <div><span className="badge badge-success" style={{ fontSize: '0.72rem' }}>✅ Verified</span></div>}
                  </div>
                </div>
                {emp.companyDescription && (
                  <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: 14 }}>
                    {emp.companyDescription?.slice(0, 200)}{emp.companyDescription?.length > 200 ? '…' : ''}
                  </p>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  {emp.industry && <span>🏭 {emp.industry}</span>}
                  {emp.companySize && <span>👥 {emp.companySize} employees</span>}
                  {emp.location && <span>📍 {emp.location}</span>}
                  {emp.website && <a href={emp.website} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)' }}>🌐 {emp.website}</a>}
                </div>
              </div>
            )}

            {/* Report */}
            <div className="card" style={{ background: '#fafafa', border: '1px dashed var(--border)' }}>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                🚩 Something wrong with this listing? <button style={{ background: 'none', border: 'none', color: 'var(--danger)', fontSize: '0.82rem', cursor: 'pointer' }}>Report this job</button>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Apply Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal__header">
              <h2>Apply for {job.title}</h2>
              <button className="modal__close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal__body">
              <p style={{ color: 'var(--text-muted)', marginBottom: 20, fontSize: '0.92rem' }}>
                at <strong>{emp?.companyName}</strong> • {job.location}
              </p>
              <div className="form-group">
                <label className="form-label">Cover Letter (optional)</label>
                <textarea
                  className="form-textarea"
                  rows="6"
                  placeholder="Briefly tell the employer why you're a great fit for this role..."
                  value={coverLetter}
                  onChange={e => setCoverLetter(e.target.value)}
                  maxLength={2000}
                />
                <span style={{ fontSize: '0.78rem', color: 'var(--text-light)', textAlign: 'right', display: 'block' }}>
                  {coverLetter.length}/2000
                </span>
              </div>
              <div style={{ background: 'var(--primary-light)', borderRadius: 'var(--radius-sm)', padding: '12px 16px', fontSize: '0.85rem', color: 'var(--primary)', marginBottom: 20 }}>
                ℹ️ Your resume and profile will be shared with the employer.
              </div>
            </div>
            <div className="modal__footer">
              <button className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleApply} disabled={applying}>
                {applying ? 'Submitting…' : 'Submit Application →'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
