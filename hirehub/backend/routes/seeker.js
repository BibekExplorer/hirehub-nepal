const express = require('express');
const router = express.Router();
const { getProfile, updateProfile, scoreResume, toggleSaveJob, trackSearch } = require('../controllers/seekerController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('jobseeker'));
router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.post('/score-resume', scoreResume);
router.post('/saved-jobs/:jobId', toggleSaveJob);
router.post('/search-history', trackSearch);

module.exports = router;
