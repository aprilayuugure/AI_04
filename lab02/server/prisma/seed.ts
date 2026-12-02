import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/lib/password.js';

const prisma = new PrismaClient();

async function main() {
  const users = [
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

  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {
        passwordHash: hashPassword(u.password),
        name: u.name,
        role: u.role,
      },
      create: {
        email: u.email,
        passwordHash: hashPassword(u.password),
        name: u.name,
        role: u.role,
      },
    });
  }
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
