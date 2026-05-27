const express = require('express');
const router = express.Router();
const {
  getStats, getPendingEmployers, verifyEmployer, getPendingJobs,
  reviewJob, getAllUsers, toggleBanUser, getFraudReports, resolveReport,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('admin'));
router.get('/stats', getStats);
router.get('/employers/pending', getPendingEmployers);
router.put('/employers/:userId/verify', verifyEmployer);
router.get('/jobs/pending', getPendingJobs);
router.put('/jobs/:id/review', reviewJob);
router.get('/users', getAllUsers);
router.put('/users/:id/ban', toggleBanUser);
router.get('/reports', getFraudReports);
router.put('/reports/:id', resolveReport);

module.exports = router;
