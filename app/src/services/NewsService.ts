import type { Filter, Story, NewsResponse } from '../models/contracts.ts'
import type { RequestTrace } from '../models/RequestTrace.ts'
export class NewsService {
  source = 'live'

  constructor(
    private readonly trace: Pick<RequestTrace, 'begin'>,
    private readonly request: typeof fetch,
  ) {}

  async list(mode: Filter): Promise<Story[]> {
    const url = '/api/news?filter=' + encodeURIComponent(mode)
    const entry = this.trace.begin(url)
    try {
      const response = await this.request(url, { method: 'GET' })
      entry.status = response.status
      entry.timestamp = response.headers.get('X-Request-Timestamp')
      const body: NewsResponse & { error?: string } = await response.json()
      if (!response.ok) {
        if (
          ['method_not_allowed', 'invalid_filter', 'news_unavailable'].includes(body.error ?? '')
        ) {
          entry.response = JSON.stringify({ error: body.error }, null, 2)
        }
        throw new Error('news_unavailable')
      }
      entry.timestamp = body.timestamp
      entry.filter = body.filter
      entry.response = JSON.stringify(body, null, 2)
      return body.stories
    } catch (error) {
      entry.state = 'requestFailed'
      throw error
    }
  }
}
