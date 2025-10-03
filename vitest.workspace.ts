import { defineWorkspace } from 'vitest/config';

export default defineWorkspace([
  {
    extends: './vite.config.js',
    test: {
      name: 'client',
      root: './client',
      environment: 'happy-dom',
      globals: true,
      setupFiles: ['./client/src/__tests__/setup-file.ts'],
    },
  },
  {
    test: {
      name: 'server',
      root: './server',
      environment: 'node',
      globals: true,
    },
  },
]);
