import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../context/AuthContext';
import toast from 'react-hot-toast';

const JOB_STATUS_COLORS = {
  pending: 'badge-warning', approved: 'badge-success',
  rejected: 'badge-danger', closed: 'badge-neutral',
};

export default function EmployerDashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showJobForm, setShowJobForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [jobForm, setJobForm] = useState({
    title: '', description: '', category: '', jobType: 'full-time',
    experienceLevel: 'junior', location: '', skills: '',
    'salary.min': '', 'salary.max': '', deadline: '',
  });

  useEffect(() => {
    Promise.all([
      api.get('/employer/profile').then(r => setProfile(r.data.profile)),
      api.get('/jobs/my-listings').then(r => setJobs(r.data.jobs || [])),
    ]).finally(() => setLoading(false));
  }, []);

  const handlePostJob = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...jobForm,
        skills: jobForm.skills.split(',').map(s => s.trim()).filter(Boolean),
        salary: { min: Number(jobForm['salary.min']), max: Number(jobForm['salary.max']), currency: 'NPR', period: 'monthly' },
      };
      delete payload['salary.min']; delete payload['salary.max'];
      const { data } = await api.post('/jobs', payload);
      setJobs(prev => [data.job, ...prev]);
      setShowJobForm(false);
      toast.success('Job posted! Pending admin approval.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to post job');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="page-loader"><div className="spinner" /></div>;

  const pendingJobs = jobs.filter(j => j.status === 'pending').length;
  const approvedJobs = jobs.filter(j => j.status === 'approved').length;
  const totalApplicants = jobs.reduce((acc, j) => acc + (j.totalApplications || 0), 0);

  return (
    <div style={{ paddingTop: 88, paddingBottom: 60, minHeight: '100vh' }}>
      <div className="container">
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32, flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1 style={{ fontSize: '1.8rem', marginBottom: 4 }}>
              {profile?.companyName || user.name} {profile?.verificationBadge && <span title="Verified Employer">✅</span>}
            </h1>
            <p style={{ color: 'var(--text-muted)' }}>
              {user.isVerified ? 'Verified Employer' : '⚠️ Pending admin verification — you cannot post jobs yet'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <Link to="/employer/profile" className="btn btn-outline">Edit Profile</Link>
            {user.isVerified && (
              <button className="btn btn-primary" onClick={() => setShowJobForm(true)}>+ Post a Job</button>
            )}
          </div>
        </div>

        {/* Stats row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 32 }}>
          {[
            { label: 'Total Jobs', value: jobs.length, icon: '📋' },
            { label: 'Approved', value: approvedJobs, icon: '✅' },
            { label: 'Pending Review', value: pendingJobs, icon: '⏳' },
            { label: 'Total Applicants', value: totalApplicants, icon: '👥' },
          ].map((s, i) => (
            <div key={i} className="card" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.8rem', marginBottom: 8 }}>{s.icon}</div>
              <div style={{ fontSize: '1.8rem', fontFamily: 'var(--font-heading)', fontWeight: 800, color: 'var(--primary)' }}>{s.value}</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Job Post Form */}
        {showJobForm && (
          <div className="card" style={{ marginBottom: 28 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
              <h2>Post a New Job</h2>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowJobForm(false)}>✕ Cancel</button>
            </div>
            <form onSubmit={handlePostJob}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="form-group" style={{ gridColumn: '1/-1' }}>
                  <label className="form-label">Job Title *</label>
                  <input className="form-input" placeholder="e.g. Senior React Developer"
                    value={jobForm.title} onChange={e => setJobForm({ ...jobForm, title: e.target.value })} required />
                </div>
                <div className="form-group" style={{ gridColumn: '1/-1' }}>
                  <label className="form-label">Job Description *</label>
                  <textarea className="form-textarea" rows="5" placeholder="Describe the role, responsibilities, and what you're looking for..."
                    value={jobForm.description} onChange={e => setJobForm({ ...jobForm, description: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select className="form-select" value={jobForm.category} onChange={e => setJobForm({ ...jobForm, category: e.target.value })} required>
                    <option value="">Select category</option>
                    {['IT & Technology','Finance & Accounting','Marketing & Sales','Healthcare','Education','Engineering','Design & Creative','HR & Administration','Legal','Customer Service','Other'].map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Job Type *</label>
                  <select className="form-select" value={jobForm.jobType} onChange={e => setJobForm({ ...jobForm, jobType: e.target.value })}>
                    {['full-time','part-time','contract','internship','remote'].map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Experience Level *</label>
                  <select className="form-select" value={jobForm.experienceLevel} onChange={e => setJobForm({ ...jobForm, experienceLevel: e.target.value })}>
                    {['fresher','junior','mid','senior','lead'].map(l => <option key={l}>{l}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Location *</label>
                  <input className="form-input" placeholder="e.g. Kathmandu, Nepal"
                    value={jobForm.location} onChange={e => setJobForm({ ...jobForm, location: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Min Salary (NPR)</label>
                  <input className="form-input" type="number" placeholder="50000"
                    value={jobForm['salary.min']} onChange={e => setJobForm({ ...jobForm, 'salary.min': e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Max Salary (NPR)</label>
                  <input className="form-input" type="number" placeholder="100000"
                    value={jobForm['salary.max']} onChange={e => setJobForm({ ...jobForm, 'salary.max': e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Application Deadline</label>
                  <input className="form-input" type="date"
                    value={jobForm.deadline} onChange={e => setJobForm({ ...jobForm, deadline: e.target.value })} />
                </div>
                <div className="form-group" style={{ gridColumn: '1/-1' }}>
                  <label className="form-label">Required Skills (comma-separated)</label>
                  <input className="form-input" placeholder="React, Node.js, MongoDB, REST API"
                    value={jobForm.skills} onChange={e => setJobForm({ ...jobForm, skills: e.target.value })} />
                </div>
              </div>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Posting…' : '📤 Post Job for Review'}
              </button>
            </form>
          </div>
        )}

        {/* Job Listings */}
        <div className="card">
          <h2 style={{ marginBottom: 20 }}>Your Job Listings</h2>
          {jobs.length === 0 ? (
            <div className="empty-state">
              <span>📋</span>
              <p>No jobs posted yet. {user.isVerified ? 'Post your first job above!' : 'Wait for account verification.'}</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {jobs.map(job => (
                <div key={job._id} style={{ padding: '18px 20px', border: '1.5px solid var(--border)', borderRadius: 'var(--radius-md)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                      <strong style={{ fontSize: '1rem' }}>{job.title}</strong>
                      <span className={`badge ${JOB_STATUS_COLORS[job.status]}`}>{job.status}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 16, fontSize: '0.85rem', color: 'var(--text-muted)', flexWrap: 'wrap' }}>
                      <span>📍 {job.location}</span>
                      <span>⚙️ {job.jobType}</span>
                      <span>👥 {job.totalApplications || 0} applicants</span>
                      <span>👁️ {job.views || 0} views</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 10 }}>
                    {job.status === 'approved' && (
                      <Link to={`/employer/applications/${job._id}`} className="btn btn-primary btn-sm">
                        View Applicants ({job.totalApplications || 0})
                      </Link>
                    )}
                    <Link to={`/jobs/${job._id}`} className="btn btn-ghost btn-sm">Preview</Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
