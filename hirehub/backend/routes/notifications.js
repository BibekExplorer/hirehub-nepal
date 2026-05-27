const express = require('express');
const router = express.Router();
const { Notification } = require('../models/index');
const { protect } = require('../middleware/auth');

router.use(protect);

// GET all notifications
router.get('/', async (req, res, next) => {
  try {
    const notifications = await Notification.find({ userId: req.user._id })
      .sort({ createdAt: -1 }).limit(30);
    const unread = await Notification.countDocuments({ userId: req.user._id, isRead: false });
    res.json({ success: true, notifications, unread });
  } catch (err) { next(err); }
});

// ✅ FIX: /mark-all-read MUST come before /:id/read
// Otherwise Express treats "mark-all-read" as an :id param
router.put('/mark-all-read', async (req, res, next) => {
  try {
    await Notification.updateMany({ userId: req.user._id, isRead: false }, { isRead: true });
    res.json({ success: true });
  } catch (err) { next(err); }
});

router.put('/:id/read', async (req, res, next) => {
  try {
    await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { isRead: true }
    );
    res.json({ success: true });
  } catch (err) { next(err); }
});

module.exports = router;
