import { start } from './controllers/NewsController.ts'
import { language, choose } from './language/language.ts'
import { NewsModel } from './models/NewsModel.ts'
import { RequestTrace } from './models/RequestTrace.ts'
import { CsvReport } from './services/CsvReport.ts'
import { NewsService } from './services/NewsService.ts'
import * as view from './views/NewsView.ts'

const trace = new RequestTrace()
start({
  model: new NewsModel(),
  service: new NewsService(trace, window.fetch.bind(window)),
  view,
  choose,
  trace,
  report: new CsvReport(language),
})
