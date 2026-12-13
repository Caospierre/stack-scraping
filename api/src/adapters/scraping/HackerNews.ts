import { load } from 'cheerio'
import type { NewsSource } from '../../interfaces/NewsSource.js'

function number(text: string) {
  return Number(text.match(/\d+/)?.[0] ?? 0)
}

export class HackerNews implements NewsSource {
  constructor(private readonly request: typeof fetch) {}

  async read() {
    const response = await this.request('https://news.ycombinator.com/', {
      signal: AbortSignal.timeout(10000),
    })
    if (!response.ok) throw new Error('Upstream unavailable')
    const $ = load(await response.text())
    const rows = $('tr.athing').slice(0, 30)
    if (!rows.length) throw new Error('No story rows')
    return rows.toArray().map(function story(element) {
      const row = $(element)
      const id = row.attr('id')
      const details = row.next().find('.subtext')
      return {
        ...(id && /^[1-9][0-9]*$/.test(id) ? { discussionPath: `/item?id=${id}` } : {}),
        rank: number(row.find('.rank').text()),
        title: row.find('.titleline > a').first().text().trim(),
        points: number(details.find('.score').text()),
        comments: number(
          details
            .find('a')
            .filter(function isComments() {
              return /\bcomments?\b/i.test($(this).text())
            })
            .last()
            .text(),
        ),
      }
    })
  }
}
