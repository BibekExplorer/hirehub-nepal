const JobListing = require('../models/JobListing');
const EmployerProfile = require('../models/EmployerProfile');
const JobSeekerProfile = require('../models/JobSeekerProfile');
const { Notification } = require('../models/index');

// ─── Public: Get all approved jobs with filters ───────────────────────────────
exports.getJobs = async (req, res, next) => {
  try {
    const {
      search, category, location, jobType, experienceLevel,
      salaryMin, salaryMax, isRemote, page = 1, limit = 12,
    } = req.query;

    const query = { status: 'approved' };

    if (search) query.$text = { $search: search };
    if (category) query.category = category;
    if (location) query.location = { $regex: location, $options: 'i' };
    if (jobType) query.jobType = jobType;
    if (experienceLevel) query.experienceLevel = experienceLevel;
    if (isRemote === 'true') query.isRemote = true;
    if (salaryMin || salaryMax) {
      query['salary.min'] = {};
      if (salaryMin) query['salary.min'].$gte = Number(salaryMin);
      if (salaryMax) query['salary.max'] = { $lte: Number(salaryMax) };
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [jobs, total] = await Promise.all([
      JobListing.find(query)
        .populate('employerProfile', 'companyName logoURL location isVerified')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      JobListing.countDocuments(query),
    ]);

    res.json({
      success: true,
      count: jobs.length,
      total,
      pages: Math.ceil(total / limit),
      currentPage: Number(page),
      jobs,
    });
  } catch (err) {
    next(err);
  }
};

// ─── Public: Get single job ───────────────────────────────────────────────────
exports.getJob = async (req, res, next) => {
  try {
    const job = await JobListing.findById(req.params.id)
      .populate('employerProfile', 'companyName logoURL location website companyDescription isVerified industry companySize')
      .lean();

    if (!job || job.status !== 'approved') {
      return res.status(404).json({ success: false, message: 'Job not found.' });
    }

    await JobListing.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } });
    res.json({ success: true, job });
  } catch (err) {
    next(err);
  }
};

// ─── Private: Personalised Job Recommendations ───────────────────────────────
// ✅ FIXED: MongoDB does NOT allow $text inside $or — it causes a query error.
// Fix: run text search separately and merge results with skills/category matches.
exports.getRecommendedJobs = async (req, res, next) => {
  try {
    const profile = await JobSeekerProfile.findOne({ userId: req.user._id });
    if (!profile) return res.json({ success: true, jobs: [] });

    const { skills = [], interests = [], experienceLevel, category, searchHistory = [] } = profile;

    const recentSearchTerms = searchHistory
      .slice(-5)
      .map((s) => s.query)
      .filter(Boolean)
      .join(' ');

    // Build $or conditions WITHOUT $text (MongoDB disallows $text inside $or)
    const orConditions = [];
    if (skills.length > 0) orConditions.push({ skills: { $in: skills } });

    const categoryTerms = [...interests, category].filter(Boolean);
    if (categoryTerms.length > 0) orConditions.push({ category: { $in: categoryTerms } });
    if (experienceLevel) orConditions.push({ experienceLevel });

    const baseQuery = {
      status: 'approved',
      deadline: { $gte: new Date() },
    };

    let jobs = [];

    // Run profile-based query
    if (orConditions.length > 0) {
      jobs = await JobListing.find({ ...baseQuery, $or: orConditions })
        .populate('employerProfile', 'companyName logoURL isVerified')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean();
    }

    // If we have search terms AND need more results, run separate $text query
    if (recentSearchTerms && jobs.length < 10) {
      const existingIds = new Set(jobs.map((j) => j._id.toString()));
      const textJobs = await JobListing.find({ ...baseQuery, $text: { $search: recentSearchTerms } })
        .populate('employerProfile', 'companyName logoURL isVerified')
        .sort({ createdAt: -1 })
        .limit(10 - jobs.length)
        .lean();

      // Merge without duplicates
      for (const job of textJobs) {
        if (!existingIds.has(job._id.toString())) jobs.push(job);
      }
    }

    // Fallback: if no profile data, return latest approved jobs
    if (jobs.length === 0) {
      jobs = await JobListing.find(baseQuery)
        .populate('employerProfile', 'companyName logoURL isVerified')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean();
    }

    res.json({ success: true, jobs });
  } catch (err) {
    next(err);
  }
};

// ─── Employer: Create job listing ────────────────────────────────────────────
exports.createJob = async (req, res, next) => {
  try {
    const employerProfile = await EmployerProfile.findOne({ userId: req.user._id });
    if (!employerProfile) {
      return res.status(404).json({ success: false, message: 'Employer profile not found.' });
    }

    const job = await JobListing.create({
      ...req.body,
      employerId: req.user._id,
      employerProfile: employerProfile._id,
      status: 'pending',
    });

    await EmployerProfile.findByIdAndUpdate(employerProfile._id, {
      $push: { postedJobs: job._id },
    });

    res.status(201).json({ success: true, job });
  } catch (err) {
    next(err);
  }
};

// ─── Employer: Update job listing ────────────────────────────────────────────
exports.updateJob = async (req, res, next) => {
  try {
    let job = await JobListing.findById(req.params.id);
    if (!job) return res.status(404).json({ success: false, message: 'Job not found.' });

    if (job.employerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this job.' });
    }

    const allowedFields = [
      'title', 'description', 'requirements', 'responsibilities',
      'category', 'skills', 'experienceLevel', 'jobType',
      'location', 'isRemote', 'salary', 'deadline',
    ];
    const updates = { status: 'pending' };
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    job = await JobListing.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    res.json({ success: true, job });
  } catch (err) {
    next(err);
  }
};

// ─── Employer: Delete / close job ────────────────────────────────────────────
exports.deleteJob = async (req, res, next) => {
  try {
    const job = await JobListing.findById(req.params.id);
    if (!job) return res.status(404).json({ success: false, message: 'Job not found.' });

    if (job.employerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    job.status = 'closed';
    await job.save();
    res.json({ success: true, message: 'Job listing closed.' });
  } catch (err) {
    next(err);
  }
};

// ─── Employer: Get own job listings ──────────────────────────────────────────
exports.getMyListings = async (req, res, next) => {
  try {
    const jobs = await JobListing.find({ employerId: req.user._id })
      .populate('applicants')
      .sort({ createdAt: -1 });
    res.json({ success: true, count: jobs.length, jobs });
  } catch (err) {
    next(err);
  }
};
