import { expect, test } from 'vitest'
import { NewsModel } from '../../src/models/NewsModel.ts'

test('retains the last result while loading and rejects stale results even for repeated filters', () => {
  const model = new NewsModel()
  expect(model.rows).toEqual([])
  const rows = [{ rank: 3, title: 'Original', points: 12, comments: 4 }]
  model.settle(model.begin('all'), rows)
  const older = model.begin('short')
  const current = model.begin('short')
  expect(model.mode).toBe('short')
  expect(model.status).toBe('loading')
  expect(model.rows).toBe(rows)
  expect(model.settle(older, [], 'error')).toBe(false)
  expect(model.rows).toBe(rows)
  expect(model.settle(current, [], 'error')).toBe(true)
  expect(model.status).toBe('error')
  expect(model.rows).toEqual([])
})
