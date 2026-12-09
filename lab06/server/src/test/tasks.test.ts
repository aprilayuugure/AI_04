import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../app.js';

const prisma = new PrismaClient();

const VALID_TASK = {
  title: 'Write API tests',
  description: 'Cover /api/tasks CRUD with Supertest',
  status: 'todo',
  assignee: 'Alice',
  priority: 'high',
  dueDate: '2026-12-10',
};

describe('Tasks API', () => {
  beforeEach(async () => {
    await prisma.task.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  it('GET /api/tasks returns empty array initially', async () => {
    const res = await request(app).get('/api/tasks');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('POST /api/tasks creates a task and GET /api/tasks lists it', async () => {
    const createRes = await request(app).post('/api/tasks').send(VALID_TASK);
    expect(createRes.status).toBe(201);
    expect(createRes.body.title).toBe(VALID_TASK.title);
    expect(createRes.body.id).toBeTypeOf('number');

    const listRes = await request(app).get('/api/tasks');
    expect(listRes.status).toBe(200);
    expect(listRes.body).toHaveLength(1);
    expect(listRes.body[0].title).toBe(VALID_TASK.title);
  });

  it('POST /api/tasks returns 400 when title is empty', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({ ...VALID_TASK, title: '' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBeTypeOf('string');
  });

  it('PUT /api/tasks/:id updates an existing task and returns 404 for missing id', async () => {
    const created = await request(app).post('/api/tasks').send(VALID_TASK);
    const id = created.body.id as number;

    const updateRes = await request(app)
      .put(`/api/tasks/${id}`)
      .send({ status: 'done', priority: 'low' });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.status).toBe('done');
    expect(updateRes.body.priority).toBe('low');

    const missingRes = await request(app)
      .put('/api/tasks/999999')
      .send({ status: 'done' });
    expect(missingRes.status).toBe(404);
  });

  it('DELETE /api/tasks/:id deletes a task and returns 404 for missing id', async () => {
    const created = await request(app).post('/api/tasks').send(VALID_TASK);
    const id = created.body.id as number;

    const deleteRes = await request(app).delete(`/api/tasks/${id}`);
    expect(deleteRes.status).toBe(200);
    expect(deleteRes.body).toEqual({ deleted: true, id });

    const getRes = await request(app).get(`/api/tasks/${id}`);
    expect(getRes.status).toBe(404);
  });

  it('returns generic JSON error without stack trace on malformed JSON', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set('Content-Type', 'application/json')
      .send('{bad');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Invalid JSON payload' });
    expect(res.text).not.toContain('SyntaxError');
  });

  it('restricts CORS to configured client origin', async () => {
    const allowedRes = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173');
    expect(allowedRes.headers['access-control-allow-origin']).toBe('http://localhost:5173');

    const blockedRes = await request(app)
      .get('/api/health')
      .set('Origin', 'https://evil.example');
    expect(blockedRes.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('rejects JSON payloads larger than 16kb with 413', async () => {
    const oversized = { ...VALID_TASK, description: 'a'.repeat(20_000) };
    const res = await request(app).post('/api/tasks').send(oversized);

    expect(res.status).toBe(413);
    expect(res.body).toEqual({ error: 'Payload too large' });
  });

  it('rejects oversized title, unknown fields, and empty PUT body', async () => {
    const longTitleRes = await request(app)
      .post('/api/tasks')
      .send({ ...VALID_TASK, title: 'x'.repeat(121) });
    expect(longTitleRes.status).toBe(400);

    const extraFieldRes = await request(app)
      .post('/api/tasks')
      .send({ ...VALID_TASK, ownerId: 99 });
    expect(extraFieldRes.status).toBe(400);

    const created = await request(app).post('/api/tasks').send(VALID_TASK);
    const emptyPutRes = await request(app)
      .put(`/api/tasks/${created.body.id as number}`)
      .send({});
    expect(emptyPutRes.status).toBe(400);
  });
});
