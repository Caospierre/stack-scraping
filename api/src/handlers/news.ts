import type { NewsResponse } from '../../models/NewsResponse.js'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { container, queryId } from '../config/container.js'
import type { NewsQuery } from '../interfaces/NewsQuery.js'

export default async function news(req: IncomingMessage, res: ServerResponse) {
  const timestamp = new Date().toISOString()
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    res.statusCode = 405
    res.end(JSON.stringify({ error: 'method_not_allowed' }))
    return
  }
  const filter = new URL(req.url!, 'http://localhost').searchParams.get('filter')
  if (filter !== 'all' && filter !== 'long' && filter !== 'short') {
    res.statusCode = 400
    res.end(JSON.stringify({ error: 'invalid_filter' }))
    return
  }
  res.setHeader('X-Request-Timestamp', timestamp)
  try {
    const service = container.get<NewsQuery>(queryId)
    const usage = { timestamp, filter } as const
    const stories = await service.execute(usage)
    const body: NewsResponse = { ...usage, stories }
    res.end(JSON.stringify(body))
  } catch {
    res.statusCode = 502
    res.end(JSON.stringify({ error: 'news_unavailable' }))
  }
}
