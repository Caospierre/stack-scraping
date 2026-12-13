import { test, expect } from 'vitest'
import { NewsPresenter } from '../../src/presenters/NewsPresenter.ts'
const presenter = new NewsPresenter({
  language: 'es',
  t: (...[key, options]) => (options ? String(options.count) : key),
})

test('maps article anchors and query names to scroll targets', () => {
  expect(presenter.target('overview')).toBeNull()
  expect(presenter.target('rules')).toBe('rules')
  expect(presenter.target('long')).toBe('demo')
})

test('prepares counts, labels, status and cell order', () => {
  const row = { rank: 7, title: 'Text', points: 9, comments: 0 }
  expect(presenter.table('long', [row])).toEqual({
    order: 'order_long',
    count: '1',
    cells: [[7, 'Text', 9, 0]],
  })
  expect(presenter.table('all', [])).toMatchObject({ order: 'order_all', count: '0' })
  expect(presenter.table('short', [], 'Loading')).toMatchObject({
    order: 'order_short',
    count: 'Loading',
  })
})

test('localized headlines keep original ranks and fall back to the original', () => {
  const row = { rank: 4, title: 'Original', points: 3, comments: 7 }
  const rows = [
    { ...row, localizedTitles: { es: 'Texto' } },
    { ...row, rank: 1, localizedTitles: {} },
  ]
  expect(presenter.table('short', rows).cells).toEqual([
    [4, 'Texto', 3, 7],
    [1, 'Original', 3, 7],
  ])
})

test('uses local time, localized month, timezone and filter without inventing timestamps', () => {
  const stamp = '2026-12-13T17:22:43.000Z'
  expect(presenter.requested(null, 'all')).toBe('')
  expect(presenter.requested(stamp, 'long')).toContain('long · ')
  expect(presenter.requested(stamp, 'long')).toContain('dic')
  expect(presenter.requested(stamp, 'long')).toContain(
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  )
  expect(
    new NewsPresenter({ language: 'en', t: (...[key]) => key }).requested(stamp, 'short'),
  ).toContain('Dec')
})

test('only allows an exact Hacker News item path with a positive ID', () => {
  expect(presenter.discussionUrl('/item?id=123')).toBe('https://news.ycombinator.com/item?id=123')
  for (const path of [undefined, '//example.com', '/item?id=3&extra=4', '/item?id=0'])
    expect(presenter.discussionUrl(path)).toBeNull()
})
