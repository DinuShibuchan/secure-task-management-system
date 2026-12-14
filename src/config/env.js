require('dotenv').config();

const path = require('path');

const nodeEnv = process.env.NODE_ENV || 'development';
const parsedPort = Number.parseInt(process.env.PORT || '3000', 10);
const port = Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort <= 65535 ? parsedPort : 3000;

const parsedRounds = Number.parseInt(process.env.BCRYPT_ROUNDS || '10', 10);
const bcryptRounds = Number.isInteger(parsedRounds) && parsedRounds >= 4 && parsedRounds <= 15 ? parsedRounds : 10;

const jwtSecret = process.env.JWT_SECRET;
if (nodeEnv === 'production' && (!jwtSecret || jwtSecret.length < 32)) {
  throw new Error('FATAL: JWT_SECRET must be set and at least 32 characters in production.');
}

module.exports = {
  port,
  jwtSecret: jwtSecret || 'dev-insecure-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h',
  bcryptRounds,
  dbPath: process.env.DB_PATH || path.join(__dirname, '..', '..', 'data', 'task_management.db'),
  nodeEnv,
};
