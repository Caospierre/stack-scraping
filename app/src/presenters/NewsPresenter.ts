import type { Filter, Cells, Story, Translator } from '../models/contracts.ts'
export class NewsPresenter {
  constructor(private readonly language: Translator) {}

  discussionUrl(path?: string) {
    if (!path || !/^\/item[?]id=[1-9][0-9]*$/.test(path)) return null
    return 'https://news.ycombinator.com' + path
  }

  target(page: string) {
    if (page === 'overview') return null
    return ['all', 'short', 'long'].includes(page) ? 'demo' : page
  }

  requested(timestamp: string | null | undefined, mode: Filter) {
    if (!timestamp) return ''
    const local = new Intl.DateTimeFormat(this.language.language, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZoneName: 'longOffset',
    })
    return [
      this.language.t(mode),
      local.format(new Date(timestamp)),
      local.resolvedOptions().timeZone,
    ].join(' · ')
  }

  table(mode: Filter, rows: Story[], message?: string) {
    return {
      order: this.language.t('order_' + mode),
      count: message
        ? this.language.t(message)
        : this.language.t('stories', { count: rows.length }),
      cells: rows.map<Cells[number]>(({ rank, title, localizedTitles, points, comments }) => [
        rank,
        localizedTitles?.[this.language.language] || title,
        points,
        comments,
      ]),
    }
  }
}
