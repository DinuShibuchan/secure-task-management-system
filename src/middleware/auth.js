const jwt = require('jsonwebtoken');
const config = require('../config/env');
const userRepository = require('../repositories/user.repository');
const { AppError } = require('../utils/errors');

/**
 * Middleware to authenticate requests using a Bearer JWT token.
 */
function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError(401, 'Authentication token is missing or malformed'));
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(new AppError(401, 'Authentication token is missing'));
  }

  let decoded;
  try {
    decoded = jwt.verify(token, config.jwtSecret);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new AppError(401, 'Authentication token has expired'));
    }
    return next(new AppError(401, 'Invalid authentication token'));
  }

  const user = userRepository.findById(decoded.sub);
  if (!user) {
    return next(new AppError(401, 'User associated with this token no longer exists'));
  }

  req.user = user;
  return next();
}

/**
 * Middleware to authorize requests based on user roles.
 * @param  {...string} allowedRoles
 */
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError(401, 'Authentication required'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError(403, 'Forbidden: insufficient permissions'));
    }
    return next();
  };
}

module.exports = {
  authenticate,
  authorize,
};
