import { test, vi, expect } from 'vitest'
import { Mock } from 'ts-mockery'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { localNews } from '../../src/handlers/local.js'
import news from '../../src/handlers/news.js'

vi.mock('../../src/handlers/news.js', () => ({ default: vi.fn() }))

test('routes only the public news endpoint and passes assets through', () => {
  const next = vi.fn()
  const req = Mock.of<IncomingMessage>({ url: '/api/news?filter=all' })
  const res = Mock.of<ServerResponse>({})
  localNews(req, res, next)
  expect(news).toHaveBeenCalledWith(req, res)
  localNews(Mock.of<IncomingMessage>({ url: '/api/news-extra' }), res, next)
  expect(next).toHaveBeenCalledOnce()
})
