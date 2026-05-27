// tests/seeker.test.js
// Tests for Seeker Profile, Resume Scoring, Notifications

const request = require('supertest');
const app = require('../server');
const User = require('../models/User');
const JobSeekerProfile = require('../models/JobSeekerProfile');
const { Notification } = require('../models/index');

// ─── Helper ───────────────────────────────────────────────────────────────────
const createSeeker = async (email = 'seeker@test.com') => {
  const res = await request(app).post('/api/auth/register').send({
    name: 'Test Seeker', email,
    password: 'password123', role: 'jobseeker',
  });
  return res.body;
};

// ═══════════════════════════════════════════════════════════════════════════
// TEST SUITE 1: Seeker Profile
// ═══════════════════════════════════════════════════════════════════════════
describe('GET /api/seeker/profile', () => {

  test('✅ Seeker can get their profile', async () => {
    const seeker = await createSeeker();

    const res = await request(app)
      .get('/api/seeker/profile')
      .set('Authorization', `Bearer ${seeker.accessToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.profile).toBeDefined();
    expect(res.body.profile.userId).toBe(seeker.user.id);
  });

  test('❌ Cannot access profile without auth', async () => {
    const res = await request(app).get('/api/seeker/profile');
    expect(res.statusCode).toBe(401);
  });

});

describe('PUT /api/seeker/profile', () => {

  test('✅ Seeker can update their profile', async () => {
    const seeker = await createSeeker();

    const res = await request(app)
      .put('/api/seeker/profile')
      .set('Authorization', `Bearer ${seeker.accessToken}`)
      .send({
        headline: 'Full-Stack Developer | 3 years experience',
        bio: 'Passionate developer from Kathmandu',
        phone: '+977-9800000001',
        location: 'Kathmandu, Nepal',
        skills: ['react', 'nodejs', 'mongodb'],
        experienceLevel: 'mid',
        category: 'IT & Technology',
        interests: ['web development', 'cloud'],
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.profile.headline).toBe('Full-Stack Developer | 3 years experience');
    expect(res.body.profile.skills).toContain('react');
    expect(res.body.profile.skills).toContain('nodejs');
  });

  test('✅ Profile completion percentage updates after filling fields', async () => {
    const seeker = await createSeeker();

    const res = await request(app)
      .put('/api/seeker/profile')
      .set('Authorization', `Bearer ${seeker.accessToken}`)
      .send({
        headline: 'Developer',
        bio: 'My bio',
        phone: '+977-9800000001',
        location: 'Kathmandu',
        skills: ['react'],
      });

    expect(res.body.profile.profileCompletion).toBeGreaterThan(0);
  });

  test('✅ Skills are stored as lowercase', async () => {
    const seeker = await createSeeker();

    const res = await request(app)
      .put('/api/seeker/profile')
      .set('Authorization', `Bearer ${seeker.accessToken}`)
      .send({ skills: ['React', 'NodeJS', 'MongoDB'] });

    // Skills should all be lowercase in DB
    const profile = await JobSeekerProfile.findOne({ userId: seeker.user.id });
    profile.skills.forEach(skill => {
      expect(skill).toBe(skill.toLowerCase());
    });
  });

});

// ═══════════════════════════════════════════════════════════════════════════
// TEST SUITE 2: Resume Scoring
// ═══════════════════════════════════════════════════════════════════════════
describe('POST /api/seeker/score-resume', () => {

  test('❌ Cannot score resume without uploading one first', async () => {
    const seeker = await createSeeker();

    const res = await request(app)
      .post('/api/seeker/score-resume')
      .set('Authorization', `Bearer ${seeker.accessToken}`);

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/upload a resume/i);
  });

  test('✅ Resume score returns value between 0 and 100', async () => {
    const seeker = await createSeeker();

    // Manually set resumeURL and profile data to simulate upload
    await JobSeekerProfile.findOneAndUpdate(
      { userId: seeker.user.id },
      {
        resumeURL: 'https://cloudinary.com/fake-resume.pdf',
        skills: ['react', 'nodejs', 'mongodb', 'javascript', 'css'],
        bio: 'Experienced developer',
        headline: 'Full Stack Developer',
        qualifications: [{ degree: 'BSc CS', institution: 'Herald College', year: 2024 }],
        experience: [{ title: 'Developer', company: 'ABC', startDate: new Date('2023-01-01'), current: true }],
      }
    );

    const res = await request(app)
      .post('/api/seeker/score-resume')
      .set('Authorization', `Bearer ${seeker.accessToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.resumeScore).toBeGreaterThanOrEqual(0);
    expect(res.body.resumeScore).toBeLessThanOrEqual(100);
    expect(Array.isArray(res.body.resumeScoreDetails.feedback)).toBe(true);
  });

  test('✅ More complete profile gets higher score', async () => {
    const seeker1 = await createSeeker('seeker1@test.com');
    const seeker2 = await createSeeker('seeker2@test.com');

    // Seeker 1: minimal profile
    await JobSeekerProfile.findOneAndUpdate(
      { userId: seeker1.user.id },
      { resumeURL: 'https://cloudinary.com/resume1.pdf' }
    );

    // Seeker 2: complete profile
    await JobSeekerProfile.findOneAndUpdate(
      { userId: seeker2.user.id },
      {
        resumeURL: 'https://cloudinary.com/resume2.pdf',
        skills: ['react', 'nodejs', 'mongodb', 'javascript', 'express', 'css', 'html'],
        bio: 'Full stack developer with 3 years of experience',
        headline: 'Senior Full-Stack Developer',
        qualifications: [{ degree: 'BSc CS', institution: 'Herald College', year: 2024 }],
        experience: [{ title: 'Dev', company: 'Leapfrog', startDate: new Date(), current: true }],
      }
    );

    const res1 = await request(app)
      .post('/api/seeker/score-resume')
      .set('Authorization', `Bearer ${seeker1.accessToken}`);

    const res2 = await request(app)
      .post('/api/seeker/score-resume')
      .set('Authorization', `Bearer ${seeker2.accessToken}`);

    expect(res2.body.resumeScore).toBeGreaterThan(res1.body.resumeScore);
  });

});

// ═══════════════════════════════════════════════════════════════════════════
// TEST SUITE 3: Save / Unsave Jobs
// ═══════════════════════════════════════════════════════════════════════════
describe('POST /api/seeker/saved-jobs/:jobId', () => {

  test('✅ Seeker can save a job', async () => {
    const seeker = await createSeeker();
    const fakeJobId = '64a1b2c3d4e5f6a7b8c9d0e1';

    const res = await request(app)
      .post(`/api/seeker/saved-jobs/${fakeJobId}`)
      .set('Authorization', `Bearer ${seeker.accessToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.saved).toBe(true);
    expect(res.body.message).toMatch(/saved/i);
  });

  test('✅ Seeker can unsave a job (toggle)', async () => {
    const seeker = await createSeeker();
    const fakeJobId = '64a1b2c3d4e5f6a7b8c9d0e1';

    // Save
    await request(app)
      .post(`/api/seeker/saved-jobs/${fakeJobId}`)
      .set('Authorization', `Bearer ${seeker.accessToken}`);

    // Unsave
    const res = await request(app)
      .post(`/api/seeker/saved-jobs/${fakeJobId}`)
      .set('Authorization', `Bearer ${seeker.accessToken}`);

    expect(res.body.saved).toBe(false);
    expect(res.body.message).toMatch(/unsaved/i);
  });

});

// ═══════════════════════════════════════════════════════════════════════════
// TEST SUITE 4: Notifications
// ═══════════════════════════════════════════════════════════════════════════
describe('Notifications API', () => {

  test('✅ GET /api/notifications - user can get their notifications', async () => {
    const seeker = await createSeeker();

    // Create a notification manually
    await Notification.create({
      userId: seeker.user.id,
      type: 'system',
      title: 'Welcome!',
      message: 'Welcome to HireHub Nepal',
    });

    const res = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${seeker.accessToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.notifications.length).toBe(1);
    expect(res.body.unread).toBe(1);
  });

  test('✅ PUT /api/notifications/mark-all-read - marks all as read', async () => {
    const seeker = await createSeeker();

    // Create multiple notifications
    await Notification.insertMany([
      { userId: seeker.user.id, type: 'system', title: 'Notif 1', message: 'Message 1' },
      { userId: seeker.user.id, type: 'system', title: 'Notif 2', message: 'Message 2' },
    ]);

    // Mark all read
    const res = await request(app)
      .put('/api/notifications/mark-all-read')
      .set('Authorization', `Bearer ${seeker.accessToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);

    // Verify all are marked read
    const checkRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${seeker.accessToken}`);

    expect(checkRes.body.unread).toBe(0);
  });

  test('❌ Cannot access notifications without auth', async () => {
    const res = await request(app).get('/api/notifications');
    expect(res.statusCode).toBe(401);
  });

});
