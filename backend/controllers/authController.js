const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Helper function to sign JWT tokens.
 */
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '7d', // Session lasts for 7 days
  });
};

/**
 * Utility to send token in HttpOnly cookie and JSON response.
 * Cookie-based sessions mitigate XSS theft risks for SPA frontends.
 */
const sendTokenResponse = (user, statusCode, res) => {
  const token = generateToken(user._id);

  const cookieOptions = {
    // 7 days in milliseconds
    expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    httpOnly: true, // Prevents Javascript access (crucial to stop XSS)
    secure: process.env.NODE_ENV === 'production', // Only send over HTTPS in production
    sameSite: 'strict', // Protects against CSRF attacks
  };

  // Convert mongoose model to object and remove password
  const userPayload = user.toObject();
  delete userPayload.password;

  res
    .status(statusCode)
    .cookie('token', token, cookieOptions)
    .json({
      success: true,
      token,
      user: userPayload,
    });
};

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
exports.register = async (req, res, next) => {
  const { username, email, password, role } = req.body;

  try {
    // Check if user already exists (Mongoose unique constraint will catch this, but explicit check provides faster, cleaner responses)
    const emailExists = await User.findOne({ email });
    if (emailExists) {
      return res.status(400).json({
        success: false,
        message: 'An account is already registered with this email address.',
      });
    }

    const usernameExists = await User.findOne({ username });
    if (usernameExists) {
      return res.status(400).json({
        success: false,
        message: 'This username is already taken.',
      });
    }

    // Create user. Role validation is handled by User schema enum.
    const user = await User.create({
      username,
      email,
      password,
      role, // If role is undefined, schema defaults to 'Viewer'
    });

    console.log(`[Auth API] New user registered: ${user.username} (${user.role})`);
    sendTokenResponse(user, 201, res);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Authenticate user & get token
 * @route   POST /api/auth/login
 * @access  Public
 */
exports.login = async (req, res, next) => {
  const { email, password } = req.body;

  try {
    // Basic validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password.',
      });
    }

    // Check for user. We explicitly select the password because it's excluded by default.
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. Please check email and password.',
      });
    }

    // Verify password match using the User model instance method
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. Please check email and password.',
      });
    }

    console.log(`[Auth API] User logged in: ${user.username}`);
    sendTokenResponse(user, 200, res);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get current authenticated user profile
 * @route   GET /api/auth/me
 * @access  Private (Requires authentication token)
 */
exports.getMe = async (req, res, next) => {
  try {
    // Since req.user is already set by protect middleware, we return it directly.
    res.status(200).json({
      success: true,
      user: req.user,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Log user out (clears cookie)
 * @route   POST /api/auth/logout
 * @access  Private
 */
exports.logout = async (req, res, next) => {
  try {
    // We clear the HttpOnly cookie by setting its expiration to the past.
    res.cookie('token', 'none', {
      expires: new Date(Date.now() + 10 * 1000),
      httpOnly: true,
    });

    res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
    });
  } catch (error) {
    next(error);
  }
};
