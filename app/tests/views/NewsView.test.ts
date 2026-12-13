import { readFileSync } from 'node:fs'
import { vi, test, expect, beforeEach } from 'vitest'
import { showRequest, translate, bind, highlight, render } from '../../src/views/NewsView.ts'

const mock = vi.hoisted(() => ({
  discussionUrl: vi.fn(),
  target: vi.fn(),
  requested: vi.fn(),
  table: vi.fn(),
}))
vi.mock('../../src/presenters/NewsPresenter.ts', () => ({
  NewsPresenter: class {
    discussionUrl = mock.discussionUrl
    target = mock.target
    requested = mock.requested
    table = mock.table
  },
}))
const $ = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!
beforeEach(() => {
  document.body.innerHTML = readFileSync('index.html', 'utf8')
    .split('<body>')[1]
    .split('</body>')[0]
})

test('menu opens and closes, buttons update the URL and notify the callback', () => {
  const change = vi.fn()
  bind(change, vi.fn(), vi.fn())
  $('#menu').click()
  expect($('#menu').getAttribute('aria-expanded')).toBe('true')
  $('nav a').addEventListener('click', (event) => event.preventDefault())
  $('nav a').click()
  expect($('#index').classList.contains('open')).toBe(false)
  for (const mode of ['long', 'short', 'all']) {
    $('[data-mode="' + mode + '"]').click()
    expect(location.hash).toBe('#' + mode)
    expect(change).toHaveBeenLastCalledWith(mode, false)
  }
  window.dispatchEvent(new Event('hashchange'))
  expect(change).toHaveBeenLastCalledWith('all', true)
})

test('highlights and scrolls to article, demo or page top', () => {
  window.scrollTo = vi.fn()
  mock.target.mockReturnValueOnce(null).mockReturnValueOnce('demo').mockReturnValueOnce('rules')
  for (const id of ['demo', 'rules']) $('#' + id).scrollIntoView = vi.fn()
  highlight('overview', true)
  expect(window.scrollTo).toHaveBeenCalledWith(0, 0)
  highlight('long', true)
  expect($('#demo').scrollIntoView).toHaveBeenCalledOnce()
  highlight('rules', true)
  highlight('rules', false)
  expect($('#rules').scrollIntoView).toHaveBeenCalledOnce()
  expect($<HTMLAnchorElement>('[aria-current="location"]').hash).toBe('#rules')
})

test('renders safe text, original rank, counts and status', () => {
  const row = { rank: 7, title: '<b>Text</b>', points: 9, comments: 0 }
  mock.table
    .mockReturnValueOnce({ order: 'Order', count: '1 story', cells: [[7, row.title, 9, 0]] })
    .mockReturnValueOnce({ count: '0 stories', cells: [] })
    .mockReturnValueOnce({ count: 'Loading', cells: [] })
  render('long', 'Mock', [row])
  expect(mock.table).toHaveBeenCalledWith('long', [row], undefined)
  expect([...document.querySelectorAll('td')].map((cell) => cell.textContent)).toEqual([
    '7',
    row.title,
    '9',
    '0',
  ])
  expect($('#count').textContent).toBe('1 story')
  expect($('[aria-pressed=true]').dataset.mode).toBe('long')
  render('all', 'Mock', [])
  expect($('#count').textContent).toBe('0 stories')
  render('short', 'Mock', [], 'Loading')
  expect($('#count').textContent).toBe('Loading')
})

vi.mock('../../src/language/language.ts', () => ({
  language: { language: 'es', t: (key: string) => 'translated-' + key },
}))

test('translates page, accessible labels and passes the selected language', () => {
  const change = vi.fn()
  bind(vi.fn(), change, vi.fn())
  translate()
  expect(document.documentElement.lang).toBe('es')
  expect($('h1').textContent).toBe('translated-heading')
  expect($<HTMLSelectElement>('#language').getAttribute('aria-label')).toBe('translated-language')
  expect($<HTMLSelectElement>('#language').value).toBe('es')
  $<HTMLSelectElement>('#language').value = 'en'
  $<HTMLSelectElement>('#language').dispatchEvent(new Event('change'))
  expect(change).toHaveBeenCalledWith('en')
})

test('terminal toggles, closes with Escape or button and displays inert text', () => {
  const dialog = $<HTMLDialogElement>('#inspector')
  dialog.show = vi.fn(() => {
    dialog.open = true
  })
  dialog.close = vi.fn(() => {
    dialog.open = false
  })
  bind(vi.fn(), vi.fn(), vi.fn())
  $('#terminal').click()
  expect(dialog.open).toBe(true)
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
  expect(dialog.open).toBe(true)
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
  expect(document.activeElement).toBe($('#terminal'))
  $('#terminal').click()
  $('#terminal').click()
  $('#terminal').click()
  $('#close').click()
  expect(dialog.close).toHaveBeenCalledTimes(3)
  showRequest(
    {
      current: {},
      describe: (t) => ({ command: 'GET', body: t('body'), status: 'HTTP 200', output: '<img>' }),
    },
    'all',
  )
  expect($('.exchange img')).toBeNull()
  expect($('.exchange pre').textContent).toBe('<img>')
  expect($('.exchange span').textContent).toBe('translated-body')
})

test('presents the actual server timestamp for the selected filter', () => {
  const timestamp = '2026-12-13T17:22:43.000Z'
  mock.requested.mockReturnValue('Long titles · Local time')
  showRequest(
    { current: { timestamp, filter: 'long' }, describe: vi.fn().mockReturnValue({}) },
    'long',
  )
  expect(mock.requested).toHaveBeenCalledWith(timestamp, 'long')
  expect($<HTMLTimeElement>('#requested').dateTime).toBe(timestamp)
  expect($<HTMLTimeElement>('#requested').textContent).toBe('Long titles · Local time')
})

test('download click is enabled only for completed rows', () => {
  const download = vi.fn()
  bind(vi.fn(), vi.fn(), download)
  mock.table.mockReturnValue({ cells: [] })
  render('all', 'live', [])
  $('#download').click()
  mock.table.mockReturnValue({ cells: [[1, 'title', 10, 1]] })
  render('all', 'live', [], 'loading')
  $('#download').click()
  expect(download).not.toHaveBeenCalled()
  render('all', 'live', [])
  $('#download').click()
  expect(download).toHaveBeenCalledOnce()
})

test('a title opens the exact discussion panel without sending another query', () => {
  const change = vi.fn()
  bind(change, vi.fn(), vi.fn())
  const dialog = $<HTMLDialogElement>('#discussion')
  for (const panel of [dialog, $<HTMLDialogElement>('#inspector')]) {
    panel.show = vi.fn(() => {
      panel.open = true
    })
    panel.close = vi.fn(() => {
      panel.open = false
    })
  }
  const row = { rank: 3, title: '<test>', points: 5, comments: 6, discussionPath: '/item?id=142' }
  mock.table.mockReturnValue({ cells: [[3, row.title, 5, 6]] })
  mock.discussionUrl.mockReturnValueOnce('https://news.ycombinator.com/item?id=142')
  render('short', 'live', [row])
  $('.story-title').click()
  expect(mock.discussionUrl).toHaveBeenCalledWith(row.discussionPath)
  expect(dialog.show).toHaveBeenCalledOnce()
  expect($('#storyTitle').textContent).toBe(row.title)
  expect($('#storyLink').getAttribute('href')).toBe('https://news.ycombinator.com/item?id=142')
  $('.story-title').click()
  expect(dialog.open).toBe(false)
  $('#terminal').click()
  $('.story-title').click()
  expect($('#terminal').getAttribute('aria-expanded')).toBe('false')
  expect(document.querySelectorAll('dialog[open]')).toHaveLength(1)
  $('#terminal').click()
  expect(dialog.open).toBe(false)
  $('.story-title').click()
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
  expect(dialog.open).toBe(false)
  expect(change).not.toHaveBeenCalled()
})
