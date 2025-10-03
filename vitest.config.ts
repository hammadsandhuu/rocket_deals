import tsconfigPaths from 'vite-tsconfig-paths';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    include: ['**/*.{test}.?(c|m)[jt]s?(x)'],
    coverage: {
      provider: 'istanbul',
      enabled: true,
      reporter: ['text', 'json', 'html'],
      exclude: [
        'drizzle.config.ts',
        'postcss.config.js',
        'tailwind.config.ts',
        'eslint.config.js',
        'vite.config.ts',
        'vitest.config.ts',
        'vitest.workspace.ts',
        './client/src/components/ui/**',
        './db/**',
        './dist/**',
      ],
    },
  },
});
