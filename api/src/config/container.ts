import { Container } from 'inversify'
import { HackerNews } from '../adapters/scraping/HackerNews.js'
import { PostgresUsage } from '../adapters/persistence/PostgresUsage.js'
import { NewsService } from '../services/NewsService.js'
import type { NewsQuery } from '../interfaces/NewsQuery.js'
import { database } from './database.js'

export const queryId = Symbol('NewsQuery')
export const container = new Container()
container
  .bind<NewsQuery>(queryId)
  .toDynamicValue(() => new NewsService(new HackerNews(fetch), new PostgresUsage(database())))
