import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    exclude: ['**/*.d.ts'],
    coverage: {
      provider: 'v8',
      reporter: [['text', { skipFull: false }]],
      include: ['src/**/*.ts', 'models/**/*.ts'],
      exclude: ['**/*.d.ts'],
      thresholds: { perFile: true, lines: 100, statements: 100, functions: 100, branches: 100 },
    },
  },
})
