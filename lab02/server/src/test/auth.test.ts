import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../app.js';

const prisma = new PrismaClient();

describe('US-02 Auth API (/api/auth)', () => {
  beforeEach(async () => {
    await prisma.session.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it.each([
    { email: 'leader@example.com', password: 'password123', role: 'leader' },
    { email: 'member@example.com', password: 'password456', role: 'member' },
  ])(
    'AC1: POST /api/auth/login with valid credentials ($role) returns 200, creates a Session in DB, and persists via GET /api/auth/me',
    async ({ email, password, role }) => {
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({ email, password, role });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body.token).toBeTypeOf('string');
      expect(loginRes.body.user).toMatchObject({ email, role });

      const sessions = await prisma.session.findMany({
        where: { token: loginRes.body.token as string },
      });
      expect(sessions).toHaveLength(1);
      expect(sessions[0].role).toBe(role);

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${loginRes.body.token}`);

      expect(meRes.status).toBe(200);
      expect(meRes.body.user).toMatchObject({ email, role });
    }
  );

  it('AC2: POST /api/auth/login with wrong password returns 401 and does not create a Session in DB', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'leader@example.com',
      password: 'wrong-password',
      role: 'leader',
    });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Invalid email or password' });
    expect(await prisma.session.count()).toBe(0);
  });

  it('AC2: POST /api/auth/login with empty email or password returns 400 and does not create a Session in DB', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: '',
      password: '',
      role: 'member',
    });

    expect(res.status).toBe(400);
    expect(res.body.error).toBeTypeOf('string');
    expect(await prisma.session.count()).toBe(0);
  });
});
