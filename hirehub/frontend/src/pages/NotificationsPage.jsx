import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../context/AuthContext';
import toast from 'react-hot-toast';

const TYPE_ICONS = {
  application_status: '📬',
  new_applicant:      '👤',
  job_recommended:    '🎯',
  employer_verified:  '✅',
  job_approved:       '✅',
  job_rejected:       '❌',
  system:             'ℹ️',
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/notifications')
      .then(({ data }) => setNotifications(data.notifications || []))
      .finally(() => setLoading(false));
  }, []);

  const markRead = async (id, link) => {
    await api.put(`/notifications/${id}/read`).catch(() => {});
    setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
    if (link) navigate(link);
  };

  const markAllRead = async () => {
    await api.put('/notifications/mark-all-read').catch(() => {});
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    toast.success('All marked as read');
  };

  if (loading) return <div className="page-loader"><div className="spinner" /></div>;

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <div style={{ paddingTop: 88, paddingBottom: 60, minHeight: '100vh' }}>
      <div className="container" style={{ maxWidth: 720 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div>
            <h1 style={{ fontSize: '1.6rem', marginBottom: 4 }}>Notifications</h1>
            {unreadCount > 0 && <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{unreadCount} unread</p>}
          </div>
          {unreadCount > 0 && (
            <button className="btn btn-ghost btn-sm" onClick={markAllRead}>Mark all read</button>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="empty-state" style={{ paddingTop: 60 }}>
            <span>🔔</span>
            <p>No notifications yet. We will let you know when something happens!</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {notifications.map(n => (
              <div key={n._id}
                onClick={() => markRead(n._id, n.link)}
                style={{
                  display: 'flex', gap: 14, padding: '16px 20px',
                  borderRadius: 'var(--radius-md)',
                  background: n.isRead ? 'var(--bg-card)' : 'var(--primary-light)',
                  border: `1.5px solid ${n.isRead ? 'var(--border)' : 'var(--primary)'}`,
                  cursor: n.link ? 'pointer' : 'default',
                  transition: 'all 0.15s',
                }}>
                <span style={{ fontSize: '1.4rem', flexShrink: 0, marginTop: 2 }}>
                  {TYPE_ICONS[n.type] || '🔔'}
                </span>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                    <strong style={{ fontSize: '0.95rem' }}>{n.title}</strong>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', flexShrink: 0 }}>
                      {new Date(n.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginTop: 4, lineHeight: 1.5 }}>{n.message}</p>
                  {!n.isRead && (
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--primary)', marginTop: 8 }} />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
