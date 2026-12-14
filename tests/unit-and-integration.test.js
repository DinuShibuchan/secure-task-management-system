const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const { getDb, withTransaction, setDb, closeDb } = require('../src/db/database');
const userRepository = require('../src/repositories/user.repository');
const { AppError } = require('../src/utils/errors');
const logger = require('../src/utils/logger');
const {
  parsePositiveIntId,
  validateNonEmptyString,
  validateEmail,
  validateTaskStatus,
  validateRole,
} = require('../src/utils/validation');
const app = require('../src/app');

describe('Unit Tests - Validation & Logger', () => {
  it('parsePositiveIntId accepts positive integers and rejects invalid values', () => {
    assert.equal(parsePositiveIntId('42', 'task'), 42);
    assert.equal(parsePositiveIntId(7, 'user'), 7);
    assert.throws(() => parsePositiveIntId('0', 'task'), AppError);
    assert.throws(() => parsePositiveIntId('-5', 'task'), AppError);
    assert.throws(() => parsePositiveIntId('abc', 'task'), AppError);
    assert.throws(() => parsePositiveIntId('1.5', 'task'), AppError);
  });

  it('validateNonEmptyString trims valid strings and rejects empty/short values', () => {
    assert.equal(validateNonEmptyString('  Alice  ', 'Name', 2), 'Alice');
    assert.throws(() => validateNonEmptyString('A', 'Name', 2), AppError);
    assert.throws(() => validateNonEmptyString('   ', 'Title'), AppError);
    assert.throws(() => validateNonEmptyString(null, 'Title'), AppError);
  });

  it('validateEmail normalizes email and rejects malformed addresses', () => {
    assert.equal(validateEmail('  Alice@Example.COM '), 'alice@example.com');
    assert.throws(() => validateEmail('not-an-email'), AppError);
    assert.throws(() => validateEmail(123), AppError);
  });

  it('validateTaskStatus and validateRole enforce allowed enums', () => {
    assert.equal(validateTaskStatus('Pending'), 'Pending');
    assert.equal(validateTaskStatus('In Progress'), 'In Progress');
    assert.equal(validateTaskStatus('Completed'), 'Completed');
    assert.throws(() => validateTaskStatus('Archived'), AppError);

    assert.equal(validateRole('admin'), 'admin');
    assert.equal(validateRole('user'), 'user');
    assert.throws(() => validateRole('superadmin'), AppError);
  });

  it('logger.redact masks sensitive fields recursively', () => {
    const redacted = logger.redact({
      email: 'user@example.com',
      password: 'secret',
      nested: {
        token: 'jwt-value',
        password_hash: 'hash-value',
      },
    });
    assert.equal(redacted.email, 'user@example.com');
    assert.equal(redacted.password, '[REDACTED]');
    assert.equal(redacted.nested.token, '[REDACTED]');
    assert.equal(redacted.nested.password_hash, '[REDACTED]');
  });
});

describe('Integration Tests - Database Transactions & API Edge Cases', () => {
  let db;
  let userToken;

  before(async () => {
    db = getDb(':memory:');
    setDb(db);

    await request(app).post('/api/auth/register').send({
      name: 'Tx Tester',
      email: 'tx@example.com',
      password: 'Password123!',
    });
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'tx@example.com',
      password: 'Password123!',
    });
    userToken = loginRes.body.token;
  });

  after(() => {
    closeDb();
  });

  it('withTransaction commits changes when all operations succeed', () => {
    const beforeCount = userRepository.countAll(db);
    withTransaction((txDb) => {
      userRepository.create(
        {
          name: 'Committed User',
          email: 'committed@example.com',
          passwordHash: 'hash1',
          role: 'user',
        },
        txDb
      );
    }, db);
    assert.equal(userRepository.countAll(db), beforeCount + 1);
  });

  it('withTransaction rolls back all changes if an error occurs mid-transaction', () => {
    const beforeCount = userRepository.countAll(db);
    assert.throws(() => {
      withTransaction((txDb) => {
        userRepository.create(
          {
            name: 'Rolled Back User',
            email: 'rollback@example.com',
            passwordHash: 'hash2',
            role: 'user',
          },
          txDb
        );
        throw new Error('Simulated failure mid-transaction');
      }, db);
    }, /Simulated failure/);

    assert.equal(userRepository.countAll(db), beforeCount);
    assert.equal(userRepository.findAuthRecordByEmail('rollback@example.com', db), undefined);
  });

  it('returns 200 on health check and 404 on unknown routes', async () => {
    const health = await request(app).get('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.body.status, 'ok');

    const unknown = await request(app).get('/api/nonexistent');
    assert.equal(unknown.status, 404);
    assert.equal(unknown.body.error.code, 'NOT_FOUND');
  });

  it('returns 400 for malformed JSON, invalid status filter, and empty task update', async () => {
    const badJson = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":');
    assert.equal(badJson.status, 400);

    const badFilter = await request(app)
      .get('/api/tasks?status=UnknownStatus')
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(badFilter.status, 400);

    const created = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ title: 'Edge Case Task' });
    assert.equal(created.status, 201);

    const emptyUpdate = await request(app)
      .put(`/api/tasks/${created.body.task.id}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({});
    assert.equal(emptyUpdate.status, 400);

    const invalidId = await request(app)
      .get('/api/tasks/not-a-number')
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(invalidId.status, 400);
  });
});
