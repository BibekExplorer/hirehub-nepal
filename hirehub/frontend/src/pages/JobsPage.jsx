import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../context/AuthContext';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import './JobsPage.css';

const CATEGORIES = [
  'IT & Technology', 'Finance & Accounting', 'Marketing & Sales',
  'Healthcare', 'Education', 'Engineering', 'Design & Creative',
  'HR & Administration', 'Legal', 'Customer Service', 'Other',
];
const JOB_TYPES = ['full-time', 'part-time', 'contract', 'internship', 'remote'];
const EXP_LEVELS = ['fresher', 'junior', 'mid', 'senior', 'lead'];

export default function JobsPage() {
  const { isAuthenticated, user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [savedJobs, setSavedJobs] = useState([]);
  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || '',
    location: '', jobType: '', experienceLevel: '',
    page: 1,
  });

  useEffect(() => {
    fetchJobs();
    if (isAuthenticated && user?.role === 'jobseeker') fetchSavedJobs();
  }, [filters]);

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
      const { data } = await api.get('/jobs', { params });
      setJobs(data.jobs);
      setTotal(data.total);
      setPages(data.pages);

      // Track search
      if (filters.search && isAuthenticated && user?.role === 'jobseeker') {
        api.post('/seeker/search-history', { query: filters.search, filters }).catch(() => {});
      }
    } catch {
      toast.error('Failed to load jobs');
    } finally {
      setLoading(false);
    }
  };

  const fetchSavedJobs = async () => {
    try {
      const { data } = await api.get('/seeker/profile');
      setSavedJobs(data.profile?.savedJobs || []);
    } catch {}
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }));
  };

  const toggleSave = async (jobId, e) => {
    e.preventDefault(); e.stopPropagation();
    if (!isAuthenticated) return toast.error('Please login to save jobs');
    try {
      const { data } = await api.post(`/seeker/saved-jobs/${jobId}`);
      setSavedJobs(prev => data.saved ? [...prev, jobId] : prev.filter(id => id !== jobId));
      toast.success(data.message);
    } catch {
      toast.error('Failed to save job');
    }
  };

  const clearFilters = () => setFilters({ search: '', category: '', location: '', jobType: '', experienceLevel: '', page: 1 });

  const hasFilters = filters.search || filters.category || filters.location || filters.jobType || filters.experienceLevel;

  return (
    <div className="jobs-page">
      <div className="jobs-page__hero">
        <div className="container">
          <h1>Find Your Next Job</h1>
          <p>Browse {total.toLocaleString()}+ verified job listings across Nepal</p>
          <div className="jobs-search-bar">
            <input
              type="text" className="form-input"
              placeholder="Search job titles, skills, companies..."
              value={filters.search}
              onChange={e => handleFilterChange('search', e.target.value)}
            />
            <input
              type="text" className="form-input"
              placeholder="Location (e.g. Kathmandu)"
              value={filters.location}
              onChange={e => handleFilterChange('location', e.target.value)}
            />
            <button className="btn btn-primary" onClick={fetchJobs}>Search</button>
          </div>
        </div>
      </div>

      <div className="container jobs-page__body">
        {/* Filters */}
        <div className="jobs-filters">
          <div className="jobs-filters__header">
            <strong>Filters</strong>
            {hasFilters && (
              <button className="btn btn-ghost btn-sm" onClick={clearFilters}>Clear all</button>
            )}
          </div>

          <div className="filter-group">
            <label>Category</label>
            <select className="form-select" value={filters.category} onChange={e => handleFilterChange('category', e.target.value)}>
              <option value="">All Categories</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label>Job Type</label>
            <div className="filter-chips">
              {JOB_TYPES.map(t => (
                <button key={t} className={`filter-chip ${filters.jobType === t ? 'filter-chip--active' : ''}`}
                  onClick={() => handleFilterChange('jobType', filters.jobType === t ? '' : t)}>
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div className="filter-group">
            <label>Experience</label>
            <div className="filter-chips">
              {EXP_LEVELS.map(l => (
                <button key={l} className={`filter-chip ${filters.experienceLevel === l ? 'filter-chip--active' : ''}`}
                  onClick={() => handleFilterChange('experienceLevel', filters.experienceLevel === l ? '' : l)}>
                  {l}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Job Listings */}
        <div className="jobs-list">
          <div className="jobs-list__header">
            <span>{total.toLocaleString()} jobs found {filters.search && `for "${filters.search}"`}</span>
          </div>

          {loading ? (
            <div className="page-loader"><div className="spinner" /></div>
          ) : jobs.length === 0 ? (
            <div className="empty-state" style={{ padding: 60 }}>
              <span>🔍</span>
              <p>No jobs found. Try different filters.</p>
              <button className="btn btn-outline" onClick={clearFilters}>Clear Filters</button>
            </div>
          ) : (
            <>
              <div className="job-cards">
                {jobs.map(job => (
                  <Link key={job._id} to={`/jobs/${job._id}`} className="job-card">
                    <div className="job-card__header">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div className="company-avatar">
                          {job.employerProfile?.logoURL
                            ? <img src={job.employerProfile.logoURL} alt="" />
                            : <span>{job.employerProfile?.companyName?.charAt(0) || 'C'}</span>
                          }
                        </div>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <strong className="job-card__company">{job.employerProfile?.companyName}</strong>
                            {job.employerProfile?.isVerified && <span className="job-card__verified" title="Verified Employer">✅</span>}
                          </div>
                          <span className="job-card__location">📍 {job.location}</span>
                        </div>
                      </div>
                      <button className={`save-btn ${savedJobs.includes(job._id) ? 'save-btn--saved' : ''}`}
                        onClick={e => toggleSave(job._id, e)} title={savedJobs.includes(job._id) ? 'Unsave' : 'Save'}>
                        {savedJobs.includes(job._id) ? '♥' : '♡'}
                      </button>
                    </div>

                    <h3 className="job-card__title">{job.title}</h3>

                    <div className="job-card__badges">
                      <span className={`badge ${job.jobType === 'remote' ? 'badge-success' : 'badge-primary'}`}>{job.jobType}</span>
                      <span className="badge badge-neutral">{job.experienceLevel}</span>
                      <span className="badge badge-neutral">{job.category}</span>
                    </div>

                    {job.skills?.length > 0 && (
                      <div className="job-card__skills">
                        {job.skills.slice(0, 4).map(s => <span key={s} className="tag">{s}</span>)}
                        {job.skills.length > 4 && <span className="tag">+{job.skills.length - 4}</span>}
                      </div>
                    )}

                    <div className="job-card__footer">
                      {job.salary?.min && (
                        <span className="job-card__salary">
                          💰 NPR {(job.salary.min / 1000).toFixed(0)}k{job.salary.max ? `–${(job.salary.max / 1000).toFixed(0)}k` : '+'} / {job.salary.period}
                        </span>
                      )}
                      <span className="job-card__date">
                        {new Date(job.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>

              {/* Pagination */}
              {pages > 1 && (
                <div className="pagination">
                  <button className="btn btn-ghost btn-sm" disabled={filters.page <= 1}
                    onClick={() => handleFilterChange('page', filters.page - 1)}>← Prev</button>
                  <span>Page {filters.page} of {pages}</span>
                  <button className="btn btn-ghost btn-sm" disabled={filters.page >= pages}
                    onClick={() => handleFilterChange('page', filters.page + 1)}>Next →</button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
