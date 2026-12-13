import { test, expect, vi } from 'vitest'
const pool = vi.hoisted(() => ({ query: vi.fn(), end: vi.fn() }))
vi.mock('../../src/config/database.js', () => ({ database: () => pool }))
vi.mock('node:fs/promises', () => ({ readFile: async () => 'schema' }))

test('applies migration and closes the connection', async () => {
  await import('../../src/scripts/migrate.js')
  expect(pool.query).toHaveBeenCalledWith('schema')
  expect(pool.end).toHaveBeenCalledOnce()
})
