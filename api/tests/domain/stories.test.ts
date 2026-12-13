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
