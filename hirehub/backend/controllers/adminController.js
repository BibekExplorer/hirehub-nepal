const User = require('../models/User');
const JobListing = require('../models/JobListing');
const EmployerProfile = require('../models/EmployerProfile');
const JobSeekerProfile = require('../models/JobSeekerProfile');
const { Application, Notification, FraudReport } = require('../models/index');

// ─── Admin: Platform stats ────────────────────────────────────────────────────
// @route GET /api/admin/stats
exports.getStats = async (req, res, next) => {
  try {
    const [
      totalUsers, totalJobSeekers, totalEmployers, verifiedEmployers,
      totalJobs, pendingJobs, approvedJobs,
      totalApplications, pendingReports,
    ] = await Promise.all([
      User.countDocuments({ isActive: true }),
      User.countDocuments({ role: 'jobseeker', isActive: true }),
      User.countDocuments({ role: 'employer', isActive: true }),
      User.countDocuments({ role: 'employer', isVerified: true }),
      JobListing.countDocuments(),
      JobListing.countDocuments({ status: 'pending' }),
      JobListing.countDocuments({ status: 'approved' }),
      Application.countDocuments(),
      FraudReport.countDocuments({ status: 'pending' }),
    ]);

    res.json({
      success: true,
      stats: {
        users: { total: totalUsers, jobSeekers: totalJobSeekers, employers: totalEmployers, verifiedEmployers },
        jobs: { total: totalJobs, pending: pendingJobs, approved: approvedJobs },
        applications: { total: totalApplications },
        reports: { pending: pendingReports },
      },
    });
  } catch (err) {
    next(err);
  }
};

// ─── Admin: Get pending employer verifications ────────────────────────────────
// @route GET /api/admin/employers/pending
exports.getPendingEmployers = async (req, res, next) => {
  try {
    const employers = await EmployerProfile.find({ isVerified: false })
      .populate('userId', 'name email createdAt isActive')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: employers.length, employers });
  } catch (err) {
    next(err);
  }
};

// ─── Admin: Verify employer ───────────────────────────────────────────────────
// @route PUT /api/admin/employers/:userId/verify
exports.verifyEmployer = async (req, res, next) => {
  try {
    const { action } = req.body; // 'approve' or 'reject'
    const user = await User.findById(req.params.userId);
    if (!user || user.role !== 'employer') {
      return res.status(404).json({ success: false, message: 'Employer not found.' });
    }

    if (action === 'approve') {
      user.isVerified = true;
      await user.save();
      await EmployerProfile.findOneAndUpdate(
        { userId: user._id },
        { isVerified: true, verificationBadge: true, verifiedAt: new Date() }
      );

      await Notification.create({
        userId: user._id,
        type: 'employer_verified',
        title: 'Account Verified ✅',
        message: 'Your employer account has been verified. You can now post job listings.',
        link: '/employer/dashboard',
      });
    } else {
      await Notification.create({
        userId: user._id,
        type: 'system',
        title: 'Verification Update',
        message: 'Your employer account verification was not approved. Please contact support for more details.',
        link: '/support',
      });
    }

    res.json({ success: true, message: `Employer ${action === 'approve' ? 'verified' : 'rejected'}.` });
  } catch (err) {
    next(err);
  }
};

// ─── Admin: Get pending job listings ─────────────────────────────────────────
// @route GET /api/admin/jobs/pending
exports.getPendingJobs = async (req, res, next) => {
  try {
    const jobs = await JobListing.find({ status: 'pending' })
      .populate('employerProfile', 'companyName isVerified')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: jobs.length, jobs });
  } catch (err) {
    next(err);
  }
};

// ─── Admin: Approve/reject job listing ───────────────────────────────────────
// @route PUT /api/admin/jobs/:id/review
exports.reviewJob = async (req, res, next) => {
  try {
    const { action, reason } = req.body;
    const job = await JobListing.findById(req.params.id);
    if (!job) return res.status(404).json({ success: false, message: 'Job not found.' });

    job.status = action === 'approve' ? 'approved' : 'rejected';
    await job.save();

    await Notification.create({
      userId: job.employerId,
      type: action === 'approve' ? 'job_approved' : 'job_rejected',
      title: action === 'approve' ? 'Job Listing Approved ✅' : 'Job Listing Rejected',
      message: action === 'approve'
        ? `Your job listing "${job.title}" has been approved and is now live.`
        : `Your job listing "${job.title}" was rejected. ${reason ? 'Reason: ' + reason : ''}`,
      link: `/employer/listings`,
      metadata: { jobId: job._id },
    });

    res.json({ success: true, message: `Job ${action === 'approve' ? 'approved' : 'rejected'}.` });
  } catch (err) {
    next(err);
  }
};

// ─── Admin: Get all users ─────────────────────────────────────────────────────
// @route GET /api/admin/users
exports.getAllUsers = async (req, res, next) => {
  try {
    const { role, page = 1, limit = 20 } = req.query;
    const pageNum = Number(page);
    const limitNum = Number(limit);
    const filter = {};
    if (role) filter.role = role;

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('-password -refreshToken')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      User.countDocuments(filter),
    ]);

    res.json({ success: true, count: users.length, total, users });
  } catch (err) {
    next(err);
  }
};

// ─── Admin: Ban/unban user ────────────────────────────────────────────────────
// @route PUT /api/admin/users/:id/ban
exports.toggleBanUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    if (user.role === 'admin') return res.status(400).json({ success: false, message: 'Cannot ban admin.' });

    user.isActive = !user.isActive;
    await user.save({ validateBeforeSave: false });

    res.json({ success: true, message: `User ${user.isActive ? 'unbanned' : 'banned'} successfully.` });
  } catch (err) {
    next(err);
  }
};

// ─── Admin: Get fraud reports ─────────────────────────────────────────────────
// @route GET /api/admin/reports
exports.getFraudReports = async (req, res, next) => {
  try {
    const reports = await FraudReport.find()
      .populate('reportedBy', 'name email role')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: reports.length, reports });
  } catch (err) {
    next(err);
  }
};

// ─── Admin: Resolve fraud report ──────────────────────────────────────────────
// @route PUT /api/admin/reports/:id
exports.resolveReport = async (req, res, next) => {
  try {
    const report = await FraudReport.findByIdAndUpdate(
      req.params.id,
      {
        status: req.body.status,
        adminNote: req.body.adminNote,
        resolvedAt: new Date(),
      },
      { new: true }
    );

    if (!report) return res.status(404).json({ success: false, message: 'Report not found.' });
    res.json({ success: true, report });
  } catch (err) {
    next(err);
  }
};
