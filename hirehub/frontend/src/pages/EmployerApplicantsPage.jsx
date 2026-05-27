import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../context/AuthContext';
import toast from 'react-hot-toast';

const STATUS_OPTIONS = ['reviewed', 'shortlisted', 'interview', 'rejected', 'hired'];
const STATUS_COLORS = {
  applied: 'badge-neutral', reviewed: 'badge-primary', shortlisted: 'badge-success',
  interview: 'badge-warning', rejected: 'badge-danger', hired: 'badge-success',
};

export default function EmployerApplicantsPage() {
  const { jobId } = useParams();
  const [applications, setApplications] = useState([]);
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [selected, setSelected] = useState(null);
  const [note, setNote] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    fetchData();
  }, [jobId, filterStatus]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = filterStatus ? { status: filterStatus } : {};
      const [appsRes, jobRes] = await Promise.all([
        api.get(`/applications/job/${jobId}`, { params }),
        api.get(`/jobs/${jobId}`),
      ]);
      setApplications(appsRes.data.applications || []);
      setJob(jobRes.data.job);
    } catch (err) {
      toast.error('Failed to load applicants');
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (appId, status) => {
    setUpdatingId(appId);
    try {
      const { data } = await api.put(`/applications/${appId}/status`, { status });
      setApplications(prev => prev.map(a => a._id === appId ? { ...a, status: data.application.status } : a));
      toast.success(`Status updated to ${status}`);
    } catch {
      toast.error('Update failed');
    } finally {
      setUpdatingId(null);
    }
  };

  const saveNote = async (appId) => {
    try {
      await api.put(`/applications/${appId}/note`, { note });
      toast.success('Note saved');
      setSelected(null);
      setNote('');
    } catch {
      toast.error('Failed to save note');
    }
  };

  if (loading) return <div className="page-loader"><div className="spinner" /></div>;

  const statusCounts = applications.reduce((acc, a) => {
    acc[a.status] = (acc[a.status] || 0) + 1;
    return acc;
  }, {});

  return (
    <div style={{ paddingTop: 88, paddingBottom: 60, minHeight: '100vh' }}>
      <div className="container">
        <div style={{ marginBottom: 28 }}>
          <Link to="/employer/dashboard" style={{ color: 'var(--text-muted)', fontSize: '0.9rem', display: 'inline-block', marginBottom: 12 }}>
            ← Back to Dashboard
          </Link>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h1 style={{ fontSize: '1.6rem', marginBottom: 4 }}>{job?.title}</h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                {job?.location} • {job?.jobType} • {applications.length} applicants
              </p>
            </div>
          </div>
        </div>

        {/* Status breakdown */}
        <div style={{ display: 'flex', gap: 10, marginBottom: 24, flexWrap: 'wrap' }}>
          <button
            style={{ padding: '7px 14px', borderRadius: 20, border: `1.5px solid ${!filterStatus ? 'var(--primary)' : 'var(--border)'}`, background: !filterStatus ? 'var(--primary-light)' : 'transparent', color: !filterStatus ? 'var(--primary)' : 'var(--text-muted)', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: '0.85rem', fontWeight: 600 }}
            onClick={() => setFilterStatus('')}>
            All ({applications.length})
          </button>
          {Object.entries(statusCounts).map(([s, count]) => (
            <button key={s}
              style={{ padding: '7px 14px', borderRadius: 20, border: `1.5px solid ${filterStatus === s ? 'var(--primary)' : 'var(--border)'}`, background: filterStatus === s ? 'var(--primary-light)' : 'transparent', color: filterStatus === s ? 'var(--primary)' : 'var(--text-muted)', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: '0.85rem', fontWeight: 600, textTransform: 'capitalize' }}
              onClick={() => setFilterStatus(filterStatus === s ? '' : s)}>
              {s} ({count})
            </button>
          ))}
        </div>

        {/* Applicants list */}
        {applications.length === 0 ? (
          <div className="empty-state" style={{ paddingTop: 60 }}>
            <span>📭</span>
            <p>No applicants yet.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {applications.map(app => {
              const seeker = app.seekerId;
              const profile = app.seekerProfile;
              const isOpen = selected === app._id;

              return (
                <div key={app._id} className="card" style={{ border: isOpen ? '2px solid var(--primary)' : '1.5px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
                    {/* Left: Seeker info */}
                    <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                      <div className="company-avatar" style={{ background: 'linear-gradient(135deg, #e0e7ff, #c7d2fe)' }}>
                        {seeker?.avatar ? <img src={seeker.avatar} alt="" /> : <span style={{ color: 'var(--primary)', fontWeight: 800 }}>{seeker?.name?.charAt(0) || '?'}</span>}
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                          <strong style={{ fontSize: '1rem' }}>{seeker?.name}</strong>
                          <span className={`badge ${STATUS_COLORS[app.status]}`} style={{ fontSize: '0.75rem' }}>
                            {app.status}
                          </span>
                          {profile?.resumeScore != null && (
                            <span className="badge badge-accent" style={{ fontSize: '0.75rem' }}>
                              📊 Score: {profile.resumeScore}/100
                            </span>
                          )}
                        </div>
                        <div style={{ display: 'flex', gap: 14, fontSize: '0.85rem', color: 'var(--text-muted)', flexWrap: 'wrap' }}>
                          <span>✉️ {seeker?.email}</span>
                          {profile?.headline && <span>💼 {profile.headline}</span>}
                          {profile?.experienceLevel && <span>⚡ {profile.experienceLevel}</span>}
                          <span>📅 Applied {new Date(app.appliedAt).toLocaleDateString()}</span>
                        </div>
                        {profile?.skills?.length > 0 && (
                          <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                            {profile.skills.slice(0, 5).map(s => <span key={s} className="tag">{s}</span>)}
                            {profile.skills.length > 5 && <span className="tag">+{profile.skills.length - 5}</span>}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right: Actions */}
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                      {profile?.resumeURL && (
                        <a href={profile.resumeURL} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">📄 Resume</a>
                      )}
                      {profile?.videoURL && (
                        <button className="btn btn-ghost btn-sm" onClick={() => setSelected(isOpen ? null : app._id)}>🎥 Video</button>
                      )}
                      <button className="btn btn-outline btn-sm" onClick={() => setSelected(isOpen ? null : app._id)}>
                        {isOpen ? 'Collapse' : 'View Details'}
                      </button>
                    </div>
                  </div>

                  {/* Expanded view */}
                  {isOpen && (
                    <div style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 18 }}>

                      {/* Video intro */}
                      {profile?.videoURL && (
                        <div>
                          <strong style={{ fontSize: '0.9rem', display: 'block', marginBottom: 10 }}>Video Introduction</strong>
                          <video src={profile.videoURL} controls width="100%" style={{ borderRadius: 'var(--radius-md)', maxHeight: 260 }} />
                        </div>
                      )}

                      {/* Cover letter */}
                      {app.coverLetter && (
                        <div style={{ background: 'var(--bg)', borderRadius: 'var(--radius-sm)', padding: 16 }}>
                          <strong style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'block', marginBottom: 8 }}>COVER LETTER</strong>
                          <p style={{ fontSize: '0.9rem', lineHeight: 1.7, color: 'var(--text)' }}>{app.coverLetter}</p>
                        </div>
                      )}

                      {/* Status update */}
                      <div>
                        <strong style={{ fontSize: '0.9rem', display: 'block', marginBottom: 12 }}>Update Status</strong>
                        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                          {STATUS_OPTIONS.map(s => (
                            <button key={s}
                              className={`btn btn-sm ${app.status === s ? 'btn-primary' : 'btn-ghost'}`}
                              style={{ textTransform: 'capitalize' }}
                              disabled={updatingId === app._id}
                              onClick={() => updateStatus(app._id, s)}>
                              {s}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Private note */}
                      <div>
                        <strong style={{ fontSize: '0.9rem', display: 'block', marginBottom: 10 }}>Private Note (not visible to applicant)</strong>
                        <textarea className="form-textarea" rows="2"
                          placeholder="Add a note about this candidate..."
                          value={note} onChange={e => setNote(e.target.value)}
                          style={{ marginBottom: 10 }} />
                        <button className="btn btn-outline btn-sm" onClick={() => saveNote(app._id)}>Save Note</button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
