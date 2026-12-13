export type Filter = 'all' | 'long' | 'short'
export type Status = 'loading' | 'error' | undefined
export type Story = {
  rank: number
  title: string
  discussionPath?: string
  localizedTitles?: Partial<Record<string, string>>
  points: number
  comments: number
}
export type Metadata = { timestamp: string; filter: Filter }
export type NewsResponse = Metadata & { stories: Story[] }
export type Cells = [number, string, number, number][]
export type Translator = {
  language: string
  t: (...args: [string] | [string, { count: number }]) => string
}
export type Entry = {
  command: string
  state: 'pending' | 'requestFailed'
  timestamp?: string | null
  filter?: Filter
  status?: number
  response?: string
}
export type TraceDisplay = {
  current: Pick<Entry, 'timestamp' | 'filter'>
  describe: (t: (key: string) => string) => {
    command: string
    body: string
    status: string
    output: string
  }
}
export type Navigate = (fragment: string, scroll: boolean) => void
