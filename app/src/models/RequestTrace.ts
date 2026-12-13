import type { Entry } from '../models/contracts.ts'
export class RequestTrace {
  current!: Entry
  begin(path: string): Entry {
    this.current = { command: "curl -X GET '" + path + "'", state: 'pending' }
    return this.current
  }

  describe(t: (key: string) => string) {
    const entry = this.current
    return {
      command: entry.command,
      body: t('body') + ' — ' + t('noBody'),
      status: entry.status ? 'HTTP ' + entry.status : t(entry.state),
      output: entry.response ?? t(entry.state),
    }
  }
}
