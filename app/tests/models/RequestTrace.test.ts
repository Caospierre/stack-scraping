import { test, expect } from 'vitest'
import { RequestTrace } from '../../src/models/RequestTrace.ts'

test('replaces previous commands and presents pending or completed exchanges', () => {
  const trace = new RequestTrace()
  const previous = trace.begin('/api/news?filter=all')
  const entry = trace.begin('/api/news?filter=long')
  previous.response = 'Late data'
  const t = (key: string) => key
  expect(trace.describe(t)).toEqual({
    command: "curl -X GET '/api/news?filter=long'",
    body: 'body — noBody',
    status: 'pending',
    output: 'pending',
  })
  Object.assign(entry, { status: 200, response: '[]' })
  expect(trace.describe(t)).toMatchObject({ status: 'HTTP 200', output: '[]' })
})
