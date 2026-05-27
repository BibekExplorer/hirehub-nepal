const mongoose = require('mongoose');

const JobSeekerProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    // Professional info
    headline: { type: String, maxlength: 200 },
    bio: { type: String, maxlength: 1000 },
    phone: { type: String },
    location: { type: String },
    
    // Categorization fields (used by recommendation engine)
    skills: [{ type: String, lowercase: true, trim: true }],
    qualifications: [
      {
        degree: String,
        institution: String,
        year: Number,
        grade: String,
      },
    ],
    experience: [
      {
        title: String,
        company: String,
        startDate: Date,
        endDate: Date,
        current: { type: Boolean, default: false },
        description: String,
      },
    ],
    experienceLevel: {
      type: String,
      enum: ['fresher', 'junior', 'mid', 'senior', 'lead'],
      default: 'fresher',
    },
    category: { type: String }, // e.g., "IT", "Finance", "Marketing"
    interests: [{ type: String }],

    // Files
    resumeURL: { type: String, default: null },
    resumePublicId: { type: String, default: null },
    videoURL: { type: String, default: null },
    videoPublicId: { type: String, default: null },
    
    // AI Resume Score (mocked initially)
    resumeScore: { type: Number, default: null, min: 0, max: 100 },
    resumeScoreDetails: {
      keywords: Number,
      formatting: Number,
      completeness: Number,
      feedback: [String],
    },

    // Behavioral data (powers recommendations)
    searchHistory: [
      {
        query: String,
        filters: mongoose.Schema.Types.Mixed,
        searchedAt: { type: Date, default: Date.now },
      },
    ],
    appliedJobs: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Application',
      },
    ],
    savedJobs: [{ type: mongoose.Schema.Types.ObjectId, ref: 'JobListing' }],

    // Profile completion percentage
    profileCompletion: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Calculate profile completion before save
JobSeekerProfileSchema.pre('save', function (next) {
  const fields = [
    this.headline, this.bio, this.phone, this.location,
    this.skills?.length, this.qualifications?.length,
    this.resumeURL, this.videoURL,
  ];
  const filled = fields.filter(Boolean).length;
  this.profileCompletion = Math.round((filled / fields.length) * 100);
  next();
});

module.exports = mongoose.model('JobSeekerProfile', JobSeekerProfileSchema);
