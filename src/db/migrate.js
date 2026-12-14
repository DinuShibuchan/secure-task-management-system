const fs = require('fs');
const path = require('path');
const { getDb, closeDb } = require('./database');

function migrate() {
  const db = getDb();
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schemaSql);
  console.log('Database migration completed successfully.');
  closeDb();
}

if (require.main === module) {
  migrate();
}

module.exports = { migrate };
