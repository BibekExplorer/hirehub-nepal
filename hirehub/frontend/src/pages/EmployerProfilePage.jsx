import React, { useState, useEffect, useRef } from 'react';
import { api } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function EmployerProfilePage() {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ companyName: '', companyDescription: '', industry: '', companySize: '', website: '', location: '', linkedIn: '' });
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const logoRef = useRef();

  useEffect(() => {
    api.get('/employer/profile').then(({ data }) => {
      const p = data.profile || {};
      setProfile(p);
      setForm({
        companyName: p.companyName || '',
        companyDescription: p.companyDescription || '',
        industry: p.industry || '',
        companySize: p.companySize || '',
        website: p.website || '',
        location: p.location || '',
        linkedIn: p.linkedIn || '',
      });
    }).finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data } = await api.put('/employer/profile', form);
      setProfile(data.profile);
      toast.success('Profile updated!');
    } catch { toast.error('Save failed'); }
    finally { setSaving(false); }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadingLogo(true);
    const formData = new FormData();
    formData.append('logo', file);
    try {
      const { data } = await api.post('/upload/logo', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setProfile(prev => ({ ...prev, logoURL: data.logoURL }));
      toast.success('Logo uploaded!');
    } catch { toast.error('Upload failed'); }
    finally { setUploadingLogo(false); }
  };

  if (loading) return <div className="page-loader"><div className="spinner" /></div>;

  return (
    <div style={{ paddingTop: 88, paddingBottom: 60, minHeight: '100vh' }}>
      <div className="container" style={{ maxWidth: 720 }}>
        <h1 style={{ fontSize: '1.6rem', marginBottom: 8 }}>Company Profile</h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: 28 }}>
          A complete company profile helps attract the right candidates.
          {profile?.isVerified ? ' ✅ Your account is verified.' : ' ⚠️ Pending admin verification.'}
        </p>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginBottom: 28, paddingBottom: 24, borderBottom: '1px solid var(--border)' }}>
            <div style={{ width: 80, height: 80, borderRadius: 16, overflow: 'hidden', border: '2px solid var(--border)', background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {profile?.logoURL ? <img src={profile.logoURL} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--primary)' }}>{form.companyName?.charAt(0) || 'C'}</span>}
            </div>
            <div>
              <strong style={{ display: 'block', marginBottom: 8 }}>{form.companyName}</strong>
              <input type="file" accept="image/*" ref={logoRef} style={{ display: 'none' }} onChange={handleLogoUpload} />
              <button className="btn btn-outline btn-sm" onClick={() => logoRef.current.click()} disabled={uploadingLogo}>
                {uploadingLogo ? 'Uploading…' : '📸 Upload Logo'}
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="form-group" style={{ gridColumn: '1/-1' }}>
              <label className="form-label">Company Name *</label>
              <input className="form-input" value={form.companyName} onChange={e => setForm({ ...form, companyName: e.target.value })} />
            </div>
            <div className="form-group" style={{ gridColumn: '1/-1' }}>
              <label className="form-label">Company Description</label>
              <textarea className="form-textarea" rows="4" placeholder="Tell job seekers about your company..."
                value={form.companyDescription} onChange={e => setForm({ ...form, companyDescription: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Industry</label>
              <input className="form-input" placeholder="e.g. FinTech, EdTech" value={form.industry} onChange={e => setForm({ ...form, industry: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Company Size</label>
              <select className="form-select" value={form.companySize} onChange={e => setForm({ ...form, companySize: e.target.value })}>
                <option value="">Select size</option>
                {['1-10','11-50','51-200','201-500','500+'].map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Website</label>
              <input className="form-input" placeholder="https://yourcompany.com" value={form.website} onChange={e => setForm({ ...form, website: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Location</label>
              <input className="form-input" placeholder="Kathmandu, Nepal" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} />
            </div>
            <div className="form-group" style={{ gridColumn: '1/-1' }}>
              <label className="form-label">LinkedIn</label>
              <input className="form-input" placeholder="https://linkedin.com/company/..." value={form.linkedIn} onChange={e => setForm({ ...form, linkedIn: e.target.value })} />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving…' : '💾 Save Profile'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
