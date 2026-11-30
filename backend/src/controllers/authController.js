const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Caretaker = require('../models/Caretaker');
const ApiError = require('../utils/ApiError');
const { sendResponse } = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');

const signToken = (user) =>
  jwt.sign(
    {
      id: user._id,
      role: user.role,
      tokenVersion: user.tokenVersion,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

const sanitizeUser = (userDoc) => {
  const obj = userDoc.toObject ? userDoc.toObject() : { ...userDoc };
  delete obj.password;
  delete obj.resetPasswordToken;
  delete obj.resetPasswordExpires;
  return obj;
};

/**
 * POST /api/auth/register
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone, dateOfBirth, gender, address } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const user = await User.create({
    name,
    email,
    password,
    role: role || 'user',
    phone,
    dateOfBirth,
    gender,
    address,
  });

  if (user.role === 'caretaker') {
    await Caretaker.create({ user: user._id });
  }

  const token = signToken(user);
  return sendResponse(res, 201, 'User registered successfully', {
    token,
    user: sanitizeUser(user),
  });
});

/**
 * POST /api/auth/login
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Contact an administrator.');
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  const token = signToken(user);
  return sendResponse(res, 200, 'Login successful', {
    token,
    user: sanitizeUser(user),
  });
});

/**
 * POST /api/auth/logout
 */
const logout = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, { $inc: { tokenVersion: 1 } });
  return sendResponse(res, 200, 'Logged out successfully', null);
});

/**
 * GET /api/auth/me
 */
const getMe = asyncHandler(async (req, res) => {
  let caretakerProfile = null;
  if (req.user.role === 'caretaker') {
    caretakerProfile = await Caretaker.findOne({ user: req.user._id });
  }

  return sendResponse(res, 200, 'Current user profile retrieved', {
    user: sanitizeUser(req.user),
    ...(caretakerProfile ? { caretakerProfile } : {}),
  });
});

/**
 * PATCH /api/auth/me
 */
const updateMe = asyncHandler(async (req, res) => {
  const allowedFields = ['name', 'phone', 'dateOfBirth', 'gender', 'address', 'emergencyContacts'];
  const updates = {};

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  const updatedUser = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  return sendResponse(res, 200, 'Profile updated successfully', {
    user: sanitizeUser(updatedUser),
  });
});

/**
 * POST /api/auth/forgot-password
 */
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });

  if (!user) {
    // Avoid user enumeration
    return sendResponse(
      res,
      200,
      'If an account with that email exists, a password reset token has been generated.',
      null
    );
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  const data =
    process.env.NODE_ENV === 'development'
      ? { resetToken: rawToken, expiresInMinutes: 15 }
      : null;

  return sendResponse(
    res,
    200,
    'If an account with that email exists, a password reset token has been generated.',
    data
  );
});

/**
 * POST /api/auth/reset-password
 */
const resetPassword = asyncHandler(async (req, res) => {
  const { token, newPassword } = req.body;
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+password +resetPasswordToken +resetPasswordExpires');

  if (!user) {
    throw new ApiError(400, 'Password reset token is invalid or has expired.');
  }

  user.password = newPassword;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  user.tokenVersion += 1;
  await user.save();

  return sendResponse(res, 200, 'Password reset successful. Please log in with your new password.', null);
});

module.exports = {
  register,
  login,
  logout,
  getMe,
  updateMe,
  forgotPassword,
  resetPassword,
};
