import { test, expect } from 'vitest'
import { readFileSync } from 'node:fs'

test('entry document exposes article links, query parameters and table columns', () => {
  const doc = new DOMParser().parseFromString(readFileSync('index.html', 'utf8'), 'text/html')
  expect(doc.documentElement.lang).toBe('en')
  expect(doc.querySelector('script[type=module]')!.getAttribute('src')).toBe('/src/main.ts')
  expect([...doc.querySelectorAll('th')].map((el) => el.dataset.text)).toEqual([
    'rank',
    'title',
    'points',
    'comments',
  ])
  expect(doc.querySelector('#menu')!.getAttribute('aria-controls')).toBe('index')
  const modes = [...doc.querySelectorAll<HTMLButtonElement>('#modes button')].map(
    (button) => button.dataset.mode,
  )
  expect(modes).toEqual(['all', 'long', 'short'])
  expect([...doc.querySelectorAll<HTMLAnchorElement>('nav a')].map((a) => a.hash.slice(1))).toEqual(
    ['overview', ...modes, 'rules', 'fields'],
  )
  for (const id of ['overview', 'rules', 'fields', 'demo', 'source', 'count', 'order', 'index']) {
    expect(doc.querySelectorAll('#' + id)).toHaveLength(1)
  }
})

test('language control and tab title have translation bindings', () => {
  const doc = new DOMParser().parseFromString(readFileSync('index.html', 'utf8'), 'text/html')
  expect(doc.querySelector('title')!.dataset.text).toBe('tab')
  expect(doc.querySelector<HTMLSelectElement>('header select')!.dataset.label).toBe('language')
  expect([...doc.querySelectorAll('option')].map((el) => el.value)).toEqual(['en', 'es'])
})

test('terminal has a named dialog, read-only output and labelled toggle', () => {
  const doc = new DOMParser().parseFromString(readFileSync('index.html', 'utf8'), 'text/html')
  expect(doc.querySelector('#terminal')!.getAttribute('aria-controls')).toBe('inspector')
  expect(doc.querySelector('#inspector')!.getAttribute('aria-labelledby')).toBe('terminalTitle')
  expect(doc.querySelector('template')!.content.querySelector('pre')).toBeTruthy()
  expect(doc.querySelector('#inspector input')).toBeNull()
})

test('CSV is disabled before the first response', () => {
  const doc = new DOMParser().parseFromString(readFileSync('index.html', 'utf8'), 'text/html')
  expect(doc.querySelector<HTMLButtonElement>('#download')!.disabled).toBe(true)
  expect(doc.querySelector<HTMLButtonElement>('#download')!.dataset.text).toBe('download')
})

test('source panel provides a named dialog and an isolated external link', () => {
  const doc = new DOMParser().parseFromString(readFileSync('index.html', 'utf8'), 'text/html')
  expect(doc.querySelector('#discussion')?.getAttribute('aria-labelledby')).toBe('storyTitle')
  expect(doc.querySelector('#discussion form')?.getAttribute('method')).toBe('dialog')
  const link = doc.querySelector<HTMLAnchorElement>('#storyLink')!
  expect(link.target).toBe('_blank')
  expect(link.relList.contains('noopener')).toBe(true)
})
