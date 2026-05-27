// tests/jobs.test.js
// Unit & Integration tests for Jobs API
// Tests: List jobs, Get single job, Create job, Update job, Delete job, Recommendations

const request = require('supertest');
const app = require('../server');
const User = require('../models/User');
const JobListing = require('../models/JobListing');
const EmployerProfile = require('../models/EmployerProfile');
const JobSeekerProfile = require('../models/JobSeekerProfile');

// ─── Helpers ──────────────────────────────────────────────────────────────────
const createSeeker = async () => {
  const res = await request(app).post('/api/auth/register').send({
    name: 'Job Seeker', email: 'seeker@test.com',
    password: 'password123', role: 'jobseeker',
  });
  return res.body;
};

const createEmployer = async (verified = true) => {
  const res = await request(app).post('/api/auth/register').send({
    name: 'Test Employer', email: 'employer@test.com',
    password: 'password123', role: 'employer',
    companyName: 'Test Company Ltd',
  });
  if (verified) {
    await User.findByIdAndUpdate(res.body.user.id, { isVerified: true });
    await EmployerProfile.findOneAndUpdate(
      { userId: res.body.user.id },
      { isVerified: true }
    );
  }
  // Re-login to get fresh token with updated isVerified
  const loginRes = await request(app).post('/api/auth/login').send({
    email: 'employer@test.com', password: 'password123',
  });
  return loginRes.body;
};

const createApprovedJob = async (employerToken, overrides = {}) => {
  // Get employer profile
  const profileRes = await request(app)
    .get('/api/employer/profile')
    .set('Authorization', `Bearer ${employerToken}`);
  const employerProfileId = profileRes.body.profile._id;

  const job = await JobListing.create({
    employerId: (await User.findOne({ email: 'employer@test.com' }))._id,
    employerProfile: employerProfileId,
    title: 'Senior React Developer',
    description: 'We need a skilled React developer',
    category: 'IT & Technology',
    skills: ['react', 'javascript', 'nodejs'],
    experienceLevel: 'senior',
    jobType: 'full-time',
    location: 'Kathmandu, Nepal',
    salary: { min: 80000, max: 120000, currency: 'NPR', period: 'monthly' },
    status: 'approved',
    deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    ...overrides,
  });
  return job;
};

// ═══════════════════════════════════════════════════════════════════════════
// TEST SUITE 1: Get All Jobs (Public)
// ═══════════════════════════════════════════════════════════════════════════
describe('GET /api/jobs', () => {

  test('✅ Should return approved jobs publicly (no auth required)', async () => {
    const res = await request(app).get('/api/jobs');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.jobs)).toBe(true);
  });

  test('✅ Should filter jobs by category', async () => {
    const employer = await createEmployer();
    await createApprovedJob(employer.accessToken, { category: 'IT & Technology' });
    await createApprovedJob(employer.accessToken, { category: 'Healthcare', title: 'Nurse' });

    const res = await request(app).get('/api/jobs?category=IT & Technology');
    expect(res.statusCode).toBe(200);
    res.body.jobs.forEach(job => {
      expect(job.category).toBe('IT & Technology');
    });
  });

  test('✅ Should filter jobs by job type', async () => {
    const employer = await createEmployer();
    await createApprovedJob(employer.accessToken, { jobType: 'remote' });

    const res = await request(app).get('/api/jobs?jobType=remote');
    expect(res.statusCode).toBe(200);
    res.body.jobs.forEach(job => {
      expect(job.jobType).toBe('remote');
    });
  });

  test('✅ Should filter jobs by experience level', async () => {
    const employer = await createEmployer();
    await createApprovedJob(employer.accessToken, { experienceLevel: 'fresher' });

    const res = await request(app).get('/api/jobs?experienceLevel=fresher');
    expect(res.statusCode).toBe(200);
    res.body.jobs.forEach(job => {
      expect(job.experienceLevel).toBe('fresher');
    });
  });

  test('✅ Should paginate results correctly', async () => {
    const res = await request(app).get('/api/jobs?page=1&limit=5');
    expect(res.statusCode).toBe(200);
    expect(res.body.currentPage).toBe(1);
    expect(res.body.jobs.length).toBeLessThanOrEqual(5);
  });

  test('✅ Should NOT show pending or closed jobs', async () => {
    const employer = await createEmployer();
    await createApprovedJob(employer.accessToken, { status: 'pending', title: 'Pending Job' });

    const res = await request(app).get('/api/jobs');
    const pendingJobs = res.body.jobs.filter(j => j.status === 'pending');
    expect(pendingJobs.length).toBe(0);
  });

});

// ═══════════════════════════════════════════════════════════════════════════
// TEST SUITE 2: Get Single Job
// ═══════════════════════════════════════════════════════════════════════════
describe('GET /api/jobs/:id', () => {

  test('✅ Should return a single approved job by ID', async () => {
    const employer = await createEmployer();
    const job = await createApprovedJob(employer.accessToken);

    const res = await request(app).get(`/api/jobs/${job._id}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.job.title).toBe(job.title);
  });

  test('❌ Should return 404 for non-existent job ID', async () => {
    const fakeId = '64a1b2c3d4e5f6a7b8c9d0e1';
    const res = await request(app).get(`/api/jobs/${fakeId}`);
    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('❌ Should return 404 for a pending (unapproved) job', async () => {
    const employer = await createEmployer();
    const job = await createApprovedJob(employer.accessToken, { status: 'pending' });

    const res = await request(app).get(`/api/jobs/${job._id}`);
    expect(res.statusCode).toBe(404);
  });

});

// ═══════════════════════════════════════════════════════════════════════════
// TEST SUITE 3: Create Job (Employer only)
// ═══════════════════════════════════════════════════════════════════════════
describe('POST /api/jobs', () => {

  const jobData = {
    title: 'Frontend Developer',
    description: 'Looking for a skilled frontend developer',
    category: 'IT & Technology',
    skills: ['react', 'css', 'html'],
    experienceLevel: 'mid',
    jobType: 'full-time',
    location: 'Kathmandu, Nepal',
    salary: { min: 50000, max: 80000, currency: 'NPR', period: 'monthly' },
    deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
  };

  test('✅ Verified employer can create a job (status set to pending)', async () => {
    const employer = await createEmployer(true);

    const res = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${employer.accessToken}`)
      .send(jobData);

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.job.title).toBe(jobData.title);
    // New jobs must be pending (require admin approval)
    expect(res.body.job.status).toBe('pending');
  });

  test('❌ Unverified employer cannot post a job', async () => {
    const employer = await createEmployer(false); // not verified

    const res = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${employer.accessToken}`)
      .send(jobData);

    expect(res.statusCode).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/verification/i);
  });

  test('❌ Job seeker cannot post a job', async () => {
    const seeker = await createSeeker();

    const res = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${seeker.accessToken}`)
      .send(jobData);

    expect(res.statusCode).toBe(403);
    expect(res.body.success).toBe(false);
  });

  test('❌ Cannot create job without authentication', async () => {
    const res = await request(app).post('/api/jobs').send(jobData);
    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

});

// ═══════════════════════════════════════════════════════════════════════════
// TEST SUITE 4: Get My Listings (Employer)
// ═══════════════════════════════════════════════════════════════════════════
describe('GET /api/jobs/my-listings', () => {

  test('✅ Employer can get their own listings', async () => {
    const employer = await createEmployer();
    await createApprovedJob(employer.accessToken);

    const res = await request(app)
      .get('/api/jobs/my-listings')
      .set('Authorization', `Bearer ${employer.accessToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.jobs)).toBe(true);
  });

  test('❌ Job seeker cannot access employer listings', async () => {
    const seeker = await createSeeker();

    const res = await request(app)
      .get('/api/jobs/my-listings')
      .set('Authorization', `Bearer ${seeker.accessToken}`);

    expect(res.statusCode).toBe(403);
  });

});

// ═══════════════════════════════════════════════════════════════════════════
// TEST SUITE 5: Recommended Jobs
// ═══════════════════════════════════════════════════════════════════════════
describe('GET /api/jobs/recommended', () => {

  test('✅ Job seeker can get recommendations', async () => {
    const seeker = await createSeeker();

    const res = await request(app)
      .get('/api/jobs/recommended')
      .set('Authorization', `Bearer ${seeker.accessToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.jobs)).toBe(true);
  });

  test('✅ Recommendations match seeker skills', async () => {
    const seeker = await createSeeker();
    const employer = await createEmployer();

    // Update seeker skills
    await JobSeekerProfile.findOneAndUpdate(
      { userId: seeker.user.id },
      { skills: ['react', 'javascript'], experienceLevel: 'junior' }
    );

    // Create a matching job
    await createApprovedJob(employer.accessToken, {
      skills: ['react', 'typescript'],
      experienceLevel: 'junior',
    });

    const res = await request(app)
      .get('/api/jobs/recommended')
      .set('Authorization', `Bearer ${seeker.accessToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.jobs.length).toBeGreaterThan(0);
  });

  test('❌ Employer cannot access recommendations', async () => {
    const employer = await createEmployer();

    const res = await request(app)
      .get('/api/jobs/recommended')
      .set('Authorization', `Bearer ${employer.accessToken}`);

    expect(res.statusCode).toBe(403);
  });

  test('❌ Must be authenticated to get recommendations', async () => {
    const res = await request(app).get('/api/jobs/recommended');
    expect(res.statusCode).toBe(401);
  });

});
