const JobSeekerProfile = require('../models/JobSeekerProfile');

// ─── Get seeker profile ───────────────────────────────────────────────────────
// @route GET /api/seeker/profile
exports.getProfile = async (req, res, next) => {
  try {
    let profile = await JobSeekerProfile.findOne({ userId: req.user._id });
    if (!profile) {
      profile = await JobSeekerProfile.create({ userId: req.user._id });
    }
    res.json({ success: true, profile });
  } catch (err) {
    next(err);
  }
};

// ─── Update seeker profile ────────────────────────────────────────────────────
// @route PUT /api/seeker/profile
exports.updateProfile = async (req, res, next) => {
  try {
    const allowedFields = [
      'headline', 'bio', 'phone', 'location', 'skills', 'qualifications',
      'experience', 'experienceLevel', 'category', 'interests',
    ];

    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const profile = await JobSeekerProfile.findOneAndUpdate(
      { userId: req.user._id },
      updates,
      { new: true, runValidators: true, upsert: true }
    );

    res.json({ success: true, profile });
  } catch (err) {
    next(err);
  }
};

// ─── Mock Resume Scorer ───────────────────────────────────────────────────────
// @route POST /api/seeker/score-resume
// @desc  Analyzes resume and returns a score + feedback (mocked AI logic)
exports.scoreResume = async (req, res, next) => {
  try {
    const profile = await JobSeekerProfile.findOne({ userId: req.user._id });

    if (!profile?.resumeURL) {
      return res.status(400).json({ success: false, message: 'Please upload a resume first.' });
    }

    // ─── Mock Scoring Engine ──────────────────────────────────────────────────
    // In production: call Python microservice or use LLM API for actual analysis
    const skillCount = profile.skills?.length || 0;
    const hasQualifications = profile.qualifications?.length > 0;
    const hasExperience = profile.experience?.length > 0;
    const hasBio = !!profile.bio;
    const hasHeadline = !!profile.headline;

    const keywords = Math.min(100, skillCount * 8 + (hasExperience ? 20 : 0));
    const formatting = (hasBio ? 25 : 0) + (hasHeadline ? 25 : 0) + (hasQualifications ? 25 : 0) + 25;
    const completeness =
      (skillCount > 0 ? 25 : 0) +
      (hasQualifications ? 25 : 0) +
      (hasExperience ? 25 : 0) +
      (hasBio ? 25 : 0);

    const totalScore = Math.round((keywords * 0.4 + formatting * 0.3 + completeness * 0.3));

    const feedback = [];
    if (skillCount < 5) feedback.push('Add more relevant skills (aim for at least 5-8 key skills).');
    if (!hasExperience) feedback.push('Include work experience or internships to boost your score.');
    if (!hasQualifications) feedback.push('Add your educational qualifications.');
    if (!hasBio) feedback.push('Write a professional summary to introduce yourself.');
    if (!profile.videoURL) feedback.push('Consider adding a video introduction to stand out.');
    if (totalScore >= 80) feedback.push('Excellent resume! Your profile is very competitive.');
    else if (totalScore >= 60) feedback.push('Good profile. A few improvements can make it stand out more.');
    else feedback.push('Your profile needs more content to be competitive. Fill in all sections.');

    const scoreDetails = { keywords, formatting, completeness, feedback };

    const updatedProfile = await JobSeekerProfile.findOneAndUpdate(
      { userId: req.user._id },
      { resumeScore: totalScore, resumeScoreDetails: scoreDetails },
      { new: true }
    );

    res.json({
      success: true,
      resumeScore: totalScore,
      resumeScoreDetails: scoreDetails,
    });
  } catch (err) {
    next(err);
  }
};

// ─── Save/unsave a job ────────────────────────────────────────────────────────
// @route POST /api/seeker/saved-jobs/:jobId
exports.toggleSaveJob = async (req, res, next) => {
  try {
    const profile = await JobSeekerProfile.findOne({ userId: req.user._id });
    const jobId = req.params.jobId;

    const isSaved = profile.savedJobs.includes(jobId);
    const update = isSaved
      ? { $pull: { savedJobs: jobId } }
      : { $addToSet: { savedJobs: jobId } };

    await JobSeekerProfile.findByIdAndUpdate(profile._id, update);

    res.json({ success: true, saved: !isSaved, message: isSaved ? 'Job unsaved.' : 'Job saved.' });
  } catch (err) {
    next(err);
  }
};

// ─── Track search history ─────────────────────────────────────────────────────
// @route POST /api/seeker/search-history
exports.trackSearch = async (req, res, next) => {
  try {
    const { query, filters } = req.body;
    if (!query) return res.json({ success: true });

    await JobSeekerProfile.findOneAndUpdate(
      { userId: req.user._id },
      {
        $push: {
          searchHistory: {
            $each: [{ query, filters, searchedAt: new Date() }],
            $slice: -20, // Keep last 20 searches only
          },
        },
      }
    );

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};
