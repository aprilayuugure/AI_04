import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    fileParallelism: false,
    globalSetup: './src/test/globalSetup.ts',
    env: {
      DATABASE_URL: 'file:./test.db',
    },
  },
});
