const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const JobSeekerProfile = require('../models/JobSeekerProfile');
const EmployerProfile = require('../models/EmployerProfile');
const { generateAccessToken, generateRefreshToken } = require('../middleware/auth');
const { Notification } = require('../models/index');

// Helper: send token response
const sendTokenResponse = async (user, statusCode, res) => {
  const accessToken = generateAccessToken(user._id, user.role);
  const refreshToken = generateRefreshToken(user._id);

  // Save refresh token
  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });

  res.status(statusCode).json({
    success: true,
    accessToken,
    refreshToken,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isVerified: user.isVerified,
      avatar: user.avatar,
    },
  });
};

// @desc   Register new user
// @route  POST /api/auth/register
// @access Public
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role, companyName } = req.body;

    if (!['jobseeker', 'employer'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role. Choose jobseeker or employer.' });
    }

    if (role === 'employer' && !companyName) {
      return res.status(400).json({ success: false, message: 'Company name is required for employers.' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email already registered.' });
    }

    const user = await User.create({ name, email, password, role });

    // Create role-specific profile
    if (role === 'jobseeker') {
      await JobSeekerProfile.create({ userId: user._id });
    } else if (role === 'employer') {
      await EmployerProfile.create({ userId: user._id, companyName });
      // Notify admin (system notification)
      await Notification.create({
        userId: user._id,
        type: 'system',
        title: 'Account Pending Verification',
        message: 'Your employer account has been created and is pending admin verification. You will be notified once verified.',
        link: '/employer/dashboard',
      });
    }

    await sendTokenResponse(user, 201, res);
  } catch (err) {
    next(err);
  }
};

// @desc   Login user
// @route  POST /api/auth/login
// @access Public
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password.' });
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Your account has been deactivated. Contact support.' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    await sendTokenResponse(user, 200, res);
  } catch (err) {
    next(err);
  }
};

// @desc   Refresh access token
// @route  POST /api/auth/refresh
// @access Public (requires valid refresh token)
exports.refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(401).json({ success: false, message: 'No refresh token provided.' });
    }

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.id);

    if (!user || user.refreshToken !== refreshToken) {
      return res.status(401).json({ success: false, message: 'Invalid refresh token.' });
    }

    const accessToken = generateAccessToken(user._id, user.role);
    res.json({ success: true, accessToken });
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Refresh token expired or invalid.' });
  }
};

// @desc   Get current logged-in user
// @route  GET /api/auth/me
// @access Private
exports.getMe = async (req, res) => {
  const user = req.user;
  res.json({
    success: true,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isVerified: user.isVerified,
      avatar: user.avatar,
    },
  });
};

// @desc   Forgot password - send reset email
// @route  POST /api/auth/forgot-password
// @access Public
exports.forgotPassword = async (req, res, next) => {
  try {
    const user = await User.findOne({ email: req.body.email });
    if (!user) {
      // Don't reveal if email exists
      return res.json({ success: true, message: 'If that email is registered, a reset link has been sent.' });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    user.passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.passwordResetExpire = Date.now() + 15 * 60 * 1000; // 15 minutes
    await user.save({ validateBeforeSave: false });

    // In production: send email with reset link
    // const resetURL = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;
    // await sendEmail({ to: user.email, subject: 'Password Reset', ... });

    res.json({ success: true, message: 'If that email is registered, a reset link has been sent.' });
  } catch (err) {
    next(err);
  }
};

// @desc   Reset password
// @route  PUT /api/auth/reset-password/:token
// @access Public
exports.resetPassword = async (req, res, next) => {
  try {
    const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpire: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired reset token.' });
    }

    user.password = req.body.password;
    user.passwordResetToken = undefined;
    user.passwordResetExpire = undefined;
    await user.save();

    await sendTokenResponse(user, 200, res);
  } catch (err) {
    next(err);
  }
};

// @desc   Logout - invalidate refresh token
// @route  POST /api/auth/logout
// @access Private
exports.logout = async (req, res) => {
  const user = await User.findById(req.user._id);
  user.refreshToken = null;
  await user.save({ validateBeforeSave: false });
  res.json({ success: true, message: 'Logged out successfully.' });
};
