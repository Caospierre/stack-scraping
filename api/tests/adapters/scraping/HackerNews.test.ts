import { test, expect, vi } from 'vitest'
import { Mock } from 'ts-mockery'
import { HackerNews } from '../../../src/adapters/scraping/HackerNews.js'

function setup(html: string, ok = true) {
  const request = vi.fn().mockResolvedValue(Mock.of<Response>({ ok, text: async () => html }))
  return { request, source: new HackerNews(request) }
}

test('parses original rank, headline, scores and comment count from paired rows', async () => {
  const { request, source } = setup(`<table>
    <tr class="athing submission" id="987654"><td class="rank">9.</td><td class="titleline"><a>A &amp; B</a><a>domain</a></td></tr>
    <tr><td class="subtext"><span class="score">43 points</span><a>2 hours ago</a><a>1&nbsp;comment</a></td></tr>
    <tr class="athing"><td class="rank">10.</td><td class="titleline"><a>Job</a></td></tr>
    <tr><td class="subtext"><a>discuss</a></td></tr></table>`)
  expect(await source.read()).toEqual([
    { rank: 9, discussionPath: '/item?id=987654', title: 'A & B', points: 43, comments: 1 },
    { rank: 10, title: 'Job', points: 0, comments: 0 },
  ])
  expect(request).toHaveBeenCalledWith(
    'https://news.ycombinator.com/',
    expect.objectContaining({ signal: expect.any(AbortSignal) }),
  )
})

test('rejects upstream errors and unexpected pages', async () => {
  await expect(setup('', false).source.read()).rejects.toThrow('Upstream')
  await expect(setup('<html/>').source.read()).rejects.toThrow('No story')
})

test('does not create a discussion path from an invalid submission ID', async () => {
  const { source } = setup(
    '<table><tr class="athing" id="42/other"><td class="rank">1.</td></tr></table>',
  )
  expect((await source.read())[0]).not.toHaveProperty('discussionPath')
})
