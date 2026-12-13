import { test, expect, vi } from 'vitest'
import { Mock } from 'ts-mockery'
import { NewsService } from '../../src/services/NewsService.js'
import type { NewsSource } from '../../src/interfaces/NewsSource.js'
import type { UsageStore } from '../../src/interfaces/UsageStore.js'
import { select } from '../../src/domain/stories.js'

vi.mock('../../src/domain/stories.js', () => ({ select: vi.fn() }))

test('records, reads and delegates ordering', async () => {
  const record = vi.fn().mockResolvedValue(undefined)
  const read = vi.fn().mockResolvedValue(['raw'])
  const service = new NewsService(Mock.of<NewsSource>({ read }), Mock.of<UsageStore>({ record }))
  const usage = { timestamp: '2026-12-01T00:00:00Z', filter: 'long' } as const
  vi.mocked(select).mockReturnValue([])
  expect(await service.execute(usage)).toEqual([])
  expect(record).toHaveBeenCalledWith(usage)
  expect(record).toHaveBeenCalledBefore(read)
  expect(select).toHaveBeenCalledWith(['raw'], 'long')
  record.mockRejectedValue(new Error('write failed'))
  await expect(service.execute(usage)).rejects.toThrow('write failed')
  expect(read).toHaveBeenCalledOnce()
})
