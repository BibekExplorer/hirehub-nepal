// tests/admin.test.js
// Unit & Integration tests for Admin API
// Tests: Stats, Verify employer, Approve job, Ban user

const request = require('supertest');
const app = require('../server');
const User = require('../models/User');
const JobListing = require('../models/JobListing');
const EmployerProfile = require('../models/EmployerProfile');

// ─── Helpers ──────────────────────────────────────────────────────────────────
let adminToken;
let employerToken, employerUserId;
let seekerToken;

beforeEach(async () => {
  // Create admin (directly in DB - no register endpoint for admin)
  const admin = await User.create({
    name: 'Admin User', email: 'admin@test.com',
    password: 'adminpass123', role: 'admin', isVerified: true,
  });
  const adminLogin = await request(app).post('/api/auth/login').send({
    email: 'admin@test.com', password: 'adminpass123',
  });
  adminToken = adminLogin.body.accessToken;

  // Create employer (unverified)
  const empRes = await request(app).post('/api/auth/register').send({
    name: 'Test Employer', email: 'employer@test.com',
    password: 'password123', role: 'employer',
    companyName: 'Test Company',
  });
  employerToken = empRes.body.accessToken;
  employerUserId = empRes.body.user.id;

  // Create seeker
  const seekerRes = await request(app).post('/api/auth/register').send({
    name: 'Test Seeker', email: 'seeker@test.com',
    password: 'password123', role: 'jobseeker',
  });
  seekerToken = seekerRes.body.accessToken;
});

// ═══════════════════════════════════════════════════════════════════════════
// TEST SUITE 1: Platform Stats
// ═══════════════════════════════════════════════════════════════════════════
describe('GET /api/admin/stats', () => {

  test('✅ Admin can get platform statistics', async () => {
    const res = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.stats).toBeDefined();
    expect(res.body.stats.users).toBeDefined();
    expect(res.body.stats.jobs).toBeDefined();
    expect(res.body.stats.applications).toBeDefined();
    // Should count the users we created
    expect(res.body.stats.users.total).toBeGreaterThanOrEqual(2);
  });

  test('❌ Non-admin cannot access stats', async () => {
    const res = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${seekerToken}`);

    expect(res.statusCode).toBe(403);
    expect(res.body.success).toBe(false);
  });

  test('❌ Employer cannot access admin stats', async () => {
    const res = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${employerToken}`);

    expect(res.statusCode).toBe(403);
  });

  test('❌ Unauthenticated request is rejected', async () => {
    const res = await request(app).get('/api/admin/stats');
    expect(res.statusCode).toBe(401);
  });

});

// ═══════════════════════════════════════════════════════════════════════════
// TEST SUITE 2: Employer Verification
// ═══════════════════════════════════════════════════════════════════════════
describe('PUT /api/admin/employers/:userId/verify', () => {

  test('✅ Admin can approve employer verification', async () => {
    const res = await request(app)
      .put(`/api/admin/employers/${employerUserId}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ action: 'approve' });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);

    // User should now be verified
    const user = await User.findById(employerUserId);
    expect(user.isVerified).toBe(true);

    // EmployerProfile should also be verified
    const profile = await EmployerProfile.findOne({ userId: employerUserId });
    expect(profile.isVerified).toBe(true);
    expect(profile.verificationBadge).toBe(true);
  });

  test('✅ Admin can reject employer verification', async () => {
    const res = await request(app)
      .put(`/api/admin/employers/${employerUserId}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ action: 'reject' });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);

    // User should still be unverified
    const user = await User.findById(employerUserId);
    expect(user.isVerified).toBe(false);
  });

  test('❌ Non-admin cannot verify employers', async () => {
    const res = await request(app)
      .put(`/api/admin/employers/${employerUserId}/verify`)
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({ action: 'approve' });

    expect(res.statusCode).toBe(403);
  });

});

// ═══════════════════════════════════════════════════════════════════════════
// TEST SUITE 3: Job Approval
// ═══════════════════════════════════════════════════════════════════════════
describe('PUT /api/admin/jobs/:id/review', () => {

  let pendingJobId;

  beforeEach(async () => {
    // Verify employer first
    await User.findByIdAndUpdate(employerUserId, { isVerified: true });
    const profile = await EmployerProfile.findOne({ userId: employerUserId });
    await EmployerProfile.findByIdAndUpdate(profile._id, { isVerified: true });

    // Re-login employer to get fresh token
    const login = await request(app).post('/api/auth/login').send({
      email: 'employer@test.com', password: 'password123',
    });
    employerToken = login.body.accessToken;

    // Create a pending job
    const jobRes = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${employerToken}`)
      .send({
        title: 'Pending Job',
        description: 'This job needs approval',
        category: 'IT & Technology',
        skills: ['react'],
        experienceLevel: 'mid',
        jobType: 'full-time',
        location: 'Kathmandu',
        salary: { min: 50000, max: 80000, currency: 'NPR', period: 'monthly' },
        deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      });
    pendingJobId = jobRes.body.job._id;
  });

  test('✅ Admin can approve a pending job', async () => {
    const res = await request(app)
      .put(`/api/admin/jobs/${pendingJobId}/review`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ action: 'approve' });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);

    const job = await JobListing.findById(pendingJobId);
    expect(job.status).toBe('approved');
  });

  test('✅ Admin can reject a pending job', async () => {
    const res = await request(app)
      .put(`/api/admin/jobs/${pendingJobId}/review`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ action: 'reject', reason: 'Misleading description' });

    expect(res.statusCode).toBe(200);
    const job = await JobListing.findById(pendingJobId);
    expect(job.status).toBe('rejected');
  });

  test('❌ Non-admin cannot approve jobs', async () => {
    const res = await request(app)
      .put(`/api/admin/jobs/${pendingJobId}/review`)
      .set('Authorization', `Bearer ${employerToken}`)
      .send({ action: 'approve' });

    expect(res.statusCode).toBe(403);
  });

});

// ═══════════════════════════════════════════════════════════════════════════
// TEST SUITE 4: Ban / Unban User
// ═══════════════════════════════════════════════════════════════════════════
describe('PUT /api/admin/users/:id/ban', () => {

  test('✅ Admin can ban a user', async () => {
    const seekerUser = await User.findOne({ email: 'seeker@test.com' });

    const res = await request(app)
      .put(`/api/admin/users/${seekerUser._id}/ban`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);

    const updated = await User.findById(seekerUser._id);
    expect(updated.isActive).toBe(false);
  });

  test('✅ Admin can unban a user', async () => {
    const seekerUser = await User.findOne({ email: 'seeker@test.com' });

    // Ban first
    await request(app)
      .put(`/api/admin/users/${seekerUser._id}/ban`)
      .set('Authorization', `Bearer ${adminToken}`);

    // Unban
    const res = await request(app)
      .put(`/api/admin/users/${seekerUser._id}/ban`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    const updated = await User.findById(seekerUser._id);
    expect(updated.isActive).toBe(true);
  });

  test('❌ Seeker cannot ban users', async () => {
    const seekerUser = await User.findOne({ email: 'seeker@test.com' });

    const res = await request(app)
      .put(`/api/admin/users/${seekerUser._id}/ban`)
      .set('Authorization', `Bearer ${seekerToken}`);

    expect(res.statusCode).toBe(403);
  });

});

// ═══════════════════════════════════════════════════════════════════════════
// TEST SUITE 5: Get Pending Employer Verifications
// ═══════════════════════════════════════════════════════════════════════════
describe('GET /api/admin/employers/pending', () => {

  test('✅ Admin can see pending employer verifications', async () => {
    const res = await request(app)
      .get('/api/admin/employers/pending')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.employers)).toBe(true);
    // Our unverified employer should be in the list
    expect(res.body.employers.length).toBeGreaterThanOrEqual(1);
  });

  test('❌ Non-admin cannot see pending verifications', async () => {
    const res = await request(app)
      .get('/api/admin/employers/pending')
      .set('Authorization', `Bearer ${seekerToken}`);

    expect(res.statusCode).toBe(403);
  });

});
