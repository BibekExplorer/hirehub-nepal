import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../context/AuthContext';
import toast from 'react-hot-toast';

const STATUS_CONFIG = {
  applied:     { label: 'Applied',     cls: 'badge-neutral', icon: '📤', step: 0 },
  reviewed:    { label: 'Reviewed',    cls: 'badge-primary', icon: '👁️', step: 1 },
  shortlisted: { label: 'Shortlisted', cls: 'badge-success', icon: '⭐', step: 2 },
  interview:   { label: 'Interview',   cls: 'badge-warning', icon: '📅', step: 3 },
  rejected:    { label: 'Rejected',    cls: 'badge-danger',  icon: '✕',  step: -1 },
  hired:       { label: 'Hired!',      cls: 'badge-success', icon: '🎊', step: 4 },
};

const PIPELINE_STEPS = ['applied', 'reviewed', 'shortlisted', 'interview', 'hired'];

export default function SeekerApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    api.get('/applications/my')
      .then(({ data }) => setApplications(data.applications || []))
      .catch(() => toast.error('Failed to load applications'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = filter === 'all' ? applications : applications.filter(a => a.status === filter);

  const stats = {
    total: applications.length,
    shortlisted: applications.filter(a => a.status === 'shortlisted' || a.status === 'interview').length,
    rejected: applications.filter(a => a.status === 'rejected').length,
    hired: applications.filter(a => a.status === 'hired').length,
  };

  if (loading) return <div className="page-loader"><div className="spinner" /></div>;

  return (
    <div style={{ paddingTop: 88, paddingBottom: 60, minHeight: '100vh' }}>
      <div className="container">
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ fontSize: '1.8rem', marginBottom: 4 }}>My Applications</h1>
          <p style={{ color: 'var(--text-muted)' }}>Track all your job applications in one place</p>
        </div>

        {/* Stats row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 28 }}>
          {[
            { label: 'Total Applied', value: stats.total, icon: '📬', color: 'var(--primary)' },
            { label: 'Shortlisted', value: stats.shortlisted, icon: '⭐', color: '#7c3aed' },
            { label: 'Rejected', value: stats.rejected, icon: '✕', color: 'var(--danger)' },
            { label: 'Hired', value: stats.hired, icon: '🎊', color: 'var(--success)' },
          ].map((s, i) => (
            <div key={i} className="card" style={{ textAlign: 'center', padding: 20 }}>
              <div style={{ fontSize: '1.6rem', marginBottom: 6 }}>{s.icon}</div>
              <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.6rem', fontWeight: 800, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Filter tabs */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
          {['all', ...Object.keys(STATUS_CONFIG)].map(f => (
            <button key={f}
              style={{
                padding: '7px 16px', borderRadius: 20, border: '1.5px solid',
                borderColor: filter === f ? 'var(--primary)' : 'var(--border)',
                background: filter === f ? 'var(--primary-light)' : 'transparent',
                color: filter === f ? 'var(--primary)' : 'var(--text-muted)',
                fontFamily: 'var(--font-body)', fontSize: '0.85rem', fontWeight: 600,
                cursor: 'pointer', textTransform: 'capitalize', transition: 'all 0.15s',
              }}
              onClick={() => setFilter(f)}>
              {f === 'all' ? `All (${stats.total})` : `${STATUS_CONFIG[f].icon} ${STATUS_CONFIG[f].label}`}
            </button>
          ))}
        </div>

        {/* Applications list */}
        {filtered.length === 0 ? (
          <div className="empty-state" style={{ paddingTop: 60 }}>
            <span>📭</span>
            <p>{filter === 'all' ? 'No applications yet.' : `No ${filter} applications.`}</p>
            {filter === 'all' && <Link to="/jobs" className="btn btn-primary">Browse Jobs</Link>}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {filtered.map(app => {
              const cfg = STATUS_CONFIG[app.status] || STATUS_CONFIG.applied;
              const isRejected = app.status === 'rejected';
              const currentStep = PIPELINE_STEPS.indexOf(app.status);

              return (
                <div key={app._id} className="card"
                  style={{ cursor: 'pointer', border: selected === app._id ? '2px solid var(--primary)' : '1.5px solid var(--border)' }}
                  onClick={() => setSelected(selected === app._id ? null : app._id)}>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                    <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                      <div className="company-avatar">
                        {app.jobId?.employerProfile?.logoURL
                          ? <img src={app.jobId.employerProfile.logoURL} alt="" />
                          : <span>{app.jobId?.employerProfile?.companyName?.charAt(0) || 'C'}</span>
                        }
                      </div>
                      <div>
                        <h3 style={{ fontSize: '1rem', marginBottom: 4 }}>{app.jobId?.title || 'Job'}</h3>
                        <div style={{ display: 'flex', gap: 14, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                          <span>{app.jobId?.employerProfile?.companyName}</span>
                          {app.jobId?.location && <span>📍 {app.jobId.location}</span>}
                          {app.jobId?.jobType && <span className="badge badge-neutral" style={{ fontSize: '0.78rem' }}>{app.jobId.jobType}</span>}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                      <span className={`badge ${cfg.cls}`}>{cfg.icon} {cfg.label}</span>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-light)' }}>
                        Applied {new Date(app.appliedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  {/* Pipeline progress */}
                  {!isRejected && selected === app._id && (
                    <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
                      <div style={{ display: 'flex', gap: 0, alignItems: 'center' }}>
                        {PIPELINE_STEPS.map((step, i) => {
                          const isCompleted = PIPELINE_STEPS.indexOf(app.status) >= i;
                          const cfg2 = STATUS_CONFIG[step];
                          return (
                            <React.Fragment key={step}>
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
                                <div style={{
                                  width: 32, height: 32, borderRadius: '50%',
                                  background: isCompleted ? 'var(--primary)' : 'var(--border)',
                                  color: isCompleted ? '#fff' : 'var(--text-muted)',
                                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                                  fontSize: '0.85rem', fontWeight: 700, transition: 'all 0.3s',
                                  border: app.status === step ? '3px solid #4f46e5' : 'none',
                                }}>
                                  {isCompleted ? '✓' : i + 1}
                                </div>
                                <span style={{ fontSize: '0.75rem', color: isCompleted ? 'var(--primary)' : 'var(--text-muted)', marginTop: 6, fontWeight: isCompleted ? 600 : 400 }}>
                                  {cfg2.label}
                                </span>
                              </div>
                              {i < PIPELINE_STEPS.length - 1 && (
                                <div style={{ flex: 2, height: 2, background: PIPELINE_STEPS.indexOf(app.status) > i ? 'var(--primary)' : 'var(--border)', transition: 'background 0.3s', marginBottom: 18 }} />
                              )}
                            </React.Fragment>
                          );
                        })}
                      </div>

                      {/* Status history */}
                      {app.statusHistory?.length > 0 && (
                        <div style={{ marginTop: 20 }}>
                          <strong style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>STATUS HISTORY</strong>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
                            {app.statusHistory.map((h, i) => (
                              <div key={i} style={{ display: 'flex', gap: 10, fontSize: '0.85rem' }}>
                                <span>{STATUS_CONFIG[h.status]?.icon}</span>
                                <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>{h.status}</span>
                                <span style={{ color: 'var(--text-muted)' }}>{new Date(h.changedAt).toLocaleDateString()}</span>
                                {h.note && <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>— {h.note}</span>}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {isRejected && selected === app._id && (
                    <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--border)', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                      <p>Your application was not selected for this position. Keep applying — the right opportunity is out there!</p>
                      <Link to="/jobs" style={{ color: 'var(--primary)', fontWeight: 600 }}>Browse Similar Jobs →</Link>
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
