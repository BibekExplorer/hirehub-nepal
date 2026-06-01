const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// ─── Import Models ─────────────────────────────────────────────────────────
const User = require('./models/User');
const JobSeekerProfile = require('./models/JobSeekerProfile');
const EmployerProfile = require('./models/EmployerProfile');
const JobListing = require('./models/JobListing');

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ MongoDB connected');

    // ─── Clear existing data ─────────────────────────────────────────────
    await User.deleteMany({});
    await JobSeekerProfile.deleteMany({});
    await EmployerProfile.deleteMany({});
    await JobListing.deleteMany({});
    console.log('🗑️  Old data cleared');

    // ─── 1. Create Admin ──────────────────────────────────────────────────
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@demo.com',
      password: 'demo123',
      role: 'admin',
      isVerified: true,
    });
    console.log('👑 Admin created:', admin.email);

    // ─── 2. Create Employer ───────────────────────────────────────────────
    const employer = await User.create({
      name: 'Leapfrog Technology',
      email: 'employer@demo.com',
      password: 'demo123',
      role: 'employer',
      isVerified: true,
    });

    const employerProfile = await EmployerProfile.create({
      userId: employer._id,
      companyName: 'Leapfrog Technology',
      companyDescription: 'Leapfrog Technology is one of Nepal\'s leading IT companies, specializing in software development, mobile apps, and digital transformation.',
      industry: 'IT & Technology',
      companySize: '51-200',
      website: 'https://lftechnology.com',
      location: 'Kathmandu, Nepal',
      isVerified: true,
      verificationBadge: true,
      verifiedAt: new Date(),
    });
    console.log('🏢 Employer created:', employer.email);

    // ─── 3. Create Job Seeker ─────────────────────────────────────────────
    const seeker = await User.create({
      name: 'Bibek Sharma',
      email: 'seeker@demo.com',
      password: 'demo123',
      role: 'jobseeker',
      isVerified: false,
    });

    await JobSeekerProfile.create({
      userId: seeker._id,
      headline: 'Full-Stack Developer | React & Node.js',
      bio: 'Passionate web developer with 2 years of experience building modern web applications using React, Node.js, and MongoDB.',
      phone: '+977-9800000001',
      location: 'Kathmandu, Nepal',
      skills: ['react', 'nodejs', 'mongodb', 'javascript', 'express', 'html', 'css'],
      experienceLevel: 'junior',
      category: 'IT & Technology',
      interests: ['web development', 'cloud computing', 'open source'],
      qualifications: [
        {
          degree: 'BSc (Hons) Computer Science',
          institution: 'Herald College Kathmandu',
          year: 2024,
          grade: 'Merit',
        }
      ],
      experience: [
        {
          title: 'Frontend Developer Intern',
          company: 'CloudFactory Nepal',
          startDate: new Date('2023-06-01'),
          endDate: new Date('2023-09-01'),
          current: false,
          description: 'Worked on React components and REST API integration.',
        }
      ],
    });
    console.log('🎯 Job Seeker created:', seeker.email);

    // ─── 4. Create Sample Job Listings ───────────────────────────────────
    const jobs = [
      {
        employerId: employer._id,
        employerProfile: employerProfile._id,
        title: 'Senior React Developer',
        description: 'We are looking for an experienced React developer to join our growing team. You will work on building modern, scalable web applications for our international clients.\n\nYou will collaborate with cross-functional teams to deliver high-quality software solutions.',
        requirements: 'Minimum 3 years of experience with React.js\nStrong understanding of JavaScript ES6+\nExperience with REST APIs and state management\nFamiliarity with Git and Agile methodology',
        responsibilities: 'Develop and maintain React.js applications\nCollaborate with backend developers on API integration\nWrite clean, maintainable code with unit tests\nParticipate in code reviews and sprint planning',
        category: 'IT & Technology',
        skills: ['react', 'javascript', 'html', 'css', 'git', 'rest api'],
        experienceLevel: 'senior',
        jobType: 'full-time',
        location: 'Kathmandu, Nepal',
        salary: { min: 80000, max: 120000, currency: 'NPR', period: 'monthly' },
        status: 'approved',
        deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
      {
        employerId: employer._id,
        employerProfile: employerProfile._id,
        title: 'Node.js Backend Developer',
        description: 'Join our backend team to build robust APIs and microservices using Node.js and MongoDB. You will work on exciting projects for clients across the US and Europe.',
        requirements: '2+ years experience with Node.js and Express.js\nStrong knowledge of MongoDB and Mongoose\nUnderstanding of REST API best practices\nExperience with JWT authentication',
        responsibilities: 'Design and build RESTful APIs\nWork with MongoDB databases\nWrite technical documentation\nEnsure API security and performance',
        category: 'IT & Technology',
        skills: ['nodejs', 'express', 'mongodb', 'javascript', 'rest api', 'jwt'],
        experienceLevel: 'mid',
        jobType: 'full-time',
        location: 'Kathmandu, Nepal',
        salary: { min: 60000, max: 90000, currency: 'NPR', period: 'monthly' },
        status: 'approved',
        deadline: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000),
      },
      {
        employerId: employer._id,
        employerProfile: employerProfile._id,
        title: 'UI/UX Designer',
        description: 'We are looking for a creative UI/UX designer to design beautiful and intuitive user interfaces for our web and mobile applications.',
        requirements: 'Strong portfolio of UI/UX design work\nProficiency in Figma or Adobe XD\nUnderstanding of user-centered design principles\nBasic knowledge of HTML and CSS is a plus',
        responsibilities: 'Create wireframes, prototypes, and final designs\nConduct user research and usability testing\nCollaborate with developers on implementation\nMaintain design system and style guides',
        category: 'Design & Creative',
        skills: ['figma', 'ui design', 'ux design', 'wireframing', 'prototyping'],
        experienceLevel: 'mid',
        jobType: 'full-time',
        location: 'Kathmandu, Nepal',
        salary: { min: 50000, max: 80000, currency: 'NPR', period: 'monthly' },
        status: 'approved',
        deadline: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
      },
      {
        employerId: employer._id,
        employerProfile: employerProfile._id,
        title: 'Junior Web Developer (Fresher)',
        description: 'Great opportunity for fresh graduates to kickstart their career in web development. We provide mentorship and a great learning environment.',
        requirements: 'BSc in Computer Science or related field\nBasic knowledge of HTML, CSS, JavaScript\nEagerness to learn and grow\nGood communication skills',
        responsibilities: 'Assist senior developers in building web applications\nFix bugs and write clean code\nLearn new technologies and frameworks\nParticipate in team meetings',
        category: 'IT & Technology',
        skills: ['html', 'css', 'javascript', 'react'],
        experienceLevel: 'fresher',
        jobType: 'full-time',
        location: 'Kathmandu, Nepal',
        salary: { min: 25000, max: 40000, currency: 'NPR', period: 'monthly' },
        status: 'approved',
        deadline: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
      },
      {
        employerId: employer._id,
        employerProfile: employerProfile._id,
        title: 'Digital Marketing Specialist',
        description: 'We are hiring a Digital Marketing Specialist to manage our social media presence and run paid advertising campaigns.',
        requirements: '2+ years of digital marketing experience\nExperience with Google Ads and Facebook Ads\nStrong analytical skills\nKnowledge of SEO and content marketing',
        responsibilities: 'Manage social media accounts and content calendar\nRun and optimize paid ad campaigns\nAnalyze campaign performance and report metrics\nCoordinate with design team for creatives',
        category: 'Marketing & Sales',
        skills: ['digital marketing', 'seo', 'google ads', 'social media', 'content marketing'],
        experienceLevel: 'mid',
        jobType: 'full-time',
        location: 'Kathmandu, Nepal',
        salary: { min: 45000, max: 70000, currency: 'NPR', period: 'monthly' },
        status: 'approved',
        deadline: new Date(Date.now() + 18 * 24 * 60 * 60 * 1000),
      },
      {
        employerId: employer._id,
        employerProfile: employerProfile._id,
        title: 'Remote React Native Developer',
        description: 'Looking for a React Native developer to work on our mobile applications remotely. Flexible working hours and competitive salary.',
        requirements: '2+ years of React Native experience\nPublished apps on App Store or Play Store\nStrong JavaScript skills\nExperience with REST APIs and Redux',
        responsibilities: 'Build cross-platform mobile apps using React Native\nIntegrate REST APIs\nOptimize app performance\nCollaborate with remote team via Slack and Zoom',
        category: 'IT & Technology',
        skills: ['react native', 'javascript', 'mobile development', 'redux', 'rest api'],
        experienceLevel: 'mid',
        jobType: 'remote',
        location: 'Remote',
        isRemote: true,
        salary: { min: 70000, max: 110000, currency: 'NPR', period: 'monthly' },
        status: 'approved',
        deadline: new Date(Date.now() + 28 * 24 * 60 * 60 * 1000),
      },
    ];

    await JobListing.insertMany(jobs);
    console.log(`💼 ${jobs.length} job listings created`);

    // ─── Done ─────────────────────────────────────────────────────────────
    console.log('\n🎉 Database seeded successfully!\n');
    console.log('─────────────────────────────────────');
    console.log('Demo Login Credentials:');
    console.log('─────────────────────────────────────');
    console.log('👑 Admin    → admin@demo.com    / demo123');
    console.log('🏢 Employer → employer@demo.com / demo123');
    console.log('🎯 Seeker   → seeker@demo.com   / demo123');
    console.log('─────────────────────────────────────\n');

    process.exit(0);
  } catch (err) {
    console.error('❌ Seed failed:', err.message);
    process.exit(1);
  }
};

seed(); 
