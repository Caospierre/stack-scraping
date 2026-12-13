import type { Metadata, Translator, Cells } from '../models/contracts.ts'
function quote(value: string | number) {
  const text = String(value)
  const safe = /^[\s\p{Cf}]*[=+@\-＝＋＠－]|^[\t\r\n]/u.test(text) ? "'" + text : text
  return '"' + safe.replaceAll('"', '""') + '"'
}

export class CsvReport {
  constructor(private readonly language: Pick<Translator, 't'>) {}

  download({ timestamp, filter }: Metadata, cells: Cells) {
    const labels = ['timestamp', 'filter', 'rank', 'title', 'points', 'comments']
    const rows = [
      labels.map((key) => this.language.t(key)),
      ...cells.map((row) => [timestamp, filter, ...row]),
    ]
    const csv = rows.map((row) => row.map(quote).join(',')).join('\r\n')
    const blob = new Blob(['\uFEFF', csv, '\r\n'], { type: 'text/csv;charset=utf-8' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = 'stack-scraping-' + filter + '-' + timestamp.replaceAll(':', '-') + '.csv'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
}
