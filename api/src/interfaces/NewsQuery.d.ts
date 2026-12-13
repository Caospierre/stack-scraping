import type { Usage } from '../../models/Usage.js'
import type { Story } from '../../models/Story.js'

/** Records a request and returns the matching ranked stories. */
export interface NewsQuery {
  execute(usage: Usage): Promise<Story[]>
}
