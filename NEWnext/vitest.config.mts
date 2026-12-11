import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    globalSetup: ['test/global-setup.ts'],
    // Database tests share one schema, so files run one at a time.
    fileParallelism: false,
    env: {
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? 'postgresql://pos:pos@localhost:5432/pos_next_test',
      SESSION_SECRET: 'test-secret-that-is-at-least-32-characters-long',
      APP_TIMEZONE: 'UTC',
      CURRENCY: 'Rs.',
    },
  },
});
