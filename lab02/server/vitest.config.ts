import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    fileParallelism: false,
    globalSetup: './src/test/globalSetup.ts',
    env: {
      DATABASE_URL: 'file:./test.db',
    },
  },
});
