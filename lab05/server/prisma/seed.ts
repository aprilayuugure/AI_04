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

  for (const user of users) {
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
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
