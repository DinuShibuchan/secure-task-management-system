const { getDb } = require('../db/database');

const TASK_SELECT_SQL = `
  SELECT
    t.id,
    t.title,
    t.description,
    t.status,
    t.created_by,
    t.created_at,
    t.updated_at,
    u.name AS creator_name,
    u.email AS creator_email
  FROM tasks t
  JOIN users u ON u.id = t.created_by
`;

function formatTask(row) {
  if (!row) {
    return null;
  }
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    createdBy: row.created_by,
    creatorName: row.creator_name,
    creatorEmail: row.creator_email,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function findAll({ createdBy, status } = {}, db = getDb()) {
  const conditions = [];
  const params = [];

  if (createdBy !== undefined) {
    conditions.push('t.created_by = ?');
    params.push(createdBy);
  }
  if (status) {
    conditions.push('t.status = ?');
    params.push(status);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(`${TASK_SELECT_SQL} ${whereClause} ORDER BY t.id DESC`)
    .all(...params);
  return rows.map(formatTask);
}

function findById(id, db = getDb()) {
  const row = db.prepare(`${TASK_SELECT_SQL} WHERE t.id = ?`).get(id);
  return formatTask(row);
}

function create({ title, description, status, createdBy }, db = getDb()) {
  const result = db
    .prepare('INSERT INTO tasks (title, description, status, created_by) VALUES (?, ?, ?, ?)')
    .run(title, description, status, createdBy);
  return findById(result.lastInsertRowid, db);
}

function updateById(id, { title, description, status }, db = getDb()) {
  db.prepare(
    `UPDATE tasks
     SET title = ?, description = ?, status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     WHERE id = ?`
  ).run(title, description, status, id);
  return findById(id, db);
}

function deleteById(id, db = getDb()) {
  const result = db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
  return result.changes > 0;
}

function countByStatus(db = getDb()) {
  return db.prepare('SELECT status, COUNT(*) AS count FROM tasks GROUP BY status').all();
}

module.exports = {
  formatTask,
  findAll,
  findById,
  create,
  updateById,
  deleteById,
  countByStatus,
};
