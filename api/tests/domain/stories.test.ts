import { test } from 'vitest'
import assert from 'node:assert/strict'
import { select, wordCount } from '../../src/domain/stories.js'

test('symbols, compounds and Unicode', () => {
  assert.equal(wordCount('This is - a self-explained example'), 5)
  assert.equal(wordCount('  ... - + 🚀 '), 0)
  assert.equal(wordCount("Café 42 don't"), 3)
})

const rows = [5, 6, 5, 6, 6].map((n, i) => ({
  rank: i + 1,
  title: 'word '.repeat(n),
  points: i,
  comments: i > 1 ? 9 : 0,
}))
test('long titles by comments with stable ties', () => {
  assert.deepEqual(
    select(rows, 'long').map((s) => s.rank),
    [4, 5, 2],
  )
})
test('five words included in short titles by points', () => {
  assert.deepEqual(
    select(rows, 'short').map((s) => s.rank),
    [3, 1],
  )
})
test('limit before sorting and preserve input', async () => {
  const sample = Array.from({ length: 30 }, (_, i) => ({ ...rows[0], rank: i + 1 }))
  assert.equal(sample.length, 30)
  const input = [...sample, { ...rows[0], rank: 31, points: 9999 }]
  assert.deepEqual(select(input, 'short'), sample)
  assert.deepEqual(
    input.map((s) => s.rank),
    Array.from({ length: 31 }, (_, i) => i + 1),
  )
})

test('all returns the first 30 in source order', () => {
  const input = Array.from({ length: 31 }, (_, i) => ({ ...rows[0], rank: i + 1 }))
  assert.deepEqual(select(input, 'all'), input.slice(0, 30))
})

test('word count ignores translated titles', () => {
  const row = {
    ...rows[0],
    title: 'Original',
    localizedTitles: { es: 'uno dos tres cuatro cinco seis' },
  }
  assert.deepEqual(select([row], 'short'), [row])
  assert.deepEqual(select([row], 'long'), [])
})

test('counts whitespace-separated tokens containing letters or numbers once', () => {
  assert.equal(wordCount(''), 0)
  assert.equal(wordCount('  Node.js\tA/B  \n 3.14\u00a0C++   🚀  '), 4)
  assert.equal(wordCount('¿Qué? ¡sí! — 漢字 ١٢'), 4)
})

test('internal punctuation does not move a five-word title into the long filter', () => {
  const short = ['Node.js', 'A/B', 'self-explained', 'v2.0'].map((term, index) => ({
    rank: index + 1,
    title: 'One two — three four ' + term,
    points: 10,
    comments: 0,
  }))
  const long = { ...short[0], rank: 5, title: 'One two three four Node.js today' }
  const stories = [...short, long]
  assert.deepEqual(select(stories, 'short'), short)
  assert.deepEqual(select(stories, 'long'), [long])
})
