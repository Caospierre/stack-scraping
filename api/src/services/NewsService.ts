import { of, mergeMap, map, firstValueFrom } from 'rxjs'
import type { Usage } from '../../models/Usage.js'
import type { Story } from '../../models/Story.js'
import type { NewsSource } from '../interfaces/NewsSource.js'
import type { UsageStore } from '../interfaces/UsageStore.js'
import type { NewsQuery } from '../interfaces/NewsQuery.js'
import { select } from '../domain/stories.js'

export class NewsService implements NewsQuery {
  constructor(
    private readonly source: NewsSource,
    private readonly store: UsageStore,
  ) {}

  execute(usage: Usage) {
    const record = (entry: Usage) => this.store.record(entry)
    const fetchStories = () => this.source.read()
    const filterStories = (stories: Story[]) => select(stories, usage.filter)
    return firstValueFrom(
      of(usage).pipe(mergeMap(record), mergeMap(fetchStories), map(filterStories)),
    )
  }
}
