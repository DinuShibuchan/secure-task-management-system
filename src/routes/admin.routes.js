const express = require('express');
const { authenticate, authorize } = require('../middleware/auth');
const adminService = require('../services/admin.service');

const router = express.Router();

router.use(authenticate, authorize('admin'));

/**
 * GET /api/admin/users
 * List all registered users (Admin only).
 */
router.get('/users', (req, res, next) => {
  try {
    const users = adminService.listUsers();
    return res.status(200).json({ users });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/admin/users/:id/role
 * Update a user's role (Admin only).
 */
router.patch('/users/:id/role', (req, res, next) => {
  try {
    const user = adminService.updateUserRole(req.params.id, req.body?.role);
    return res.status(200).json({
      message: 'User role updated successfully',
      user,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/admin/stats
 * Get system-wide task and user statistics (Admin only).
 */
router.get('/stats', (req, res, next) => {
  try {
    const stats = adminService.getStats();
    return res.status(200).json({ stats });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
