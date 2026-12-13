import type { Cells, Story, TraceDisplay } from '../models/contracts.ts'
import type { NewsModel } from '../models/NewsModel.ts'
import type { NewsService } from '../services/NewsService.ts'
import type { CsvReport } from '../services/CsvReport.ts'
import type * as NewsView from '../views/NewsView.ts'
type Dependencies = {
  model: Pick<NewsModel, 'begin' | 'settle' | 'mode' | 'rows' | 'status'>
  service: Pick<NewsService, 'list' | 'source'>
  view: typeof NewsView
  choose: (locale: string) => void
  trace: TraceDisplay
  report: Pick<CsvReport, 'download'>
}
export function start({ model, service, view, choose, trace, report }: Dependencies) {
  let cells: Cells

  function render() {
    cells = view.render(model.mode, service.source, model.rows, model.status)
    view.showRequest(trace, model.mode)
  }

  function switchLanguage(locale: string) {
    choose(locale)
    view.translate()
    render()
  }

  async function navigate(fragment: string, scroll: boolean) {
    const page = fragment || 'all'
    view.highlight(page, scroll && !!fragment)
    if (cells !== undefined && ['overview', 'rules', 'fields'].includes(page)) return
    const mode = page === 'long' || page === 'short' ? page : 'all'
    const request = model.begin(mode)
    const result = service.list(mode)
    render()
    let rows: Story[]
    try {
      rows = await result
    } catch {
      if (model.settle(request, [], 'error')) render()
      return
    }
    if (model.settle(request, rows)) render()
  }

  view.translate()
  view.bind(navigate, switchLanguage, () => {
    const { timestamp, filter } = trace.current
    if (timestamp && filter) report.download({ timestamp, filter }, cells)
  })
  navigate(location.hash.slice(1), true)
}
