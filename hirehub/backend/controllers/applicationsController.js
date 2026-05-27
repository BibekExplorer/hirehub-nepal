const { Application, Notification } = require('../models/index');
const JobListing = require('../models/JobListing');
const JobSeekerProfile = require('../models/JobSeekerProfile');

// ─── Job Seeker: Apply to a job ───────────────────────────────────────────────
// @route POST /api/applications/:jobId
// @access Private (jobseeker)
exports.applyToJob = async (req, res, next) => {
  try {
    const job = await JobListing.findById(req.params.jobId);
    if (!job || job.status !== 'approved') {
      return res.status(404).json({ success: false, message: 'Job not found or not available.' });
    }

    // Check if deadline passed
    if (job.deadline && new Date() > new Date(job.deadline)) {
      return res.status(400).json({ success: false, message: 'Application deadline has passed.' });
    }

    // Check duplicate application
    const existing = await Application.findOne({ jobId: job._id, seekerId: req.user._id });
    if (existing) {
      return res.status(400).json({ success: false, message: 'You have already applied to this job.' });
    }

    const seekerProfile = await JobSeekerProfile.findOne({ userId: req.user._id });

    const application = await Application.create({
      jobId: job._id,
      seekerId: req.user._id,
      seekerProfile: seekerProfile?._id,
      employerId: job.employerId,
      coverLetter: req.body.coverLetter,
      statusHistory: [{ status: 'applied', note: 'Application submitted' }],
    });

    // Link application to job
    await JobListing.findByIdAndUpdate(job._id, {
      $push: { applicants: application._id },
      $inc: { totalApplications: 1 },
    });

    // Link to seeker profile
    if (seekerProfile) {
      await JobSeekerProfile.findByIdAndUpdate(seekerProfile._id, {
        $push: { appliedJobs: application._id },
      });
    }

    // Notify employer
    await Notification.create({
      userId: job.employerId,
      type: 'new_applicant',
      title: 'New Application Received',
      message: `${req.user.name} applied for "${job.title}"`,
      link: `/employer/applications/${application._id}`,
      metadata: { applicationId: application._id, jobId: job._id },
    });

    res.status(201).json({ success: true, application });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ success: false, message: 'You have already applied to this job.' });
    }
    next(err);
  }
};

// ─── Job Seeker: Get my applications ─────────────────────────────────────────
// @route GET /api/applications/my
// @access Private (jobseeker)
exports.getMyApplications = async (req, res, next) => {
  try {
    const applications = await Application.find({ seekerId: req.user._id })
      .populate({
        path: 'jobId',
        select: 'title location jobType salary category status employerProfile',
        populate: { path: 'employerProfile', select: 'companyName logoURL' },
      })
      .sort({ appliedAt: -1 });

    res.json({ success: true, count: applications.length, applications });
  } catch (err) {
    next(err);
  }
};

// ─── Employer: Get applicants for a specific job ──────────────────────────────
// @route GET /api/applications/job/:jobId
// @access Private (employer)
exports.getJobApplicants = async (req, res, next) => {
  try {
    const job = await JobListing.findById(req.params.jobId);
    if (!job) return res.status(404).json({ success: false, message: 'Job not found.' });

    if (job.employerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    const { status, skills, experienceLevel, page = 1, limit = 20 } = req.query;
    const pageNum = Number(page);
    const limitNum = Number(limit);
    const skip = (pageNum - 1) * limitNum;

    const filter = { jobId: job._id };
    if (status) filter.status = status;

    const profileMatch = {};
    if (skills) profileMatch.skills = { $in: skills.split(',') };
    if (experienceLevel) profileMatch.experienceLevel = experienceLevel;
    const hasProfileFilter = Object.keys(profileMatch).length > 0;

    const [applications, total] = await Promise.all([
      Application.find(filter)
        .populate({
          path: 'seekerProfile',
          select: 'skills qualifications experienceLevel resumeURL videoURL resumeScore headline',
          ...(hasProfileFilter ? { match: profileMatch } : {}),
        })
        .populate('seekerId', 'name email avatar')
        .sort({ appliedAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Application.countDocuments(filter),
    ]);

    res.json({ success: true, count: applications.length, total, applications });
  } catch (err) {
    next(err);
  }
};

// ─── Employer: Update application status ─────────────────────────────────────
// @route PUT /api/applications/:id/status
// @access Private (employer)
exports.updateApplicationStatus = async (req, res, next) => {
  try {
    const { status, note } = req.body;
    const validStatuses = ['reviewed', 'shortlisted', 'interview', 'rejected', 'hired'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status.' });
    }

    const application = await Application.findById(req.params.id).populate('jobId', 'title employerId');
    if (!application) return res.status(404).json({ success: false, message: 'Application not found.' });

    if (application.jobId.employerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    application.status = status;
    application.statusHistory.push({ status, note });
    if (status === 'reviewed') application.reviewedAt = new Date();
    await application.save();

    // Notify job seeker
    const statusMessages = {
      reviewed: 'Your application is being reviewed.',
      shortlisted: '🎉 Congratulations! You have been shortlisted.',
      interview: '📅 You have been selected for an interview.',
      rejected: 'Your application was not selected this time.',
      hired: '🎊 Congratulations! You have been hired!',
    };

    await Notification.create({
      userId: application.seekerId,
      type: 'application_status',
      title: 'Application Update',
      message: `${application.jobId.title}: ${statusMessages[status]}`,
      link: `/seeker/applications`,
      metadata: { applicationId: application._id, status },
    });

    res.json({ success: true, application });
  } catch (err) {
    next(err);
  }
};

// ─── Employer: Add private note to application ────────────────────────────────
// @route PUT /api/applications/:id/note
// @access Private (employer)
exports.addEmployerNote = async (req, res, next) => {
  try {
    const application = await Application.findById(req.params.id).populate('jobId', 'employerId');
    if (!application) return res.status(404).json({ success: false, message: 'Not found.' });

    if (application.jobId.employerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    application.employerNotes = req.body.note;
    await application.save();

    res.json({ success: true, message: 'Note saved.' });
  } catch (err) {
    next(err);
  }
};
