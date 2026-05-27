const express = require('express');
const router = express.Router();
const {
  getJobs, getJob, getRecommendedJobs, createJob,
  updateJob, deleteJob, getMyListings,
} = require('../controllers/jobsController');
const { protect, authorize, requireVerifiedEmployer } = require('../middleware/auth');

// Public routes
router.get('/', getJobs);
router.get('/recommended', protect, authorize('jobseeker'), getRecommendedJobs);
router.get('/my-listings', protect, authorize('employer'), getMyListings);
router.get('/:id', getJob);

// Employer routes (verified only)
router.post('/', protect, authorize('employer'), requireVerifiedEmployer, createJob);
router.put('/:id', protect, authorize('employer'), requireVerifiedEmployer, updateJob);
router.delete('/:id', protect, authorize('employer', 'admin'), deleteJob);

module.exports = router;
