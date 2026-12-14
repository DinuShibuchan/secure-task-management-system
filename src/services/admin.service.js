const { withTransaction } = require('../db/database');
const taskRepository = require('../repositories/task.repository');
const userRepository = require('../repositories/user.repository');
const { AppError } = require('../utils/errors');
const { parsePositiveIntId, validateRole } = require('../utils/validation');

function listUsers() {
  return userRepository.findAll();
}

function updateUserRole(rawUserId, rawRole) {
  const userId = parsePositiveIntId(rawUserId, 'user');
  const role = validateRole(rawRole);

  return withTransaction((db) => {
    const existing = userRepository.findById(userId, db);
    if (!existing) {
      throw new AppError(404, 'User not found');
    }
    return userRepository.updateRole(userId, role, db);
  });
}

function getStats() {
  const totalUsers = userRepository.countAll();
  const taskCounts = taskRepository.countByStatus();

  const stats = {
    totalUsers,
    totalTasks: 0,
    tasksByStatus: {
      Pending: 0,
      'In Progress': 0,
      Completed: 0,
    },
  };

  for (const row of taskCounts) {
    stats.tasksByStatus[row.status] = row.count;
    stats.totalTasks += row.count;
  }

  return stats;
}

module.exports = {
  listUsers,
  updateUserRole,
  getStats,
};
