const { AppError } = require('./errors');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_TASK_STATUSES = Object.freeze(['Pending', 'In Progress', 'Completed']);
const ALLOWED_ROLES = Object.freeze(['admin', 'user']);

function parsePositiveIntId(rawId, resourceName = 'resource') {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, `Invalid ${resourceName} ID`);
  }
  return id;
}

function validateNonEmptyString(value, fieldName, minLength = 1) {
  if (typeof value !== 'string' || value.trim().length < minLength) {
    if (minLength > 1) {
      throw new AppError(400, `${fieldName} is required and must be at least ${minLength} characters`);
    }
    throw new AppError(400, `${fieldName} is required`);
  }
  return value.trim();
}

function validateEmail(email) {
  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    throw new AppError(400, 'A valid email address is required');
  }
  return email.trim().toLowerCase();
}

function validateTaskStatus(status) {
  if (!ALLOWED_TASK_STATUSES.includes(status)) {
    throw new AppError(
      400,
      `Invalid status. Allowed values: ${ALLOWED_TASK_STATUSES.join(', ')}`
    );
  }
  return status;
}

function validateRole(role) {
  if (!ALLOWED_ROLES.includes(role)) {
    throw new AppError(400, `Role must be either "admin" or "user"`);
  }
  return role;
}

module.exports = {
  ALLOWED_TASK_STATUSES,
  ALLOWED_ROLES,
  parsePositiveIntId,
  validateNonEmptyString,
  validateEmail,
  validateTaskStatus,
  validateRole,
};
