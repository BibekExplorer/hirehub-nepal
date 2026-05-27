import React, { useState, useEffect, useRef } from 'react';
import { api } from '../context/AuthContext';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import './SeekerProfilePage.css';

const EXP_LEVELS = ['fresher', 'junior', 'mid', 'senior', 'lead'];
const CATEGORIES = ['IT & Technology','Finance & Accounting','Marketing & Sales','Healthcare','Education','Engineering','Design & Creative','HR & Administration','Legal','Customer Service','Other'];

export default function SeekerProfilePage() {
  const { user } = useAuth();
  const resumeRef = useRef();
  const videoRef = useRef();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [activeTab, setActiveTab] = useState('basic');

  const [form, setForm] = useState({
    headline: '', bio: '', phone: '', location: '',
    skills: '', category: '', experienceLevel: 'fresher', interests: '',
  });
  const [qualForm, setQualForm] = useState({ degree: '', institution: '', year: '', grade: '' });
  const [expForm, setExpForm] = useState({ title: '', company: '', startDate: '', endDate: '', current: false, description: '' });

  useEffect(() => {
    api.get('/seeker/profile').then(({ data }) => {
      const p = data.profile;
      setProfile(p);
      setForm({
        headline: p.headline || '',
        bio: p.bio || '',
        phone: p.phone || '',
        location: p.location || '',
        skills: p.skills?.join(', ') || '',
        category: p.category || '',
        experienceLevel: p.experienceLevel || 'fresher',
        interests: p.interests?.join(', ') || '',
      });
    }).finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        ...form,
        skills: form.skills.split(',').map(s => s.trim()).filter(Boolean),
        interests: form.interests.split(',').map(s => s.trim()).filter(Boolean),
      };
      const { data } = await api.put('/seeker/profile', payload);
      setProfile(data.profile);
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleAddQualification = async () => {
    if (!qualForm.degree || !qualForm.institution) return toast.error('Degree and institution required');
    const updated = [...(profile?.qualifications || []), { ...qualForm, year: Number(qualForm.year) }];
    try {
      const { data } = await api.put('/seeker/profile', { qualifications: updated });
      setProfile(data.profile);
      setQualForm({ degree: '', institution: '', year: '', grade: '' });
      toast.success('Qualification added');
    } catch { toast.error('Failed to add qualification'); }
  };

  const handleRemoveQualification = async (index) => {
    const updated = profile.qualifications.filter((_, i) => i !== index);
    const { data } = await api.put('/seeker/profile', { qualifications: updated });
    setProfile(data.profile);
    toast.success('Removed');
  };

  const handleAddExperience = async () => {
    if (!expForm.title || !expForm.company) return toast.error('Job title and company required');
    const updated = [...(profile?.experience || []), expForm];
    try {
      const { data } = await api.put('/seeker/profile', { experience: updated });
      setProfile(data.profile);
      setExpForm({ title: '', company: '', startDate: '', endDate: '', current: false, description: '' });
      toast.success('Experience added');
    } catch { toast.error('Failed'); }
  };

  const handleRemoveExperience = async (index) => {
    const updated = profile.experience.filter((_, i) => i !== index);
    const { data } = await api.put('/seeker/profile', { experience: updated });
    setProfile(data.profile);
    toast.success('Removed');
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast.error('Resume must be under 5MB');
    setUploadingResume(true);
    const formData = new FormData();
    formData.append('resume', file);
    try {
      const { data } = await api.post('/upload/resume', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setProfile(prev => ({ ...prev, resumeURL: data.resumeURL }));
      toast.success('Resume uploaded!');
    } catch { toast.error('Upload failed'); }
    finally { setUploadingResume(false); }
  };

  const handleVideoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) return toast.error('Video must be under 50MB');
    setUploadingVideo(true);
    const formData = new FormData();
    formData.append('video', file);
    try {
      const { data } = await api.post('/upload/video', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setProfile(prev => ({ ...prev, videoURL: data.videoURL }));
      toast.success('Video uploaded!');
    } catch { toast.error('Upload failed'); }
    finally { setUploadingVideo(false); }
  };

  if (loading) return <div className="page-loader"><div className="spinner" /></div>;

  const TABS = [
    { key: 'basic', label: '👤 Basic Info' },
    { key: 'qualifications', label: '🎓 Education' },
    { key: 'experience', label: '💼 Experience' },
    { key: 'files', label: '📁 Resume & Video' },
  ];

  return (
    <div className="profile-page">
      <div className="container">
        <div className="profile-page__header">
          <div className="profile-page__avatar">{user.name.charAt(0).toUpperCase()}</div>
          <div>
            <h1>{user.name}</h1>
            <p style={{ color: 'var(--text-muted)' }}>{form.headline || 'Add a headline to stand out'}</p>
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="profile-page__completion">
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Completion</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 120, height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${profile?.profileCompletion || 0}%`, background: 'linear-gradient(90deg, var(--primary), #4f46e5)', transition: 'width 0.5s' }} />
                </div>
                <strong style={{ fontSize: '0.9rem', color: 'var(--primary)' }}>{profile?.profileCompletion || 0}%</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="profile-tabs">
          {TABS.map(t => (
            <button key={t.key}
              className={`profile-tab ${activeTab === t.key ? 'profile-tab--active' : ''}`}
              onClick={() => setActiveTab(t.key)}>
              {t.label}
            </button>
          ))}
        </div>

        {/* ─── Basic Info ─────────────────────────────────────────────── */}
        {activeTab === 'basic' && (
          <div className="card profile-section">
            <h2>Basic Information</h2>
            <div className="profile-form-grid">
              <div className="form-group" style={{ gridColumn: '1/-1' }}>
                <label className="form-label">Professional Headline</label>
                <input className="form-input" placeholder="e.g. Senior React Developer | 4 years experience"
                  value={form.headline} onChange={e => setForm({ ...form, headline: e.target.value })} />
              </div>
              <div className="form-group" style={{ gridColumn: '1/-1' }}>
                <label className="form-label">Bio / Summary</label>
                <textarea className="form-textarea" rows="4"
                  placeholder="Write a compelling professional summary..."
                  value={form.bio} onChange={e => setForm({ ...form, bio: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" placeholder="+977-9800000000"
                  value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Location</label>
                <input className="form-input" placeholder="Kathmandu, Nepal"
                  value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Job Category</label>
                <select className="form-select" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                  <option value="">Select category</option>
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Experience Level</label>
                <select className="form-select" value={form.experienceLevel} onChange={e => setForm({ ...form, experienceLevel: e.target.value })}>
                  {EXP_LEVELS.map(l => <option key={l} style={{ textTransform: 'capitalize' }}>{l}</option>)}
                </select>
              </div>
              <div className="form-group" style={{ gridColumn: '1/-1' }}>
                <label className="form-label">Skills (comma-separated)</label>
                <input className="form-input" placeholder="React.js, Node.js, MongoDB, TypeScript..."
                  value={form.skills} onChange={e => setForm({ ...form, skills: e.target.value })} />
                <small style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Separate with commas. These power AI recommendations.</small>
              </div>
              <div className="form-group" style={{ gridColumn: '1/-1' }}>
                <label className="form-label">Interests (comma-separated)</label>
                <input className="form-input" placeholder="Machine Learning, Fintech, EdTech..."
                  value={form.interests} onChange={e => setForm({ ...form, interests: e.target.value })} />
              </div>
            </div>
            <div className="profile-form-actions">
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving…' : '💾 Save Changes'}
              </button>
            </div>
          </div>
        )}

        {/* ─── Education ──────────────────────────────────────────────── */}
        {activeTab === 'qualifications' && (
          <div className="card profile-section">
            <h2>Education & Qualifications</h2>

            {profile?.qualifications?.length > 0 && (
              <div className="qual-list">
                {profile.qualifications.map((q, i) => (
                  <div key={i} className="qual-item">
                    <div className="qual-item__icon">🎓</div>
                    <div className="qual-item__info">
                      <strong>{q.degree}</strong>
                      <span>{q.institution}{q.year ? ` • ${q.year}` : ''}{q.grade ? ` • ${q.grade}` : ''}</span>
                    </div>
                    <button className="btn btn-ghost btn-sm" onClick={() => handleRemoveQualification(i)}
                      style={{ color: 'var(--danger)' }}>Remove</button>
                  </div>
                ))}
              </div>
            )}

            <div style={{ background: 'var(--bg)', borderRadius: 'var(--radius-md)', padding: 20, marginTop: 16 }}>
              <h3 style={{ marginBottom: 16, fontSize: '1rem' }}>Add Qualification</h3>
              <div className="profile-form-grid">
                <div className="form-group">
                  <label className="form-label">Degree / Certificate *</label>
                  <input className="form-input" placeholder="B.Sc. Computer Science"
                    value={qualForm.degree} onChange={e => setQualForm({ ...qualForm, degree: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Institution *</label>
                  <input className="form-input" placeholder="Tribhuvan University"
                    value={qualForm.institution} onChange={e => setQualForm({ ...qualForm, institution: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Year</label>
                  <input className="form-input" type="number" placeholder="2022"
                    value={qualForm.year} onChange={e => setQualForm({ ...qualForm, year: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Grade / GPA</label>
                  <input className="form-input" placeholder="3.8 GPA / Distinction"
                    value={qualForm.grade} onChange={e => setQualForm({ ...qualForm, grade: e.target.value })} />
                </div>
              </div>
              <button className="btn btn-primary" onClick={handleAddQualification}>+ Add Qualification</button>
            </div>
          </div>
        )}

        {/* ─── Experience ─────────────────────────────────────────────── */}
        {activeTab === 'experience' && (
          <div className="card profile-section">
            <h2>Work Experience</h2>

            {profile?.experience?.length > 0 && (
              <div className="qual-list">
                {profile.experience.map((e, i) => (
                  <div key={i} className="qual-item">
                    <div className="qual-item__icon">💼</div>
                    <div className="qual-item__info">
                      <strong>{e.title} at {e.company}</strong>
                      <span>
                        {e.startDate ? new Date(e.startDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : ''}
                        {' – '}
                        {e.current ? 'Present' : e.endDate ? new Date(e.endDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : ''}
                      </span>
                      {e.description && <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: 4 }}>{e.description}</p>}
                    </div>
                    <button className="btn btn-ghost btn-sm" onClick={() => handleRemoveExperience(i)}
                      style={{ color: 'var(--danger)' }}>Remove</button>
                  </div>
                ))}
              </div>
            )}

            <div style={{ background: 'var(--bg)', borderRadius: 'var(--radius-md)', padding: 20, marginTop: 16 }}>
              <h3 style={{ marginBottom: 16, fontSize: '1rem' }}>Add Experience</h3>
              <div className="profile-form-grid">
                <div className="form-group">
                  <label className="form-label">Job Title *</label>
                  <input className="form-input" placeholder="Software Engineer"
                    value={expForm.title} onChange={e => setExpForm({ ...expForm, title: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Company *</label>
                  <input className="form-input" placeholder="Leapfrog Technology"
                    value={expForm.company} onChange={e => setExpForm({ ...expForm, company: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <input className="form-input" type="date"
                    value={expForm.startDate} onChange={e => setExpForm({ ...expForm, startDate: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date</label>
                  <input className="form-input" type="date" disabled={expForm.current}
                    value={expForm.endDate} onChange={e => setExpForm({ ...expForm, endDate: e.target.value })} />
                </div>
                <div className="form-group" style={{ gridColumn: '1/-1', flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <input type="checkbox" id="current" checked={expForm.current}
                    onChange={e => setExpForm({ ...expForm, current: e.target.checked })} />
                  <label htmlFor="current" style={{ fontWeight: 500, cursor: 'pointer' }}>Currently working here</label>
                </div>
                <div className="form-group" style={{ gridColumn: '1/-1' }}>
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" rows="3"
                    placeholder="Briefly describe your responsibilities..."
                    value={expForm.description} onChange={e => setExpForm({ ...expForm, description: e.target.value })} />
                </div>
              </div>
              <button className="btn btn-primary" onClick={handleAddExperience}>+ Add Experience</button>
            </div>
          </div>
        )}

        {/* ─── Files ──────────────────────────────────────────────────── */}
        {activeTab === 'files' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Resume Upload */}
            <div className="card profile-section">
              <h2>📄 Resume / CV</h2>
              <p style={{ color: 'var(--text-muted)', marginBottom: 20, fontSize: '0.92rem' }}>
                Upload your latest resume in PDF format (max 5MB). It will be shared with employers when you apply.
              </p>
              {profile?.resumeURL && (
                <div className="file-preview">
                  <span>📄</span>
                  <div>
                    <strong>Resume uploaded</strong>
                    <a href={profile.resumeURL} target="_blank" rel="noreferrer">View Resume →</a>
                  </div>
                </div>
              )}
              <input type="file" accept=".pdf" ref={resumeRef} style={{ display: 'none' }} onChange={handleResumeUpload} />
              <button className="btn btn-primary" onClick={() => resumeRef.current.click()} disabled={uploadingResume}>
                {uploadingResume ? 'Uploading…' : profile?.resumeURL ? '🔄 Replace Resume' : '📤 Upload Resume (PDF)'}
              </button>
            </div>

            {/* Video Upload */}
            <div className="card profile-section">
              <h2>🎥 Video Introduction</h2>
              <p style={{ color: 'var(--text-muted)', marginBottom: 20, fontSize: '0.92rem' }}>
                Record a short 1–2 minute video introducing yourself. This helps you stand out from other applicants.
              </p>
              {profile?.videoURL && (
                <div style={{ marginBottom: 20 }}>
                  <video src={profile.videoURL} controls width="100%" style={{ borderRadius: 'var(--radius-md)', maxHeight: 300 }} />
                </div>
              )}
              <input type="file" accept="video/*" ref={videoRef} style={{ display: 'none' }} onChange={handleVideoUpload} />
              <button className="btn btn-primary" onClick={() => videoRef.current.click()} disabled={uploadingVideo}>
                {uploadingVideo ? 'Uploading…' : profile?.videoURL ? '🔄 Replace Video' : '🎥 Upload Video Introduction'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
