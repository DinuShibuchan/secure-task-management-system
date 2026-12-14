const { getDb } = require('../db/database');

function sanitizeUser(row) {
  if (!row) {
    return null;
  }
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
  };
}

function findById(id, db = getDb()) {
  const row = db
    .prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?')
    .get(id);
  return sanitizeUser(row);
}

function findAuthRecordByEmail(email, db = getDb()) {
  return db
    .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ?')
    .get(email);
}

function findAll(db = getDb()) {
  const rows = db
    .prepare('SELECT id, name, email, role, created_at FROM users ORDER BY id ASC')
    .all();
  return rows.map(sanitizeUser);
}

function create({ name, email, passwordHash, role = 'user' }, db = getDb()) {
  const result = db
    .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(name, email, passwordHash, role);
  return findById(result.lastInsertRowid, db);
}

function updateRole(id, role, db = getDb()) {
  db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id);
  return findById(id, db);
}

function countAll(db = getDb()) {
  return db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
}

module.exports = {
  sanitizeUser,
  findById,
  findAuthRecordByEmail,
  findAll,
  create,
  updateRole,
  countAll,
};
