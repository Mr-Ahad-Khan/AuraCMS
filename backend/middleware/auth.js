const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Authentication middleware to protect routes.
 * Inspects incoming requests for a JWT in:
 *   1. An HttpOnly cookie (named 'token') - preferred for web clients to prevent XSS.
 *   2. The Authorization header (Bearer token) - useful for API clients, mobile apps, or developers testing via Postman.
 */
const protect = async (req, res, next) => {
  let token;

  // 1. Read token from HttpOnly cookies first
  if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }
  // 2. Fall back to Authorization Bearer header if cookies aren't present
  else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  // If no token is provided, fail immediately
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access denied. No authentication token provided.',
    });
  }

  try {
    // Verify token validity
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Fetch the user from the database to ensure they still exist and aren't deleted.
    // We attach their full model instance (minus password) to `req.user`.
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'The user belonging to this token no longer exists.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error(`[Auth Middleware Error] Token verification failed: ${error.message}`);
    
    // Explicitly handle token expiry for the frontend to easily detect and force logouts
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Your session has expired. Please log in again.',
      });
    }

    return res.status(401).json({
      success: false,
      message: 'Invalid or malformed authentication token.',
    });
  }
};

/**
 * Optional authentication middleware.
 * Attempts to decode the JWT if available to identify logged-in users,
 * but allows the request to continue anonymously if no token is provided.
 * Essential for public feed APIs that display extra features/posts to logged-in users.
 */
const optionalProtect = async (req, res, next) => {
  let token;

  if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  } else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (user) {
      req.user = user;
    }
    next();
  } catch (error) {
    // We do not fail the request if token verification fails; we simply proceed as anonymous guest.
    next();
  }
};

/**
 * Role authorization helper.
 * Restricts access to routes based on user roles (Admin, Editor, Viewer).
 * @param {...string} roles - Permitted roles (e.g. 'Admin', 'Editor')
 */
const checkRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'User authentication required.',
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Role '${req.user.role}' is not authorized to perform this action.`,
      });
    }

    next();
  };
};

module.exports = { protect, optionalProtect, checkRole };
