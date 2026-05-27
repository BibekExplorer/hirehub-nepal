const express = require('express');
const router = express.Router();
const EmployerProfile = require('../models/EmployerProfile');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('employer'));

router.get('/profile', async (req, res, next) => {
  try {
    let profile = await EmployerProfile.findOne({ userId: req.user._id });
    res.json({ success: true, profile });
  } catch (err) { next(err); }
});

router.put('/profile', async (req, res, next) => {
  try {
    const allowed = ['companyName', 'companyDescription', 'industry', 'companySize', 'website', 'location', 'linkedIn', 'facebook'];
    const updates = {};
    allowed.forEach(f => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });
    const profile = await EmployerProfile.findOneAndUpdate({ userId: req.user._id }, updates, { new: true, upsert: true });
    res.json({ success: true, profile });
  } catch (err) { next(err); }
});

module.exports = router;
