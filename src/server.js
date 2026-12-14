const app = require('./app');
const config = require('./config/env');
const { getDb, closeDb } = require('./db/database');

// Initialize database on startup
getDb();

const server = app.listen(config.port, () => {
  console.log(`Secure Task Management API listening on http://localhost:${config.port}`);
});

function shutdown() {
  server.close(() => {
    closeDb();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
