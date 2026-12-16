import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { WorkItem } from '../src/models/WorkItem.js';

const TEST_MONGO_URI = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/opsboard_test';

describe('OpsBoard REST API & MongoDB Integration', () => {
  before(async () => {
    await connectDB(TEST_MONGO_URI);
  });

  beforeEach(async () => {
    await WorkItem.deleteMany({});
    await User.deleteMany({});
  });

  after(async () => {
    await WorkItem.deleteMany({});
    await User.deleteMany({});
    await disconnectDB();
  });

  it('GET /api/health returns connected database status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.database, 'connected');
  });

  it('registers users, prevents duplicate email, and enforces auth', async () => {
    const invalidRes = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'bad-email',
      password: '123',
    });
    assert.equal(invalidRes.status, 400);
    assert.equal(invalidRes.body.success, false);

    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Praneeta P K',
      email: 'praneeta@opsboard.dev',
      password: 'Password123!',
      role: 'lead',
    });
    assert.equal(regRes.status, 201);
    assert.ok(regRes.body.data.token);
    assert.equal(regRes.body.data.user.role, 'lead');

    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Duplicate',
      email: 'praneeta@opsboard.dev',
      password: 'Password123!',
    });
    assert.equal(dupRes.status, 409);

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'praneeta@opsboard.dev',
      password: 'WrongPassword',
    });
    assert.equal(badLogin.status, 401);

    const unauthRes = await request(app).get('/api/work-items');
    assert.equal(unauthRes.status, 401);
  });

  it('supports full WorkItem CRUD, filtering, status transitions, notes, and RBAC', async () => {
    const leadReg = await request(app).post('/api/auth/register').send({
      name: 'Team Lead',
      email: 'lead@opsboard.dev',
      password: 'Password123!',
      role: 'lead',
    });
    const leadToken = leadReg.body.data.token;

    const engReg = await request(app).post('/api/auth/register').send({
      name: 'Engineer One',
      email: 'eng@opsboard.dev',
      password: 'Password123!',
      role: 'engineer',
    });
    const engToken = engReg.body.data.token;

    const createRes = await request(app)
      .post('/api/work-items')
      .set('Authorization', `Bearer ${leadToken}`)
      .send({
        title: 'Database connection pool spike',
        description: 'Monitor primary replica connection exhaustion during batch sync.',
        type: 'incident',
        priority: 'critical',
        serviceName: 'Billing DB',
        assigneeName: 'Engineer One',
      });
    assert.equal(createRes.status, 201);
    const itemId = createRes.body.data.item._id;
    assert.equal(createRes.body.data.item.status, 'open');

    const forbiddenEdit = await request(app)
      .put(`/api/work-items/${itemId}`)
      .set('Authorization', `Bearer ${engToken}`)
      .send({ title: 'Unauthorized edit attempt' });
    assert.equal(forbiddenEdit.status, 403);

    const engOwnCreate = await request(app)
      .post('/api/work-items')
      .set('Authorization', `Bearer ${engToken}`)
      .send({
        title: 'Engineer owned task',
        description: 'Verify engineer creator can update and delete their own item.',
        type: 'task',
        priority: 'low',
      });
    assert.equal(engOwnCreate.status, 201);
    const engOwnId = engOwnCreate.body.data.item._id;

    const engOwnEdit = await request(app)
      .put(`/api/work-items/${engOwnId}`)
      .set('Authorization', `Bearer ${engToken}`)
      .send({ title: 'Engineer updated own task' });
    assert.equal(engOwnEdit.status, 200);
    assert.equal(engOwnEdit.body.data.item.title, 'Engineer updated own task');

    const engOwnDelete = await request(app)
      .delete(`/api/work-items/${engOwnId}`)
      .set('Authorization', `Bearer ${engToken}`);
    assert.equal(engOwnDelete.status, 200);

    const resolveRes = await request(app)
      .patch(`/api/work-items/${itemId}/status`)
      .set('Authorization', `Bearer ${engToken}`)
      .send({ status: 'resolved' });
    assert.equal(resolveRes.status, 200);
    assert.equal(resolveRes.body.data.item.status, 'resolved');
    assert.ok(resolveRes.body.data.item.resolvedAt);

    const reopenRes = await request(app)
      .patch(`/api/work-items/${itemId}/status`)
      .set('Authorization', `Bearer ${engToken}`)
      .send({ status: 'in_progress' });
    assert.equal(reopenRes.status, 200);
    assert.equal(reopenRes.body.data.item.resolvedAt, null);

    const noteRes = await request(app)
      .post(`/api/work-items/${itemId}/notes`)
      .set('Authorization', `Bearer ${engToken}`)
      .send({ message: 'Increased pool max size from 20 to 40.' });
    assert.equal(noteRes.status, 201);
    assert.equal(noteRes.body.data.item.notes.length, 4);

    const listRes = await request(app)
      .get('/api/work-items?type=incident&priority=critical&search=Billing')
      .set('Authorization', `Bearer ${leadToken}`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.items.length, 1);
    assert.equal(listRes.body.data.summary.criticalActive, 1);

    const invalidIdRes = await request(app)
      .get('/api/work-items/not-a-valid-id')
      .set('Authorization', `Bearer ${leadToken}`);
    assert.equal(invalidIdRes.status, 400);

    const missingId = new mongoose.Types.ObjectId().toString();
    const notFoundRes = await request(app)
      .get(`/api/work-items/${missingId}`)
      .set('Authorization', `Bearer ${leadToken}`);
    assert.equal(notFoundRes.status, 404);

    const deleteRes = await request(app)
      .delete(`/api/work-items/${itemId}`)
      .set('Authorization', `Bearer ${leadToken}`);
    assert.equal(deleteRes.status, 200);

    const afterDeleteRes = await request(app)
      .get(`/api/work-items/${itemId}`)
      .set('Authorization', `Bearer ${leadToken}`);
    assert.equal(afterDeleteRes.status, 404);
  });
});
