import { NewsModel } from '../src/models/NewsModel.ts'
vi.mock('../src/models/NewsModel.ts', () => ({ NewsModel: vi.fn(class {}) }))
import { CsvReport } from '../src/services/CsvReport.ts'
vi.mock('../src/services/CsvReport.ts', () => ({ CsvReport: vi.fn(class {}) }))
import { vi, test, expect } from 'vitest'
import { choose } from '../src/language/language.ts'
import { start } from '../src/controllers/NewsController.ts'
import * as view from '../src/views/NewsView.ts'
import { NewsService } from '../src/services/NewsService.ts'
import { RequestTrace } from '../src/models/RequestTrace.ts'

vi.mock('../src/language/language.ts', () => ({ choose: vi.fn(), language: {} }))
vi.mock('../src/controllers/NewsController.ts', () => ({ start: vi.fn() }))
vi.mock('../src/views/NewsView.ts', () => ({ bind: vi.fn() }))
vi.mock('../src/services/NewsService.ts', () => ({ NewsService: vi.fn(class {}) }))
vi.mock('../src/models/RequestTrace.ts', () => ({ RequestTrace: vi.fn(class {}) }))

test('wires a shared trace and the query adapter', async () => {
  vi.stubGlobal('fetch', vi.fn())
  await import('../src/main.ts')
  const trace = vi.mocked(RequestTrace).mock.instances[0]
  expect(NewsService).toHaveBeenCalledWith(trace, expect.any(Function))
  expect(start).toHaveBeenCalledWith({
    model: expect.any(NewsModel),
    service: expect.any(NewsService),
    view,
    choose,
    trace,
    report: expect.any(CsvReport),
  })
  vi.unstubAllGlobals()
})
