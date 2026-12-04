import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../app.js';
import { hashPassword } from '../lib/password.js';

const prisma = new PrismaClient();

describe('US-02 Auth API (/api/auth)', () => {
  beforeAll(async () => {
    const seedUsers = [
      {
        email: 'leader@example.com',
        password: 'password123',
        name: 'Alice Leader',
        role: 'leader',
      },
      {
        email: 'member@example.com',
        password: 'password456',
        name: 'Bob Member',
        role: 'member',
      },
    ];

    for (const user of seedUsers) {
      await prisma.user.upsert({
        where: { email: user.email },
        update: {
          passwordHash: hashPassword(user.password),
          name: user.name,
          role: user.role,
        },
        create: {
          email: user.email,
          passwordHash: hashPassword(user.password),
          name: user.name,
          role: user.role,
        },
      });
    }
  });

  beforeEach(async () => {
    await prisma.session.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it.each([
    {
      email: 'leader@example.com',
      password: 'password123',
      name: 'Alice Leader',
      role: 'leader',
    },
    {
      email: 'member@example.com',
      password: 'password456',
      name: 'Bob Member',
      role: 'member',
    },
  ])(
    'AC1: POST /api/auth/login with valid credentials ($role) returns 200, creates a Session in DB, and persists via GET /api/auth/me',
    async ({ email, password, name, role }) => {
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({ email, password, role });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body.token).toBeTypeOf('string');
      expect(loginRes.body.user).toMatchObject({ email, name, role });
      expect(loginRes.body.user.id).toBeTypeOf('number');
      expect('passwordHash' in (loginRes.body.user as Record<string, unknown>)).toBe(
        false
      );

      const token = loginRes.body.token as string;
      const sessions = await prisma.session.findMany({
        where: { token },
      });
      expect(sessions).toHaveLength(1);
      expect(sessions[0].role).toBe(role);
      expect(sessions[0].expiresAt.getTime()).toBeGreaterThan(Date.now());

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(meRes.status).toBe(200);
      expect(meRes.body.user).toMatchObject({ email, name, role });
      expect('passwordHash' in (meRes.body.user as Record<string, unknown>)).toBe(
        false
      );
    }
  );

  it('POST /api/auth/logout invalidates the session in DB', async () => {
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'leader@example.com',
      password: 'password123',
      role: 'leader',
    });

    expect(loginRes.status).toBe(200);
    const token = loginRes.body.token as string;

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${token}`);

    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body).toEqual({ ok: true });
    expect(await prisma.session.count({ where: { token } })).toBe(0);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(meRes.status).toBe(401);
    expect(meRes.body).toEqual({ error: 'Unauthorized' });
  });

  it('AC2: POST /api/auth/login with wrong password returns 401 and does not create a Session', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'leader@example.com',
      password: 'wrong-password',
      role: 'leader',
    });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Invalid email or password' });
    expect(await prisma.session.count()).toBe(0);
  });

  it('AC2: POST /api/auth/login with unknown email returns 401 and does not create a Session', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'nobody@example.com',
      password: 'password123',
      role: 'leader',
    });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Invalid email or password' });
    expect(await prisma.session.count()).toBe(0);
  });

  it('AC2: POST /api/auth/login with empty or invalid fields returns 400 and does not create a Session', async () => {
    const emptyRes = await request(app).post('/api/auth/login').send({
      email: '',
      password: '',
      role: 'member',
    });

    expect(emptyRes.status).toBe(400);
    expect(emptyRes.body.error).toBeTypeOf('string');

    const badEmailRes = await request(app).post('/api/auth/login').send({
      email: 'not-an-email',
      password: 'password123',
      role: 'leader',
    });

    expect(badEmailRes.status).toBe(400);
    expect(badEmailRes.body.error).toBeTypeOf('string');

    const badRoleRes = await request(app).post('/api/auth/login').send({
      email: 'leader@example.com',
      password: 'password123',
      role: 'admin',
    });

    expect(badRoleRes.status).toBe(400);
    expect(badRoleRes.body.error).toBeTypeOf('string');
    expect(await prisma.session.count()).toBe(0);
  });

  it('returns 403 when selected role does not match the user account role', async () => {
    const memberAsLeader = await request(app).post('/api/auth/login').send({
      email: 'member@example.com',
      password: 'password456',
      role: 'leader',
    });

    expect(memberAsLeader.status).toBe(403);
    expect(memberAsLeader.body).toEqual({
      error: 'Selected role is not authorized for this account',
    });

    const leaderAsMember = await request(app).post('/api/auth/login').send({
      email: 'leader@example.com',
      password: 'password123',
      role: 'member',
    });

    expect(leaderAsMember.status).toBe(403);
    expect(leaderAsMember.body).toEqual({
      error: 'Selected role is not authorized for this account',
    });
    expect(await prisma.session.count()).toBe(0);
  });

  it('GET /api/auth/me returns 401 when missing, invalid, or expired token is provided', async () => {
    const noHeaderRes = await request(app).get('/api/auth/me');
    expect(noHeaderRes.status).toBe(401);
    expect(noHeaderRes.body).toEqual({ error: 'Unauthorized' });

    const invalidRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer non-existent-token');
    expect(invalidRes.status).toBe(401);
    expect(invalidRes.body).toEqual({ error: 'Unauthorized' });

    const leader = await prisma.user.findUnique({
      where: { email: 'leader@example.com' },
    });
    expect(leader).not.toBeNull();
    if (!leader) throw new Error('Seeded leader user not found');

    await prisma.session.create({
      data: {
        token: 'expired-session-token',
        userId: leader.id,
        role: 'leader',
        expiresAt: new Date(Date.now() - 60_000),
      },
    });

    const expiredRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer expired-session-token');
    expect(expiredRes.status).toBe(401);
    expect(expiredRes.body).toEqual({ error: 'Unauthorized' });
    expect(
      await prisma.session.count({ where: { token: 'expired-session-token' } })
    ).toBe(0);
  });

  it('GET /api/auth/me supports case-insensitive Bearer scheme and rejects stale role sessions', async () => {
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'leader@example.com',
      password: 'password123',
      role: 'leader',
    });
    expect(loginRes.status).toBe(200);
    const token = loginRes.body.token as string;

    const lowercaseSchemeRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `bearer ${token}`);
    expect(lowercaseSchemeRes.status).toBe(200);
    expect(lowercaseSchemeRes.body.user.email).toBe('leader@example.com');

    const member = await prisma.user.findUnique({
      where: { email: 'member@example.com' },
    });
    expect(member).not.toBeNull();
    if (!member) throw new Error('Seeded member user not found');

    await prisma.session.create({
      data: {
        token: 'stale-role-token',
        userId: member.id,
        role: 'leader',
        expiresAt: new Date(Date.now() + 60_000),
      },
    });

    const staleRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer stale-role-token');
    expect(staleRes.status).toBe(401);
    expect(staleRes.body).toEqual({ error: 'Unauthorized' });
    expect(
      await prisma.session.count({ where: { token: 'stale-role-token' } })
    ).toBe(0);
  });

  it('POST /api/auth/login prunes expired sessions for that user', async () => {
    const leader = await prisma.user.findUnique({
      where: { email: 'leader@example.com' },
    });
    expect(leader).not.toBeNull();
    if (!leader) throw new Error('Seeded leader user not found');

    await prisma.session.create({
      data: {
        token: 'old-expired-token',
        userId: leader.id,
        role: 'leader',
        expiresAt: new Date(Date.now() - 60_000),
      },
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'leader@example.com',
      password: 'password123',
      role: 'leader',
    });
    expect(res.status).toBe(200);
    expect(
      await prisma.session.count({ where: { token: 'old-expired-token' } })
    ).toBe(0);
  });
});
