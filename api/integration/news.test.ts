import { test, expect, vi, afterAll } from 'vitest'
import { createServer } from 'node:http'
import { once } from 'node:events'
import type { AddressInfo } from 'node:net'
import { database } from '../src/config/database.js'
import news from '../src/handlers/news.js'
import type { NewsResponse } from '../models/NewsResponse.js'

const server = createServer(news)
const pool = database()
afterAll(async () => {
  vi.unstubAllGlobals()
  server.close()
  await pool.end()
})

test('the real handler stores exactly the metadata returned for each filter', async () => {
  const send = globalThis.fetch
  const html =
    '<table>' +
    Array.from(
      { length: 30 },
      (_, index) =>
        `<tr class="athing" id="${1000 + index}"><td class="rank">${index + 1}.</td><td class="titleline"><a>${index % 2 ? 'One two three four Node.js today' : 'One two - three four A/B'}</a></td></tr><tr><td class="subtext"><span class="score">${index} points</span><a>${index} comments</a></td></tr>`,
    ).join('') +
    '</table>'
  vi.stubGlobal('fetch', async () => new Response(html))
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const endpoint = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/api/news'
  expect((await send(endpoint)).status).toBe(400)
  expect((await send(endpoint, { method: 'POST' })).status).toBe(405)
  for (const filter of ['all', 'long', 'short']) {
    const response = await send(endpoint + '?filter=' + filter)
    expect(response.status).toBe(200)
    const body = (await response.json()) as NewsResponse
    expect(body.timestamp).toBe(response.headers.get('x-request-timestamp'))
    expect(body.filter).toBe(filter)
    expect(body.stories).toHaveLength(filter === 'all' ? 30 : 15)
    expect(body.stories[0].rank).toBe({ all: 1, long: 30, short: 29 }[filter])
    for (const story of body.stories) {
      expect(story.discussionPath).toBe('/item?id=' + (999 + story.rank))
    }
    const result = await pool.query(
      'SELECT requested_at, filter FROM news_usage WHERE requested_at=$1 AND filter=$2',
      [body.timestamp, filter],
    )
    expect(result.rowCount).toBe(1)
    expect(result.rows[0].requested_at.toISOString()).toBe(body.timestamp)
    expect(result.rows[0].filter).toBe(body.filter)
  }
})
