const { withTransaction } = require('../db/database');
const taskRepository = require('../repositories/task.repository');
const { AppError } = require('../utils/errors');
const {
  parsePositiveIntId,
  validateNonEmptyString,
  validateTaskStatus,
} = require('../utils/validation');

function assertTaskAccess(task, user, action = 'access') {
  if (user.role !== 'admin' && task.createdBy !== user.id) {
    throw new AppError(403, `Forbidden: you do not have permission to ${action} this task`);
  }
}

function createTask({ title, description = '', status = 'Pending' }, user) {
  const trimmedTitle = validateNonEmptyString(title, 'Task title');
  if (typeof description !== 'string') {
    throw new AppError(400, 'Task description must be a string');
  }
  const validatedStatus = validateTaskStatus(status);

  return withTransaction((db) =>
    taskRepository.create(
      {
        title: trimmedTitle,
        description: description.trim(),
        status: validatedStatus,
        createdBy: user.id,
      },
      db
    )
  );
}

function listTasks({ status } = {}, user) {
  const filter = {};
  if (user.role !== 'admin') {
    filter.createdBy = user.id;
  }
  if (status !== undefined && status !== '') {
    filter.status = validateTaskStatus(status);
  }
  return taskRepository.findAll(filter);
}

function getTaskById(rawId, user) {
  const taskId = parsePositiveIntId(rawId, 'task');
  const task = taskRepository.findById(taskId);
  if (!task) {
    throw new AppError(404, 'Task not found');
  }
  assertTaskAccess(task, user, 'access');
  return task;
}

function updateTask(rawId, payload, user) {
  const taskId = parsePositiveIntId(rawId, 'task');
  const { title, description, status } = payload || {};

  if (title === undefined && description === undefined && status === undefined) {
    throw new AppError(400, 'At least one field (title, description, or status) must be provided');
  }

  return withTransaction((db) => {
    const existing = taskRepository.findById(taskId, db);
    if (!existing) {
      throw new AppError(404, 'Task not found');
    }
    assertTaskAccess(existing, user, 'update');

    const nextTitle =
      title !== undefined ? validateNonEmptyString(title, 'Task title') : existing.title;

    let nextDescription = existing.description;
    if (description !== undefined) {
      if (typeof description !== 'string') {
        throw new AppError(400, 'Task description must be a string');
      }
      nextDescription = description.trim();
    }

    const nextStatus =
      status !== undefined ? validateTaskStatus(status) : existing.status;

    return taskRepository.updateById(
      taskId,
      {
        title: nextTitle,
        description: nextDescription,
        status: nextStatus,
      },
      db
    );
  });
}

function deleteTask(rawId, user) {
  const taskId = parsePositiveIntId(rawId, 'task');

  return withTransaction((db) => {
    const existing = taskRepository.findById(taskId, db);
    if (!existing) {
      throw new AppError(404, 'Task not found');
    }
    assertTaskAccess(existing, user, 'delete');
    taskRepository.deleteById(taskId, db);
    return taskId;
  });
}

module.exports = {
  createTask,
  listTasks,
  getTaskById,
  updateTask,
  deleteTask,
};
