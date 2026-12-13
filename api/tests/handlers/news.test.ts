import { test, expect, vi } from 'vitest'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Mock } from 'ts-mockery'
import news from '../../src/handlers/news.js'
import { container, queryId } from '../../src/config/container.js'
import type { NewsQuery } from '../../src/interfaces/NewsQuery.js'

vi.mock('../../src/config/container.js', () => ({ container: { get: vi.fn() }, queryId: Symbol() }))

async function request(filter: string, method = 'GET') {
  const req = Mock.of<IncomingMessage>({ method, url: '/api/news?filter=' + filter })
  const res = Mock.of<ServerResponse>({ setHeader: vi.fn(), end: vi.fn(), statusCode: 200 })
  await news(req, res)
  return res
}

test.each(['all', 'short', 'long'])('passes timestamp and %s to the query', async (filter) => {
  const execute = vi.fn().mockResolvedValue([])
  vi.mocked(container.get).mockReturnValue(Mock.of<NewsQuery>({ execute }))
  const res = await request(filter)
  expect(container.get).toHaveBeenCalledWith(queryId)
  expect(res.setHeader).toHaveBeenCalledWith(
    'X-Request-Timestamp',
    execute.mock.calls[0][0].timestamp,
  )
  expect(execute).toHaveBeenCalledWith({ filter, timestamp: expect.stringMatching(/Z$/) })
  expect(res.end).toHaveBeenCalledWith(JSON.stringify({ ...execute.mock.calls[0][0], stories: [] }))
})

test('rejects bad inputs and reports failures without exposing internals', async () => {
  expect((await request('all', 'POST')).statusCode).toBe(405)
  expect((await request('unknown')).statusCode).toBe(400)
  vi.mocked(container.get).mockReturnValue({
    execute: vi.fn().mockRejectedValue(new Error('private')),
  })
  const res = await request('long')
  expect(res.statusCode).toBe(502)
  expect(res.end).toHaveBeenCalledWith('{"error":"news_unavailable"}')
})
