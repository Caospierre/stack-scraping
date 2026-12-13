import { expect, test, vi, afterEach } from 'vitest'
import { Pool } from 'pg'
import { database } from '../../src/config/database.js'
vi.mock('pg', () => ({ Pool: vi.fn(class {}) }))
afterEach(() => vi.unstubAllEnvs())

test('requires a server connection and reuses a bounded pool', () => {
  vi.stubEnv('DATABASE_URL', undefined)
  expect(database).toThrow('DATABASE_URL')
  vi.stubEnv('DATABASE_URL', 'fixture')
  expect(database()).toBe(database())
  expect(Pool).toHaveBeenCalledOnce()
  expect(Pool).toHaveBeenCalledWith(
    expect.objectContaining({ connectionString: 'fixture', max: 3 }),
  )
})
