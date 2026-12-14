const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const config = require('../src/config/env');
const { getDb, setDb, closeDb } = require('../src/db/database');
const app = require('../src/app');

describe('Week 7 Assessment - Secure Task Management API', () => {
  let db;
  let userAToken;
  let userBToken;
  let adminToken;
  let userAId;
  let userBId;
  let userATaskId;
  let userBTaskId;

  before(async () => {
    db = getDb(':memory:');
    setDb(db);

    // Seed an admin user for RBAC tests
    const adminHash = await bcrypt.hash('Admin@12345', 10);
    db.prepare(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
    ).run('System Admin', 'admin@example.com', adminHash, 'admin');
  });

  after(() => {
    closeDb();
  });

  it('1. Register a new user successfully', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Alice User',
        email: 'alice@example.com',
        password: 'Password123!',
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.user.name, 'Alice User');
    assert.equal(res.body.user.email, 'alice@example.com');
    assert.equal(res.body.user.role, 'user');
    assert.equal(res.body.user.password_hash, undefined);
    assert.equal(res.body.user.password, undefined);
    userAId = res.body.user.id;

    // Register User B as well for ownership isolation tests
    const resB = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Bob User',
        email: 'bob@example.com',
        password: 'Password123!',
      });
    assert.equal(resB.status, 201);
    userBId = resB.body.user.id;
  });

  it('2. Attempt to register using an already registered email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Alice Duplicate',
        email: 'alice@example.com',
        password: 'Password123!',
      });

    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'BAD_REQUEST');
    assert.match(res.body.error.message, /already registered/i);
  });

  it('3. Log in with valid credentials', async () => {
    const resA = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'alice@example.com',
        password: 'Password123!',
      });

    assert.equal(resA.status, 200);
    assert.ok(resA.body.token);
    assert.equal(resA.body.user.email, 'alice@example.com');
    assert.equal(resA.body.user.password_hash, undefined);
    userAToken = resA.body.token;

    const resB = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'bob@example.com',
        password: 'Password123!',
      });
    assert.equal(resB.status, 200);
    userBToken = resB.body.token;

    const resAdmin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'admin@example.com',
        password: 'Admin@12345',
      });
    assert.equal(resAdmin.status, 200);
    assert.equal(resAdmin.body.user.role, 'admin');
    adminToken = resAdmin.body.token;
  });

  it('4. Attempt to log in with an incorrect password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'alice@example.com',
        password: 'WrongPassword!',
      });

    assert.equal(res.status, 401);
    assert.equal(res.body.error.code, 'UNAUTHORIZED');
    assert.equal(res.body.token, undefined);
  });

  it('5. Access a protected endpoint without a token', async () => {
    const res = await request(app).get('/api/tasks');

    assert.equal(res.status, 401);
    assert.equal(res.body.error.code, 'UNAUTHORIZED');
  });

  it('6. Access a protected endpoint using an invalid or expired token', async () => {
    const invalidRes = await request(app)
      .get('/api/tasks')
      .set('Authorization', 'Bearer invalid.jwt.token');

    assert.equal(invalidRes.status, 401);
    assert.equal(invalidRes.body.error.code, 'UNAUTHORIZED');

    const expiredToken = jwt.sign(
      { sub: userAId, email: 'alice@example.com', role: 'user' },
      config.jwtSecret,
      { expiresIn: -10 }
    );

    const expiredRes = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${expiredToken}`);

    assert.equal(expiredRes.status, 401);
    assert.equal(expiredRes.body.error.code, 'UNAUTHORIZED');
    assert.match(expiredRes.body.error.message, /expired/i);
  });

  it('7. Create a task as a normal user', async () => {
    const resA = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        title: 'Alice Task 1',
        description: 'Complete Week 7 assessment',
        status: 'In Progress',
      });

    assert.equal(resA.status, 201);
    assert.equal(resA.body.task.title, 'Alice Task 1');
    assert.equal(resA.body.task.status, 'In Progress');
    assert.equal(resA.body.task.createdBy, userAId);
    assert.ok(resA.body.task.createdAt);
    userATaskId = resA.body.task.id;

    // Create a task for User B as well
    const resB = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${userBToken}`)
      .send({
        title: 'Bob Task 1',
        description: 'Bob private task',
        status: 'Pending',
      });

    assert.equal(resB.status, 201);
    assert.equal(resB.body.task.createdBy, userBId);
    userBTaskId = resB.body.task.id;
  });

  it('8. Retrieve tasks belonging to the logged-in user', async () => {
    const res = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${userAToken}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.tasks.length, 1);
    assert.equal(res.body.tasks[0].id, userATaskId);
    assert.equal(res.body.tasks[0].createdBy, userAId);
  });

  it('9. Attempt to update or delete another user\'s task', async () => {
    const getRes = await request(app)
      .get(`/api/tasks/${userBTaskId}`)
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(getRes.status, 403);

    const putRes = await request(app)
      .put(`/api/tasks/${userBTaskId}`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ status: 'Completed' });
    assert.equal(putRes.status, 403);

    const deleteRes = await request(app)
      .delete(`/api/tasks/${userBTaskId}`)
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(deleteRes.status, 403);
  });

  it('10. Attempt to perform an admin-only operation as a normal user', async () => {
    const usersRes = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(usersRes.status, 403);

    const statsRes = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(statsRes.status, 403);

    const roleRes = await request(app)
      .patch(`/api/admin/users/${userBId}/role`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ role: 'admin' });
    assert.equal(roleRes.status, 403);
  });

  it('11. Successfully manage another user\'s task as an admin', async () => {
    // Admin can view all tasks
    const listRes = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.tasks.length, 2);

    // Admin can view User B's task
    const getRes = await request(app)
      .get(`/api/tasks/${userBTaskId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(getRes.status, 200);
    assert.equal(getRes.body.task.id, userBTaskId);

    // Admin can update User B's task
    const putRes = await request(app)
      .put(`/api/tasks/${userBTaskId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Completed', title: 'Bob Task 1 (Reviewed by Admin)' });
    assert.equal(putRes.status, 200);
    assert.equal(putRes.body.task.status, 'Completed');

    // Admin can delete User B's task
    const deleteRes = await request(app)
      .delete(`/api/tasks/${userBTaskId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(deleteRes.status, 200);
    assert.equal(deleteRes.body.taskId, userBTaskId);

    // Verify deleted task returns 404
    const notFoundRes = await request(app)
      .get(`/api/tasks/${userBTaskId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(notFoundRes.status, 404);
  });
});
