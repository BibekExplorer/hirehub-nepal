// tests/applications.test.js
// Unit & Integration tests for Applications API
// Tests: Apply, Get my applications, Get applicants, Update status

const request = require('supertest');
const app = require('../server');
const User = require('../models/User');
const JobListing = require('../models/JobListing');
const EmployerProfile = require('../models/EmployerProfile');

// ─── Helpers ──────────────────────────────────────────────────────────────────
let seekerToken, seekerUserId;
let employerToken, employerUserId;
let approvedJobId;

beforeEach(async () => {
  // Create seeker
  const seekerRes = await request(app).post('/api/auth/register').send({
    name: 'Test Seeker', email: 'seeker@test.com',
    password: 'password123', role: 'jobseeker',
  });
  seekerToken = seekerRes.body.accessToken;
  seekerUserId = seekerRes.body.user.id;

  // Create employer
  const empRes = await request(app).post('/api/auth/register').send({
    name: 'Test Employer', email: 'employer@test.com',
    password: 'password123', role: 'employer',
    companyName: 'Test Company',
  });
  await User.findByIdAndUpdate(empRes.body.user.id, { isVerified: true });
  await EmployerProfile.findOneAndUpdate(
    { userId: empRes.body.user.id },
    { isVerified: true }
  );
  const empLogin = await request(app).post('/api/auth/login').send({
    email: 'employer@test.com', password: 'password123',
  });
  employerToken = empLogin.body.accessToken;
  employerUserId = empLogin.body.user.id;

  // Create approved job
  const profile = await EmployerProfile.findOne({ userId: employerUserId });
  const job = await JobListing.create({
    employerId: employerUserId,
    employerProfile: profile._id,
    title: 'React Developer',
    description: 'Need a React developer',
    category: 'IT & Technology',
    skills: ['react'],
    experienceLevel: 'mid',
    jobType: 'full-time',
    location: 'Kathmandu',
    status: 'approved',
    deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
  });
  approvedJobId = job._id;
});

// ═══════════════════════════════════════════════════════════════════════════
// TEST SUITE 1: Apply to Job
// ═══════════════════════════════════════════════════════════════════════════
describe('POST /api/applications/:jobId', () => {

  test('✅ Job seeker can apply to an approved job', async () => {
    const res = await request(app)
      .post(`/api/applications/${approvedJobId}`)
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({ coverLetter: 'I am very interested in this position.' });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.application.status).toBe('applied');
    expect(res.body.application.seekerId).toBe(seekerUserId);
  });

  test('❌ Cannot apply to the same job twice', async () => {
    // First application
    await request(app)
      .post(`/api/applications/${approvedJobId}`)
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({ coverLetter: 'First application' });

    // Second application to same job
    const res = await request(app)
      .post(`/api/applications/${approvedJobId}`)
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({ coverLetter: 'Second application' });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/already applied/i);
  });

  test('❌ Cannot apply to a non-existent job', async () => {
    const fakeJobId = '64a1b2c3d4e5f6a7b8c9d0e1';
    const res = await request(app)
      .post(`/api/applications/${fakeJobId}`)
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({});

    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('❌ Cannot apply to a job with expired deadline', async () => {
    // Create job with past deadline
    const profile = await EmployerProfile.findOne({ userId: employerUserId });
    const expiredJob = await JobListing.create({
      employerId: employerUserId,
      employerProfile: profile._id,
      title: 'Expired Job',
      description: 'This job is expired',
      category: 'IT & Technology',
      skills: ['react'],
      experienceLevel: 'mid',
      jobType: 'full-time',
      location: 'Kathmandu',
      status: 'approved',
      deadline: new Date(Date.now() - 24 * 60 * 60 * 1000), // yesterday
    });

    const res = await request(app)
      .post(`/api/applications/${expiredJob._id}`)
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({});

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/deadline/i);
  });

  test('❌ Employer cannot apply to a job', async () => {
    const res = await request(app)
      .post(`/api/applications/${approvedJobId}`)
      .set('Authorization', `Bearer ${employerToken}`)
      .send({});

    expect(res.statusCode).toBe(403);
    expect(res.body.success).toBe(false);
  });

  test('❌ Must be authenticated to apply', async () => {
    const res = await request(app)
      .post(`/api/applications/${approvedJobId}`)
      .send({});

    expect(res.statusCode).toBe(401);
  });

});

// ═══════════════════════════════════════════════════════════════════════════
// TEST SUITE 2: Get My Applications (Seeker)
// ═══════════════════════════════════════════════════════════════════════════
describe('GET /api/applications/my', () => {

  test('✅ Seeker can get their applications', async () => {
    // Apply first
    await request(app)
      .post(`/api/applications/${approvedJobId}`)
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({});

    const res = await request(app)
      .get('/api/applications/my')
      .set('Authorization', `Bearer ${seekerToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.applications.length).toBe(1);
  });

  test('✅ Returns empty array when no applications yet', async () => {
    const res = await request(app)
      .get('/api/applications/my')
      .set('Authorization', `Bearer ${seekerToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.applications).toEqual([]);
  });

  test('❌ Employer cannot access seeker applications', async () => {
    const res = await request(app)
      .get('/api/applications/my')
      .set('Authorization', `Bearer ${employerToken}`);

    expect(res.statusCode).toBe(403);
  });

});

// ═══════════════════════════════════════════════════════════════════════════
// TEST SUITE 3: Update Application Status (Employer)
// ═══════════════════════════════════════════════════════════════════════════
describe('PUT /api/applications/:id/status', () => {

  test('✅ Employer can shortlist an applicant', async () => {
    // Seeker applies
    const applyRes = await request(app)
      .post(`/api/applications/${approvedJobId}`)
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({});

    const applicationId = applyRes.body.application._id;

    // Employer shortlists
    const res = await request(app)
      .put(`/api/applications/${applicationId}/status`)
      .set('Authorization', `Bearer ${employerToken}`)
      .send({ status: 'shortlisted', note: 'Strong profile' });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.application.status).toBe('shortlisted');
  });

  test('✅ Employer can move applicant through full pipeline', async () => {
    const applyRes = await request(app)
      .post(`/api/applications/${approvedJobId}`)
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({});
    const applicationId = applyRes.body.application._id;

    const statuses = ['reviewed', 'shortlisted', 'interview', 'hired'];
    for (const status of statuses) {
      const res = await request(app)
        .put(`/api/applications/${applicationId}/status`)
        .set('Authorization', `Bearer ${employerToken}`)
        .send({ status });
      expect(res.body.application.status).toBe(status);
    }
  });

  test('❌ Invalid status value is rejected', async () => {
    const applyRes = await request(app)
      .post(`/api/applications/${approvedJobId}`)
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({});

    const res = await request(app)
      .put(`/api/applications/${applyRes.body.application._id}/status`)
      .set('Authorization', `Bearer ${employerToken}`)
      .send({ status: 'invalid_status' });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('❌ Seeker cannot update application status', async () => {
    const applyRes = await request(app)
      .post(`/api/applications/${approvedJobId}`)
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({});

    const res = await request(app)
      .put(`/api/applications/${applyRes.body.application._id}/status`)
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({ status: 'shortlisted' });

    expect(res.statusCode).toBe(403);
  });

});
