import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    reporters: ['default', ['junit', { suiteName: 'achievement-tracker' }]],
    outputFile: {
      junit: 'test-results/junit.xml',
    },
    coverage: {
      provider: 'v8',
      reporter: ['lcov', 'html', 'text-summary'],
      reportsDirectory: 'coverage',
      include: ['src/**'],
      exclude: ['**/*.spec.ts', '**/*.d.ts', '**/main.ts', '**/environments/**'],
    },
  },
});
