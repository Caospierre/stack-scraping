import { test, expect, vi } from 'vitest'
import { NewsService } from '../../src/services/NewsService.ts'

function setup(response: Pick<Response, 'ok' | 'status' | 'json'> & { headers?: Headers }) {
  const entry: Partial<import('../../src/models/contracts.ts').Entry> = {}
  response.headers = new Headers({ 'X-Request-Timestamp': '2026-12-13T17:22:43.000Z' })
  const trace = { begin: vi.fn().mockReturnValue(entry) }
  const request = vi.fn().mockResolvedValue(response)
  return { service: new NewsService(trace, request), entry, trace, request }
}

test('sends one bodyless GET and keeps a pretty JSON response', async () => {
  const rows = [{ rank: 1 }]
  const body = { timestamp: '2026-12-13T17:22:43.321Z', filter: 'long', stories: rows }
  const { service, entry, trace, request } = setup({
    status: 200,
    ok: true,
    json: async () => body,
  })
  expect(await service.list('long')).toBe(rows)
  expect(request).toHaveBeenCalledWith('/api/news?filter=long', { method: 'GET' })
  expect(trace.begin).toHaveBeenCalledWith('/api/news?filter=long')
  expect(entry).toEqual({
    timestamp: body.timestamp,
    filter: 'long',
    status: 200,
    response: JSON.stringify(body, null, 2),
  })
})

test('records only the known error code without internal details', async () => {
  const { service, entry } = setup({
    status: 502,
    ok: false,
    json: async () => ({ error: 'news_unavailable', detail: 'https://private.example' }),
  })
  await expect(service.list('all')).rejects.toThrow()
  expect(entry).toEqual({
    timestamp: '2026-12-13T17:22:43.000Z',
    status: 502,
    state: 'requestFailed',
    response: JSON.stringify({ error: 'news_unavailable' }, null, 2),
  })
})

test('unknown errors and network failures never record addresses', async () => {
  const { service, entry, request } = setup({
    status: 500,
    ok: false,
    json: async () => ({ error: 'http://localhost:8080' }),
  })
  await expect(service.list('all')).rejects.toThrow()
  expect(entry.response).toBeUndefined()
  request.mockRejectedValue(new Error('http://localhost:8080'))
  await expect(service.list('short')).rejects.toThrow()
  expect(JSON.stringify(entry)).not.toContain('localhost')
})

test('an error without a code keeps the localized failure state', async () => {
  const { service, entry } = setup({ status: 503, ok: false, json: async () => ({}) })
  await expect(service.list('all')).rejects.toThrow('news_unavailable')
  expect(entry.state).toBe('requestFailed')
  expect(entry.response).toBeUndefined()
})
