import React, { useState, useEffect } from 'react';
import { api } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [pendingEmployers, setPendingEmployers] = useState([]);
  const [pendingJobs, setPendingJobs] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    try {
      const [statsRes, empRes, jobsRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/employers/pending'),
        api.get('/admin/jobs/pending'),
      ]);
      setStats(statsRes.data.stats);
      setPendingEmployers(empRes.data.employers);
      setPendingJobs(jobsRes.data.jobs);
    } catch {
      toast.error('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  const verifyEmployer = async (userId, action) => {
    try {
      await api.put(`/admin/employers/${userId}/verify`, { action });
      setPendingEmployers(prev => prev.filter(e => e.userId._id !== userId));
      toast.success(`Employer ${action === 'approve' ? 'verified' : 'rejected'}!`);
    } catch {
      toast.error('Action failed');
    }
  };

  const reviewJob = async (jobId, action) => {
    try {
      await api.put(`/admin/jobs/${jobId}/review`, { action });
      setPendingJobs(prev => prev.filter(j => j._id !== jobId));
      toast.success(`Job ${action === 'approve' ? 'approved' : 'rejected'}!`);
    } catch {
      toast.error('Action failed');
    }
  };

  if (loading) return <div className="page-loader"><div className="spinner" /></div>;

  const TABS = ['overview', 'employers', 'jobs'];

  return (
    <div style={{ paddingTop: 88, paddingBottom: 60, minHeight: '100vh' }}>
      <div className="container">
        <div style={{ marginBottom: 32 }}>
          <h1 style={{ fontSize: '1.8rem' }}>Admin Dashboard</h1>
          <p style={{ color: 'var(--text-muted)' }}>Platform monitoring and management</p>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 28, borderBottom: '2px solid var(--border)', paddingBottom: 0 }}>
          {TABS.map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              style={{
                padding: '10px 20px', border: 'none', background: 'none', cursor: 'pointer',
                fontFamily: 'var(--font-body)', fontSize: '0.9rem', fontWeight: 600,
                color: activeTab === tab ? 'var(--primary)' : 'var(--text-muted)',
                borderBottom: activeTab === tab ? '2px solid var(--primary)' : '2px solid transparent',
                marginBottom: -2, textTransform: 'capitalize',
                transition: 'all 0.15s',
              }}>
              {tab}
              {tab === 'employers' && pendingEmployers.length > 0 && (
                <span className="badge badge-danger" style={{ marginLeft: 6 }}>{pendingEmployers.length}</span>
              )}
              {tab === 'jobs' && pendingJobs.length > 0 && (
                <span className="badge badge-warning" style={{ marginLeft: 6 }}>{pendingJobs.length}</span>
              )}
            </button>
          ))}
        </div>

        {/* OVERVIEW */}
        {activeTab === 'overview' && stats && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 20 }}>
            {[
              { label: 'Total Users', value: stats.users.total, icon: '👥', color: 'var(--primary)' },
              { label: 'Job Seekers', value: stats.users.jobSeekers, icon: '🎯', color: '#4f46e5' },
              { label: 'Employers', value: stats.users.employers, icon: '🏢', color: 'var(--accent)' },
              { label: 'Verified Employers', value: stats.users.verifiedEmployers, icon: '✅', color: 'var(--success)' },
              { label: 'Total Jobs', value: stats.jobs.total, icon: '📋', color: 'var(--primary)' },
              { label: 'Pending Jobs', value: stats.jobs.pending, icon: '⏳', color: 'var(--warning)' },
              { label: 'Active Jobs', value: stats.jobs.approved, icon: '🟢', color: 'var(--success)' },
              { label: 'Applications', value: stats.applications.total, icon: '📬', color: '#4f46e5' },
              { label: 'Pending Reports', value: stats.reports.pending, icon: '⚠️', color: 'var(--danger)' },
            ].map((s, i) => (
              <div key={i} className="card" style={{ textAlign: 'center', padding: 24 }}>
                <div style={{ fontSize: '2rem', marginBottom: 10 }}>{s.icon}</div>
                <div style={{ fontSize: '2rem', fontFamily: 'var(--font-heading)', fontWeight: 800, color: s.color }}>{s.value}</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: 4 }}>{s.label}</div>
              </div>
            ))}
          </div>
        )}

        {/* EMPLOYER VERIFICATION */}
        {activeTab === 'employers' && (
          <div className="card">
            <h2 style={{ marginBottom: 20 }}>Pending Employer Verifications ({pendingEmployers.length})</h2>
            {pendingEmployers.length === 0 ? (
              <div className="empty-state"><span>✅</span><p>No pending verifications!</p></div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {pendingEmployers.map(emp => (
                  <div key={emp._id} style={{ padding: '18px 20px', border: '1.5px solid var(--border)', borderRadius: 'var(--radius-md)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                    <div>
                      <strong style={{ fontSize: '1rem' }}>{emp.companyName}</strong>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: 4, display: 'flex', gap: 16 }}>
                        <span>👤 {emp.userId?.name}</span>
                        <span>✉️ {emp.userId?.email}</span>
                        <span>📅 {new Date(emp.createdAt).toLocaleDateString()}</span>
                        {emp.industry && <span>🏭 {emp.industry}</span>}
                        {emp.location && <span>📍 {emp.location}</span>}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 10 }}>
                      <button className="btn btn-success btn-sm" onClick={() => verifyEmployer(emp.userId._id, 'approve')}>
                        ✅ Approve
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => verifyEmployer(emp.userId._id, 'reject')}>
                        ✕ Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* JOB APPROVALS */}
        {activeTab === 'jobs' && (
          <div className="card">
            <h2 style={{ marginBottom: 20 }}>Pending Job Approvals ({pendingJobs.length})</h2>
            {pendingJobs.length === 0 ? (
              <div className="empty-state"><span>✅</span><p>No jobs pending approval!</p></div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {pendingJobs.map(job => (
                  <div key={job._id} style={{ padding: '18px 20px', border: '1.5px solid var(--border)', borderRadius: 'var(--radius-md)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10, flexWrap: 'wrap', gap: 12 }}>
                      <div>
                        <strong style={{ fontSize: '1.05rem' }}>{job.title}</strong>
                        <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: 4, display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                          <span>🏢 {job.employerProfile?.companyName}</span>
                          <span>📍 {job.location}</span>
                          <span>⚙️ {job.jobType}</span>
                          <span>🏷️ {job.category}</span>
                          <span>📅 {new Date(job.createdAt).toLocaleDateString()}</span>
                          {job.employerProfile?.isVerified && <span className="badge badge-success" style={{ fontSize: '0.75rem' }}>Verified Employer</span>}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 10 }}>
                        <button className="btn btn-success btn-sm" onClick={() => reviewJob(job._id, 'approve')}>✅ Approve</button>
                        <button className="btn btn-danger btn-sm" onClick={() => reviewJob(job._id, 'reject')}>✕ Reject</button>
                      </div>
                    </div>
                    <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                      {job.description?.slice(0, 200)}…
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
