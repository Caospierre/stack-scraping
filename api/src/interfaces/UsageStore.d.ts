import type { Usage } from '../../models/Usage.js'

/** Appends one timestamped query before fetching the page. */
export interface UsageStore {
  record(usage: Usage): Promise<void>
}
