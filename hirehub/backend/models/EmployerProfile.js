const mongoose = require('mongoose');

const EmployerProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
    },
    companyDescription: { type: String, maxlength: 2000 },
    industry: { type: String },
    companySize: {
      type: String,
      enum: ['1-10', '11-50', '51-200', '201-500', '500+'],
    },
    website: { type: String },
    location: { type: String },
    logoURL: { type: String, default: null },
    logoPublicId: { type: String, default: null },

    // Verification status (set by admin)
    isVerified: { type: Boolean, default: false },
    verificationBadge: { type: Boolean, default: false },
    verifiedAt: { type: Date, default: null },

    postedJobs: [{ type: mongoose.Schema.Types.ObjectId, ref: 'JobListing' }],

    // Social links
    linkedIn: { type: String },
    facebook: { type: String },

    // Stats
    totalHires: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('EmployerProfile', EmployerProfileSchema);
