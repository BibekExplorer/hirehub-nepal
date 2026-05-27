const mongoose = require('mongoose');

const JobListingSchema = new mongoose.Schema(
  {
    employerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    employerProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EmployerProfile',
    },

    // Core job details
    title: { type: String, required: [true, 'Job title is required'], trim: true },
    description: { type: String, required: [true, 'Job description is required'] },
    requirements: { type: String },
    responsibilities: { type: String },

    // Categorization (powers the matching engine)
    category: {
      type: String,
      required: true,
      enum: [
        'IT & Technology', 'Finance & Accounting', 'Marketing & Sales',
        'Healthcare', 'Education', 'Engineering', 'Design & Creative',
        'HR & Administration', 'Legal', 'Customer Service', 'Other',
      ],
    },
    skills: [{ type: String, lowercase: true, trim: true }],
    experienceLevel: {
      type: String,
      enum: ['fresher', 'junior', 'mid', 'senior', 'lead'],
      required: true,
    },
    jobType: {
      type: String,
      enum: ['full-time', 'part-time', 'contract', 'internship', 'remote'],
      required: true,
    },

    // Location & Salary
    location: { type: String, required: true },
    isRemote: { type: Boolean, default: false },
    salary: {
      min: { type: Number },
      max: { type: Number },
      currency: { type: String, default: 'NPR' },
      period: { type: String, enum: ['monthly', 'yearly', 'hourly'], default: 'monthly' },
      isNegotiable: { type: Boolean, default: false },
    },

    // Status managed by admin + employer
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'closed'],
      default: 'pending', // New listings need admin approval
    },
    deadline: { type: Date },

    // Applicant tracking
    applicants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Application',
      },
    ],
    totalApplications: { type: Number, default: 0 },
    views: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Text index for full-text search
JobListingSchema.index({
  title: 'text',
  description: 'text',
  skills: 'text',
  category: 'text',
});

module.exports = mongoose.model('JobListing', JobListingSchema);
