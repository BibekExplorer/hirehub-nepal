const mongoose = require('mongoose');

// ─── Application Model ────────────────────────────────────────────────────────
const ApplicationSchema = new mongoose.Schema(
  {
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'JobListing',
      required: true,
    },
    seekerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    seekerProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'JobSeekerProfile',
    },
    employerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // Application status pipeline
    status: {
      type: String,
      enum: ['applied', 'reviewed', 'shortlisted', 'interview', 'rejected', 'hired'],
      default: 'applied',
    },
    statusHistory: [
      {
        status: String,
        changedAt: { type: Date, default: Date.now },
        note: String,
      },
    ],

    // Cover letter or note from applicant
    coverLetter: { type: String, maxlength: 2000 },

    // Employer notes (private)
    employerNotes: { type: String },

    appliedAt: { type: Date, default: Date.now },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

// Prevent duplicate applications
ApplicationSchema.index({ jobId: 1, seekerId: 1 }, { unique: true });

// ─── Notification Model ───────────────────────────────────────────────────────
const NotificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: [
        'application_status',   // Application status changed
        'new_applicant',        // Employer: someone applied
        'job_recommended',      // New job recommendation
        'employer_verified',    // Employer account verified
        'job_approved',         // Job listing approved by admin
        'job_rejected',         // Job listing rejected by admin
        'system',               // General system messages
      ],
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    isRead: { type: Boolean, default: false },
    link: { type: String }, // Frontend route to navigate to
    metadata: { type: mongoose.Schema.Types.Mixed }, // Extra data
  },
  { timestamps: true }
);

// ─── FraudReport Model ────────────────────────────────────────────────────────
const FraudReportSchema = new mongoose.Schema(
  {
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reportedEntity: { type: mongoose.Schema.Types.ObjectId, required: true },
    entityType: { type: String, enum: ['job', 'employer', 'user'], required: true },
    reason: {
      type: String,
      enum: [
        'fake_job', 'misleading_info', 'scam', 'inappropriate_content',
        'harassment', 'duplicate', 'other',
      ],
      required: true,
    },
    description: { type: String, maxlength: 1000 },
    status: {
      type: String,
      enum: ['pending', 'reviewed', 'resolved', 'dismissed'],
      default: 'pending',
    },
    adminNote: { type: String },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = {
  Application: mongoose.model('Application', ApplicationSchema),
  Notification: mongoose.model('Notification', NotificationSchema),
  FraudReport: mongoose.model('FraudReport', FraudReportSchema),
};
