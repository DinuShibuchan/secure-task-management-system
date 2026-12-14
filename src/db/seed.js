const bcrypt = require('bcryptjs');
const config = require('../config/env');
const { getDb, withTransaction, closeDb } = require('./database');
const userRepository = require('../repositories/user.repository');

const DEFAULT_USERS = [
  {
    name: 'System Admin',
    email: 'admin@taskmanager.local',
    passwordEnvKey: 'SEED_ADMIN_PASSWORD',
    defaultPassword: 'Admin@12345',
    role: 'admin',
  },
  {
    name: 'Default Employee',
    email: 'employee@taskmanager.local',
    passwordEnvKey: 'SEED_EMPLOYEE_PASSWORD',
    defaultPassword: 'Employee@12345',
    role: 'user',
  },
  {
    name: 'David',
    email: 'david@taskmanager.local',
    passwordEnvKey: 'SEED_DAVID_PASSWORD',
    defaultPassword: 'David@12345',
    role: 'user',
  },
];

async function seed() {
  const db = getDb();
  const preparedUsers = [];

  for (const entry of DEFAULT_USERS) {
    const existing = userRepository.findAuthRecordByEmail(entry.email, db);
    if (existing) {
      console.log(`User already exists: ${entry.email} (${entry.role})`);
      continue;
    }
    const rawPassword = process.env[entry.passwordEnvKey] || entry.defaultPassword;
    const passwordHash = await bcrypt.hash(rawPassword, config.bcryptRounds);
    preparedUsers.push({
      name: entry.name,
      email: entry.email,
      passwordHash,
      role: entry.role,
    });
  }

  if (preparedUsers.length > 0) {
    withTransaction((txDb) => {
      for (const user of preparedUsers) {
        userRepository.create(user, txDb);
      }
    }, db);
    for (const user of preparedUsers) {
      console.log(`Seeded ${user.role} user: ${user.email}`);
    }
  }

  closeDb();
}

if (require.main === module) {
  seed().catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}

module.exports = { seed };
