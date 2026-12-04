import { execSync } from 'node:child_process';
import { resolve } from 'node:path';

const rootDir = resolve(__dirname, '..');

export default function globalSetup() {
  const databaseUrl = process.env.DATABASE_URL ?? 'file:./test.db';
  const env = {
    ...process.env,
    DATABASE_URL: databaseUrl,
  };

  execSync('npx prisma migrate deploy --schema server/prisma/schema.prisma', {
    cwd: rootDir,
    env,
    stdio: 'inherit',
  });

  execSync('npm run seed -w server', {
    cwd: rootDir,
    env,
    stdio: 'inherit',
  });
}
