import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: [['text', { skipFull: false }]],
      include: ['src/**/*.ts'],
      exclude: ['**/*.d.ts'],
      thresholds: { perFile: true, lines: 100, branches: 100, statements: 100, functions: 100 },
    },
  },
})
