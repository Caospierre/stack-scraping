import type { Story } from '../../models/Story.js'
import type { Usage } from '../../models/Usage.js'

export function wordCount(title: string) {
  return title.split(/\s+/u).filter((token) => /[\p{L}\p{N}]/u.test(token)).length
}

export function select(stories: Story[], mode: Usage['filter']) {
  const first = stories.slice(0, 30)
  if (mode === 'all') return first
  const long = mode === 'long'
  const key = long ? 'comments' : 'points'
  return first
    .filter((s) => wordCount(s.title) > 5 === long)
    .sort((a, b) => b[key] - a[key] || a.rank - b.rank)
}
