const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Verify JWT bearer token and attach the authenticated user to req.user.
 */
const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication required. Please provide a Bearer token.');
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new ApiError(401, 'Authentication token is missing.');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new ApiError(401, 'Invalid or expired authentication token.');
  }

  const user = await User.findById(decoded.id).select('-password');
  if (!user) {
    throw new ApiError(401, 'User associated with this token no longer exists.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Contact an administrator.');
  }

  if (typeof decoded.tokenVersion === 'number' && decoded.tokenVersion !== user.tokenVersion) {
    throw new ApiError(401, 'Session has expired or been logged out. Please sign in again.');
  }

  req.user = user;
  next();
});

/**
 * Allow either a valid AI service API key (x-api-key) or a standard JWT user token.
 */
const protectAiOrUser = asyncHandler(async (req, res, next) => {
  const apiKey = req.headers['x-api-key'];
  if (apiKey && process.env.AI_SERVICE_API_KEY && apiKey === process.env.AI_SERVICE_API_KEY) {
    req.isAiService = true;
    return next();
  }

  return protect(req, res, next);
});

module.exports = { protect, protectAiOrUser };
