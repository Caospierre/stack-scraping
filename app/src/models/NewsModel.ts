import type { Story, Filter, Status } from '../models/contracts.ts'
export class NewsModel {
  rows: Story[] = []
  mode: Filter = 'all'
  status: Status
  #active?: symbol

  begin(mode: Filter) {
    this.mode = mode
    this.status = 'loading'
    this.#active = Symbol(mode)
    return this.#active
  }

  settle(request: symbol, rows: Story[], status?: Status) {
    if (this.#active !== request) return false
    this.rows = rows
    this.status = status
    return true
  }
}
