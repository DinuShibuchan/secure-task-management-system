const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { withTransaction } = require('../db/database');
const userRepository = require('../repositories/user.repository');
const { AppError } = require('../utils/errors');
const { validateEmail, validateNonEmptyString } = require('../utils/validation');

async function register({ name, email, password }) {
  const trimmedName = validateNonEmptyString(name, 'Name', 2);
  const normalizedEmail = validateEmail(email);

  if (typeof password !== 'string' || password.length < 6) {
    throw new AppError(400, 'Password is required and must be at least 6 characters');
  }

  const existing = userRepository.findAuthRecordByEmail(normalizedEmail);
  if (existing) {
    throw new AppError(400, 'Email address is already registered');
  }

  const passwordHash = await bcrypt.hash(password, config.bcryptRounds);

  try {
    const user = withTransaction((db) =>
      userRepository.create(
        {
          name: trimmedName,
          email: normalizedEmail,
          passwordHash,
          role: 'user',
        },
        db
      )
    );
    return user;
  } catch (err) {
    if (err && (err.code === 'ERR_SQLITE_ERROR' || String(err.message).includes('UNIQUE'))) {
      throw new AppError(400, 'Email address is already registered');
    }
    throw err;
  }
}

async function login({ email, password }) {
  if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
    throw new AppError(400, 'Email and password are required');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const userRecord = userRepository.findAuthRecordByEmail(normalizedEmail);

  if (!userRecord) {
    throw new AppError(401, 'Invalid email or password');
  }

  const isPasswordValid = await bcrypt.compare(password, userRecord.password_hash);
  if (!isPasswordValid) {
    throw new AppError(401, 'Invalid email or password');
  }

  const token = jwt.sign(
    {
      sub: userRecord.id,
      email: userRecord.email,
      role: userRecord.role,
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );

  return {
    token,
    user: userRepository.sanitizeUser(userRecord),
  };
}

module.exports = {
  register,
  login,
};
