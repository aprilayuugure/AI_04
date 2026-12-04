import { randomBytes } from 'node:crypto';
import { Request, Response, Router } from 'express';
import { hashPassword, verifyPassword } from '../lib/password.js';
import { prisma } from '../lib/prisma.js';
import {
  AuthenticatedRequest,
  extractBearerToken,
  requireAuth,
} from '../middleware/auth.js';
import { loginSchema } from '../schemas/auth.schema.js';

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const DUMMY_PASSWORD_HASH = hashPassword('timing-guard-placeholder');
const router = Router();

router.post('/login', async (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? 'Validation failed';
    res.status(400).json({ error: message });
    return;
  }

  const { email, password, role } = parsed.data;

  try {
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    const passwordValid = verifyPassword(
      password,
      user ? user.passwordHash : DUMMY_PASSWORD_HASH
    );

    if (!user || !passwordValid) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    if (user.role !== role) {
      res
        .status(403)
        .json({ error: 'Selected role is not authorized for this account' });
      return;
    }

    const now = new Date();
    await prisma.session.deleteMany({
      where: {
        userId: user.id,
        expiresAt: { lte: now },
      },
    });

    const token = randomBytes(32).toString('hex');
    const session = await prisma.session.create({
      data: {
        token,
        userId: user.id,
        role,
        expiresAt: new Date(now.getTime() + SESSION_TTL_MS),
      },
    });

    res.json({
      token: session.token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role,
      },
    });
  } catch (err) {
    console.error('POST /api/auth/login error:', err);
    res.status(500).json({ error: 'Failed to log in' });
  }
});

router.get('/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  if (!req.auth) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  res.json({ user: req.auth.user });
});

router.post('/logout', async (req: Request, res: Response) => {
  const token = extractBearerToken(req);
  if (token) {
    try {
      await prisma.session.deleteMany({ where: { token } });
    } catch (err) {
      console.error('POST /api/auth/logout error:', err);
      res.status(500).json({ error: 'Failed to log out' });
      return;
    }
  }
  res.json({ ok: true });
});

export default router;
