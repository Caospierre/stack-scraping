import type { Pool } from 'pg'
import type { Usage } from '../../../models/Usage.js'
import type { UsageStore } from '../../interfaces/UsageStore.js'

export class PostgresUsage implements UsageStore {
  constructor(private readonly pool: Pool) {}

  async record({ timestamp, filter }: Usage) {
    await this.pool.query('INSERT INTO news_usage (requested_at, filter) VALUES ($1, $2)', [
      timestamp,
      filter,
    ])
  }
}
