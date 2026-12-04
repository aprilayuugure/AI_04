import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = dirname(fileURLToPath(import.meta.url));
const serverRoot = resolve(currentDir, '..', '..');

function loadEnvTest(): string {
  const envPath = resolve(serverRoot, '.env.test');
  const content = readFileSync(envPath, 'utf8');
  const match = content.match(/^DATABASE_URL=["']?([^"'\r\n]+)["']?/m);
  return match?.[1] ?? 'file:./test.db';
}

export default function globalSetup() {
  const databaseUrl = loadEnvTest();
  process.env.DATABASE_URL = databaseUrl;
  const env = {
    ...process.env,
    DATABASE_URL: databaseUrl,
  };
  execSync('npx prisma migrate reset --force --skip-generate --skip-seed', {
    cwd: serverRoot,
    env,
    stdio: 'inherit',
  });
  execSync('npx prisma db seed', {
    cwd: serverRoot,
    env,
    stdio: 'inherit',
  });
}
