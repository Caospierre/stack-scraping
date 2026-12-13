import type { IncomingMessage, ServerResponse } from 'node:http'
import news from './news.js'

export function localNews(req: IncomingMessage, res: ServerResponse, next: () => void) {
  if (req.url?.split('?')[0] === '/api/news') return news(req, res)
  next()
}
