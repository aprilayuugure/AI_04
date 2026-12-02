import { randomBytes } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { Request, Response, Router } from 'express';
import { verifyPassword } from '../lib/password.js';
import { loginSchema } from '../schemas/auth.schema.js';

const prisma = new PrismaClient();
const router = Router();

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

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

    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const token = randomBytes(32).toString('hex');
    const session = await prisma.session.create({
      data: {
        token,
        userId: user.id,
        role,
      },
    });

    res.json({
      token: session.token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: session.role,
      },
    });
  } catch (err) {
    console.error('POST /api/auth/login error:', err);
    res.status(500).json({ error: 'Failed to log in' });
  }
});

router.get('/me', async (req: Request, res: Response) => {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  try {
    const session = await prisma.session.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!session) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    res.json({
      user: {
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
        role: session.role,
      },
    });
  } catch (err) {
    console.error('GET /api/auth/me error:', err);
    res.status(500).json({ error: 'Failed to fetch session' });
  }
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
