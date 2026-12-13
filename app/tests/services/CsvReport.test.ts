import { test, expect, vi, afterEach } from 'vitest'
import { CsvReport } from '../../src/services/CsvReport.ts'

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

test('downloads quoted UTF-8 rows with safe titles, localized labels and original order', () => {
  vi.useFakeTimers()
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  const createObjectURL = vi.fn(() => 'blob:example')
  const revokeObjectURL = vi.fn()
  vi.stubGlobal('URL', { createObjectURL, revokeObjectURL })
  const BlobMock = vi.fn(
    class {
      constructor(_parts: string[], _options: BlobPropertyBag) {}
    },
  )
  vi.stubGlobal('Blob', BlobMock)
  const report = new CsvReport({ t: (...[key]) => 'es-' + key })
  report.download({ timestamp: '2026-12-13T17:22:43Z', filter: 'short' }, [
    [8, 'Á, "B"\nextra', 10, 1],
    [4, ' =1+2', 8, 2],
    [7, '@SUM()', 5, 2],
    [9, '\t+123', 1, 2],
  ])
  const [parts, options] = BlobMock.mock.calls[0]
  expect(parts[0]).toBe('\uFEFF')
  expect(options.type).toBe('text/csv;charset=utf-8')
  expect(parts[1]).toContain('"es-timestamp","es-filter"')
  expect(parts[1]).toContain('"2026-12-13T17:22:43Z","short","8","Á, ""B""\nextra","10","1"')
  expect(parts[1]).toContain("' =1+2")
  expect(parts[1]).toContain("'@SUM()")
  expect(parts[1]).toContain("'\t+123")
  expect((click.mock.instances[0] as HTMLAnchorElement).download).toBe(
    'stack-scraping-short-2026-12-13T17-22-43Z.csv',
  )
  vi.runAllTimers()
  expect(revokeObjectURL).toHaveBeenCalledWith('blob:example')
})
