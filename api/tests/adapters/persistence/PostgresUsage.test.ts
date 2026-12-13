import { test, expect, vi } from 'vitest'
import { Mock } from 'ts-mockery'
import type { Pool } from 'pg'
import { PostgresUsage } from '../../../src/adapters/persistence/PostgresUsage.js'

test('binds timestamp and filter without interpolation and propagates failure', async () => {
  const query = vi.fn()
  const usage = { timestamp: '2026-12-13T17:22:43.321Z', filter: 'all' } as const
  const store = new PostgresUsage(Mock.of<Pool>({ query }))
  await store.record(usage)
  expect(query).toHaveBeenCalledWith(
    'INSERT INTO news_usage (requested_at, filter) VALUES ($1, $2)',
    [usage.timestamp, usage.filter],
  )
  query.mockRejectedValue(new Error('offline'))
  await expect(store.record(usage)).rejects.toThrow('offline')
})
