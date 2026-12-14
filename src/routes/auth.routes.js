const express = require('express');
const authService = require('../services/auth.service');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

/**
 * POST /api/auth/register
 * Register a new user with role 'user'.
 */
router.post('/register', async (req, res, next) => {
  try {
    const user = await authService.register(req.body || {});
    return res.status(201).json({
      message: 'User registered successfully',
      user,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/auth/login
 * Authenticate a user and return a JWT token.
 */
router.post('/login', async (req, res, next) => {
  try {
    const { token, user } = await authService.login(req.body || {});
    return res.status(200).json({
      message: 'Login successful',
      token,
      user,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/auth/me
 * Return the authenticated user's profile.
 */
router.get('/me', authenticate, (req, res) => {
  return res.status(200).json({ user: req.user });
});

module.exports = router;
