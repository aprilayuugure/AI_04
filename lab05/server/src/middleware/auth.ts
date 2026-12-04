import { NextFunction, Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { UserRole } from '../schemas/auth.schema.js';

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: UserRole;
}

export interface AuthenticatedRequest extends Request {
  auth?: {
    token: string;
    user: AuthUser;
  };
}

function isUserRole(value: string): value is UserRole {
  return value === 'leader' || value === 'member';
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header) return null;
  const match = header.match(/^Bearer\s+(\S+)$/i);
  return match?.[1] ?? null;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  try {
    const session = await prisma.session.findUnique({
      where: { token },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
          },
        },
      },
    });

    if (!session) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    if (session.expiresAt <= new Date()) {
      await prisma.session.deleteMany({ where: { id: session.id } });
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    if (!isUserRole(session.role) || session.role !== session.user.role) {
      await prisma.session.deleteMany({ where: { id: session.id } });
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    req.auth = {
      token,
      user: {
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
        role: session.role,
      },
    };
    next();
  } catch (err) {
    console.error('Auth middleware error:', err);
    res.status(500).json({ error: 'Failed to verify session' });
  }
}
