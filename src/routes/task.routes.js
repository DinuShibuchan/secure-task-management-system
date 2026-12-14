const express = require('express');
const { authenticate } = require('../middleware/auth');
const taskService = require('../services/task.service');

const router = express.Router();

router.use(authenticate);

/**
 * POST /api/tasks
 * Create a new task for the authenticated user.
 */
router.post('/', (req, res, next) => {
  try {
    const task = taskService.createTask(req.body || {}, req.user);
    return res.status(201).json({
      message: 'Task created successfully',
      task,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/tasks
 * Retrieve tasks: Admins see all tasks; Users see only their own tasks.
 */
router.get('/', (req, res, next) => {
  try {
    const tasks = taskService.listTasks({ status: req.query.status }, req.user);
    return res.status(200).json({ tasks });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/tasks/:id
 * Retrieve a specific task if the user is the owner or an admin.
 */
router.get('/:id', (req, res, next) => {
  try {
    const task = taskService.getTaskById(req.params.id, req.user);
    return res.status(200).json({ task });
  } catch (err) {
    return next(err);
  }
});

/**
 * PUT /api/tasks/:id
 * Update a task if the user is the owner or an admin.
 */
router.put('/:id', (req, res, next) => {
  try {
    const task = taskService.updateTask(req.params.id, req.body || {}, req.user);
    return res.status(200).json({
      message: 'Task updated successfully',
      task,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * DELETE /api/tasks/:id
 * Delete a task if the user is the owner or an admin.
 */
router.delete('/:id', (req, res, next) => {
  try {
    const taskId = taskService.deleteTask(req.params.id, req.user);
    return res.status(200).json({
      message: 'Task deleted successfully',
      taskId,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
