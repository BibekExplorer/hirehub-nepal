// tests/auth.test.js
// Unit & Integration tests for Authentication API
// Tests: Register, Login, Get Me, Logout, Refresh Token

const request = require('supertest');
const app = require('../server');
const User = require('../models/User');
const JobSeekerProfile = require('../models/JobSeekerProfile');
const EmployerProfile = require('../models/EmployerProfile');

// ─── Helper: create a user and get token ─────────────────────────────────────
const registerAndLogin = async (overrides = {}) => {
  const userData = {
    name: 'Test User',
    email: 'test@example.com',
    password: 'password123',
    role: 'jobseeker',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(userData);
  return res.body;
};

// ═══════════════════════════════════════════════════════════════════════════
// TEST SUITE 1: User Registration
// ═══════════════════════════════════════════════════════════════════════════
describe('POST /api/auth/register', () => {

  test('✅ Should register a new job seeker successfully', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Bibek Sharma',
      email: 'bibek@test.com',
      password: 'securepass123',
      role: 'jobseeker',
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
    expect(res.body.user.role).toBe('jobseeker');
    expect(res.body.user.email).toBe('bibek@test.com');
    // Password should never be returned
    expect(res.body.user.password).toBeUndefined();
  });

  test('✅ Should register a new employer successfully', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Leapfrog Technology',
      email: 'employer@test.com',
      password: 'securepass123',
      role: 'employer',
      companyName: 'Leapfrog Technology Pvt Ltd',
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.user.role).toBe('employer');

    // Employer profile should be created automatically
    const profile = await EmployerProfile.findOne({ userId: res.body.user.id });
    expect(profile).not.toBeNull();
    expect(profile.companyName).toBe('Leapfrog Technology Pvt Ltd');
  });

  test('✅ Should create JobSeekerProfile automatically on seeker registration', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Ram Thapa',
      email: 'ram@test.com',
      password: 'password123',
      role: 'jobseeker',
    });

    const profile = await JobSeekerProfile.findOne({ userId: res.body.user.id });
    expect(profile).not.toBeNull();
  });

  test('❌ Should fail if email already exists', async () => {
    // Register first time
    await request(app).post('/api/auth/register').send({
      name: 'User One',
      email: 'duplicate@test.com',
      password: 'password123',
      role: 'jobseeker',
    });

    // Try to register again with same email
    const res = await request(app).post('/api/auth/register').send({
      name: 'User Two',
      email: 'duplicate@test.com',
      password: 'password123',
      role: 'jobseeker',
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/already registered/i);
  });

  test('❌ Should fail if employer registers without company name', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Some Company',
      email: 'company@test.com',
      password: 'password123',
      role: 'employer',
      // companyName is missing
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/company name/i);
  });

  test('❌ Should fail with invalid role', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Hacker',
      email: 'hacker@test.com',
      password: 'password123',
      role: 'superadmin', // invalid role
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('❌ Should fail with password shorter than 6 characters', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Short Pass',
      email: 'short@test.com',
      password: '123',
      role: 'jobseeker',
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('❌ Should fail with missing required fields', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: 'missing@test.com',
      // name, password, role are missing
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

});

// ═══════════════════════════════════════════════════════════════════════════
// TEST SUITE 2: User Login
// ═══════════════════════════════════════════════════════════════════════════
describe('POST /api/auth/login', () => {

  beforeEach(async () => {
    // Create a user before each login test
    await request(app).post('/api/auth/register').send({
      name: 'Login Test User',
      email: 'logintest@test.com',
      password: 'correctpassword',
      role: 'jobseeker',
    });
  });

  test('✅ Should login with correct credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'logintest@test.com',
      password: 'correctpassword',
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
    expect(res.body.user.email).toBe('logintest@test.com');
  });

  test('❌ Should fail with wrong password', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'logintest@test.com',
      password: 'wrongpassword',
    });

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/invalid credentials/i);
  });

  test('❌ Should fail with non-existent email', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'notexist@test.com',
      password: 'somepassword',
    });

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('❌ Should fail with missing email or password', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'logintest@test.com',
      // password missing
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('❌ Should fail if user account is deactivated/banned', async () => {
    // Deactivate the user
    await User.findOneAndUpdate(
      { email: 'logintest@test.com' },
      { isActive: false }
    );

    const res = await request(app).post('/api/auth/login').send({
      email: 'logintest@test.com',
      password: 'correctpassword',
    });

    expect(res.statusCode).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/deactivated/i);
  });

});

// ═══════════════════════════════════════════════════════════════════════════
// TEST SUITE 3: Get Current User (GET /api/auth/me)
// ═══════════════════════════════════════════════════════════════════════════
describe('GET /api/auth/me', () => {

  test('✅ Should return current user with valid token', async () => {
    const { accessToken, user } = await registerAndLogin();

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.user.email).toBe(user.email);
    expect(res.body.user.password).toBeUndefined();
  });

  test('❌ Should return 401 with no token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('❌ Should return 401 with invalid/expired token', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer fake.invalid.token');

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

});

// ═══════════════════════════════════════════════════════════════════════════
// TEST SUITE 4: Token Refresh
// ═══════════════════════════════════════════════════════════════════════════
describe('POST /api/auth/refresh', () => {

  test('✅ Should return new access token with valid refresh token', async () => {
    const { refreshToken } = await registerAndLogin();

    const res = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.accessToken).toBeDefined();
  });

  test('❌ Should fail with invalid refresh token', async () => {
    const res = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: 'invalid.refresh.token' });

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('❌ Should fail with no refresh token', async () => {
    const res = await request(app)
      .post('/api/auth/refresh')
      .send({});

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

});

// ═══════════════════════════════════════════════════════════════════════════
// TEST SUITE 5: Logout
// ═══════════════════════════════════════════════════════════════════════════
describe('POST /api/auth/logout', () => {

  test('✅ Should logout successfully and invalidate refresh token', async () => {
    const { accessToken, refreshToken } = await registerAndLogin();

    const res = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);

    // After logout, refresh token should no longer work
    const refreshRes = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken });

    expect(refreshRes.statusCode).toBe(401);
  });

});
