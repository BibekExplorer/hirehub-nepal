const express = require('express');
const router = express.Router();
const {
  applyToJob, getMyApplications, getJobApplicants,
  updateApplicationStatus, addEmployerNote,
} = require('../controllers/applicationsController');
const { protect, authorize } = require('../middleware/auth');

router.post('/:jobId', protect, authorize('jobseeker'), applyToJob);
router.get('/my', protect, authorize('jobseeker'), getMyApplications);
router.get('/job/:jobId', protect, authorize('employer'), getJobApplicants);
router.put('/:id/status', protect, authorize('employer'), updateApplicationStatus);
router.put('/:id/note', protect, authorize('employer'), addEmployerNote);

module.exports = router;
