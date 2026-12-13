import type { Story } from '../../models/Story.js'

/** Reads the front page in original ranking order. */
export interface NewsSource {
  read(): Promise<Story[]>
}
