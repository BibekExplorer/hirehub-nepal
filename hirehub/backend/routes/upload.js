const express = require('express');
const router = express.Router();
const cloudinary = require('cloudinary').v2;
const multer = require('multer');
const JobSeekerProfile = require('../models/JobSeekerProfile');
const EmployerProfile = require('../models/EmployerProfile');
const { protect, authorize } = require('../middleware/auth');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const storage = multer.memoryStorage();
const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } }); // 50MB

// Upload resume PDF
router.post('/resume', protect, authorize('jobseeker'), upload.single('resume'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded.' });

    const b64 = Buffer.from(req.file.buffer).toString('base64');
    const dataURI = `data:${req.file.mimetype};base64,${b64}`;

    const result = await cloudinary.uploader.upload(dataURI, {
      resource_type: 'raw',
      folder: 'hirehub/resumes',
      public_id: `resume_${req.user._id}_${Date.now()}`,
    });

    const profile = await JobSeekerProfile.findOneAndUpdate(
      { userId: req.user._id },
      { resumeURL: result.secure_url, resumePublicId: result.public_id },
      { new: true }
    );

    res.json({ success: true, resumeURL: result.secure_url });
  } catch (err) { next(err); }
});

// Upload video introduction
router.post('/video', protect, authorize('jobseeker'), upload.single('video'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded.' });

    const b64 = Buffer.from(req.file.buffer).toString('base64');
    const dataURI = `data:${req.file.mimetype};base64,${b64}`;

    const result = await cloudinary.uploader.upload(dataURI, {
      resource_type: 'video',
      folder: 'hirehub/videos',
      public_id: `video_${req.user._id}_${Date.now()}`,
    });

    await JobSeekerProfile.findOneAndUpdate(
      { userId: req.user._id },
      { videoURL: result.secure_url, videoPublicId: result.public_id }
    );

    res.json({ success: true, videoURL: result.secure_url });
  } catch (err) { next(err); }
});

// Upload company logo
router.post('/logo', protect, authorize('employer'), upload.single('logo'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded.' });

    const b64 = Buffer.from(req.file.buffer).toString('base64');
    const dataURI = `data:${req.file.mimetype};base64,${b64}`;

    const result = await cloudinary.uploader.upload(dataURI, {
      folder: 'hirehub/logos',
      transformation: [{ width: 400, height: 400, crop: 'fit' }],
    });

    await EmployerProfile.findOneAndUpdate(
      { userId: req.user._id },
      { logoURL: result.secure_url, logoPublicId: result.public_id }
    );

    res.json({ success: true, logoURL: result.secure_url });
  } catch (err) { next(err); }
});

module.exports = router;
