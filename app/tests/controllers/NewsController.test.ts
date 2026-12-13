import { vi, test, expect, afterEach } from 'vitest'
import type { Cells, Filter, Story, Status, TraceDisplay } from '../../src/models/contracts.ts'
import { start } from '../../src/controllers/NewsController.ts'

afterEach(() => vi.unstubAllGlobals())

function setup(hash = '') {
  vi.stubGlobal('location', { hash })
  const choose = vi.fn()
  const report = { download: vi.fn() }
  const trace: TraceDisplay = {
    describe: vi.fn(),
    current: { filter: 'all', timestamp: '2026-12-13T17:22:43Z' },
  }
  const model = {
    mode: 'all' as Filter,
    rows: [] as Story[],
    status: 'loading' as Status,
    begin: vi.fn().mockReturnValue('id'),
    settle: vi.fn().mockReturnValue(true),
  }
  const cells: Cells = [[3, 'Original', 12, 4]]
  const view = {
    showRequest: vi.fn(),
    translate: vi.fn(),
    bind: vi.fn(),
    highlight: vi.fn(),
    render: vi.fn(() => cells),
  }
  const service = { source: 'fixture', list: vi.fn().mockResolvedValue([]) }
  start({ model, service, view, choose, trace, report })
  const [navigate, change, download] = view.bind.mock.calls[0]
  return { model, service, view, choose, trace, report, cells, navigate, change, download }
}

test('initializes the default query and navigates article anchors without a second request', async () => {
  const { service, model, view, navigate } = setup()
  expect(service.list).toHaveBeenCalledWith('all')
  expect(view.render).toHaveBeenCalledWith('all', 'fixture', [], 'loading')
  await navigate('rules', true)
  expect(view.highlight).toHaveBeenCalledWith('rules', true)
  expect(model.settle).toHaveBeenCalledWith('id', [])
  expect(service.list).toHaveBeenCalledOnce()
})

test('forwards each filter and renders only when the model accepts a completion', async () => {
  const { view, model, service, navigate } = setup('#long')
  await Promise.resolve()
  expect(service.list).toHaveBeenCalledWith('long')
  view.render.mockClear()
  model.settle.mockReturnValue(false)
  await navigate('short', false)
  expect(model.begin).toHaveBeenLastCalledWith('short')
  service.list.mockRejectedValue(new Error())
  await navigate('all', false)
  expect(view.render).toHaveBeenCalledTimes(2)
  model.settle.mockReturnValue(true)
  await navigate('long', false)
  expect(model.settle).toHaveBeenLastCalledWith('id', [], 'error')
  expect(view.render).toHaveBeenCalledTimes(4)
})

test('language changes and exports reuse the model, visible cells and metadata', async () => {
  const { change, download, model, view, service, trace, report, choose, cells } = setup()
  await Promise.resolve()
  model.rows = [{ rank: 3, title: 'Original', points: 12, comments: 4 }]
  model.status = undefined
  change('es')
  expect(choose).toHaveBeenCalledWith('es')
  expect(view.translate).toHaveBeenCalledTimes(2)
  expect(view.render).toHaveBeenLastCalledWith('all', 'fixture', model.rows, undefined)
  expect(view.showRequest).toHaveBeenLastCalledWith(trace, 'all')
  download()
  expect(report.download).toHaveBeenCalledWith(trace.current, cells)
  trace.current = {}
  download()
  trace.current = { timestamp: '2026-01-01' }
  download()
  expect(report.download).toHaveBeenCalledOnce()
  expect(service.list).toHaveBeenCalledOnce()
})
