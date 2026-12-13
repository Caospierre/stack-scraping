import { test, expect, vi } from 'vitest'
import { container, queryId } from '../../src/config/container.js'
import { NewsService } from '../../src/services/NewsService.js'
import { PostgresUsage } from '../../src/adapters/persistence/PostgresUsage.js'
import { HackerNews } from '../../src/adapters/scraping/HackerNews.js'

vi.mock('../../src/config/database.js', () => ({ database: () => 'pool' }))
vi.mock('../../src/services/NewsService.js', () => ({ NewsService: vi.fn(class {}) }))
vi.mock('../../src/adapters/scraping/HackerNews.js', () => ({ HackerNews: vi.fn(class {}) }))
vi.mock('../../src/adapters/persistence/PostgresUsage.js', () => ({
  PostgresUsage: vi.fn(class {}),
}))

test('resolves the query with its adapters', () => {
  expect(container.get(queryId)).toBeInstanceOf(NewsService)
  expect(HackerNews).toHaveBeenCalledWith(fetch)
  expect(PostgresUsage).toHaveBeenCalledWith('pool')
  expect(NewsService).toHaveBeenCalledWith(expect.any(HackerNews), expect.any(PostgresUsage))
})
