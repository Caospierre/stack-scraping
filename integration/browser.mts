import { Pool } from 'pg'
import type { NewsResponse } from '../api/models/NewsResponse.d.ts'
import { chromium, type Response } from 'playwright-core'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()
const errors: string[] = []
const requests = []
const responses: Response[] = []
page.on('response', (res) => {
  if (res.url().includes('/api/news?')) responses.push(res)
})
async function verifyTerminal() {
  const response = responses.at(-1)!
  const request = response.request()
  const url = new URL(request.url())
  const timestamp = await response.headerValue('x-request-timestamp')
  assert.ok(timestamp)
  const body: NewsResponse = await response.json()
  assert.equal(body.timestamp, timestamp)
  assert.equal(body.filter, url.searchParams.get('filter'))
  assert.deepEqual(
    body.stories.map(({ rank, title, points, comments }) => ({ rank, title, points, comments })),
    await table(),
  )
  const titles = page.locator('tbody .story-title')
  assert.equal(await titles.count(), body.stories.length)
  await titles.first().click()
  assert.equal(await page.locator('#storyTitle').textContent(), body.stories[0].title)
  assert.equal(
    await page.locator('#storyLink').getAttribute('href'),
    'https://news.ycombinator.com' + body.stories[0].discussionPath,
  )
  if (body.stories.length > 1) {
    await titles.nth(1).click()
    assert.equal(await page.locator('dialog[open]').count(), 1)
    assert.equal(await page.locator('#storyTitle').textContent(), body.stories[1].title)
    assert.equal(
      await page.locator('#storyLink').getAttribute('href'),
      'https://news.ycombinator.com' + body.stories[1].discussionPath,
    )
  }
  await page.click('#terminal')
  assert.ok(await page.locator('#discussion').isHidden())
  await titles.first().click()
  assert.ok(await page.locator('#inspector').isHidden())
  await page.keyboard.press('Escape')
  assert.ok(await page.locator('#discussion').isHidden())
  assert.deepEqual((await log()).at(-1), { timestamp, filter: url.searchParams.get('filter') })
  const time = page.locator('#requested')
  assert.equal(await time.getAttribute('datetime'), timestamp)
  const english = await time.innerText()
  assert.ok(
    english.includes(await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone)),
  )
  assert.equal(request.method(), 'GET')
  assert.equal(request.postData(), null)
  await page.click('#terminal')
  assert.equal(await page.locator('.exchange').count(), 1)
  assert.equal(
    await page.locator('.exchange code').innerText(),
    "curl -X GET '" + url.pathname + url.search + "'",
  )
  assert.equal(await page.locator('.exchange b').innerText(), 'HTTP ' + response.status())
  assert.deepEqual(
    JSON.parse(await page.locator('.exchange pre').innerText()),
    await response.json(),
  )
  assert.doesNotMatch(
    await page.locator('#inspector').innerText(),
    /127\.0\.0\.1|localhost|https?:\/\/|news\.ycombinator\.com|:5173/,
  )
  await page.selectOption('#language', 'es')
  assert.equal(await time.getAttribute('datetime'), timestamp)
  assert.notEqual(await time.innerText(), english)
  console.log(timestamp, english, await time.innerText())
  assert.equal(
    await page.locator('.exchange span').innerText(),
    'Cuerpo de la solicitud — Sin cuerpo',
  )
  await page.keyboard.press('Escape')
  assert.ok(await page.locator('#inspector').isHidden())
  const pendingDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Descargar CSV' }).click()
  const download = await pendingDownload
  const csv = await readFile(await download.path(), 'utf8')
  assert.ok(
    csv.startsWith(
      '\uFEFF"Fecha y hora (UTC)","Filtro","Posición","Título","Puntos","Comentarios"',
    ),
  )
  const lines = csv.trimEnd().split('\r\n').slice(1)
  assert.equal(lines.length, body.stories.length)
  for (const [index, row] of body.stories.entries()) {
    const escaped = row.title.replaceAll('"', '""')
    const title = /^\s*[=+@-]/.test(escaped) ? "'" + escaped : escaped
    assert.equal(
      lines[index],
      `"${timestamp}","${body.filter}","${row.rank}","${title}","${row.points}","${row.comments}"`,
    )
  }
  console.log('CSV matched', lines.length, 'rows')
  await page.selectOption('#language', 'en')
}
assert.ok(process.env.DATABASE_URL)
const pool = new Pool({ connectionString: process.env.DATABASE_URL })
const log = async () =>
  (
    await pool.query<{ requested_at: Date; filter: string }>(
      'SELECT requested_at, filter FROM news_usage ORDER BY id',
    )
  ).rows.map((row) => ({
    timestamp: row.requested_at.toISOString(),
    filter: row.filter,
  }))
const table = () =>
  page.locator('tbody tr').evaluateAll((rows) =>
    rows.map((row) => {
      const [rank, title, points, comments] = Array.from(
        (row as HTMLTableRowElement).cells,
        (cell) => cell.textContent!,
      )
      return { rank: +rank, title, points: +points, comments: +comments }
    }),
  )
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text())
})
page.on('pageerror', (err) => errors.push(err.message))
page.on('requestfailed', (req) => errors.push(req.url()))
page.on('request', (req) => {
  if (req.url().includes('/api/news')) requests.push(req.url())
})
page.on('response', (res) => {
  if (res.status() >= 400) errors.push(res.url())
})

try {
  const initial = (await log()).length
  await page.goto('http://127.0.0.1:5173/')
  await page.locator('tbody tr:nth-child(30)').waitFor({ timeout: 15000 })
  const all = await table()
  await verifyTerminal()
  assert.deepEqual(
    all.map((row) => row.rank),
    Array.from({ length: 30 }, (_, i) => i + 1),
  )
  assert.ok(all.every((row) => row.title && row.points >= 0 && row.comments >= 0))
  const start = (await log()).length
  assert.equal(start, initial + 1)
  for (const mode of ['long', 'short', 'all']) {
    const metric = mode === 'long' ? 'comments' : 'points'
    const expected =
      mode === 'all'
        ? all
        : all
            .filter(
              ({ title }) =>
                (title.replace(/[^\p{L}\p{N}\s]/gu, '').match(/\S+/gu) ?? []).length > 5 ===
                (mode === 'long'),
            )
            .sort((a, b) => b[metric] - a[metric] || a.rank - b.rank)
    const response = page.waitForResponse((res) => res.url().endsWith('?filter=' + mode))
    await page.locator('[data-mode=' + mode + ']').click()
    assert.equal((await response).status(), 200)
    await page.locator('#requested').waitFor()
    const rows = await table()
    await verifyTerminal()
    console.log(mode, rows.length, rows[0])
    assert.deepEqual(rows, expected)
    await page.selectOption('#language', 'es')
    assert.equal(await page.locator('html').getAttribute('lang'), 'es')
    assert.equal(await page.locator('#count').textContent(), rows.length + ' noticias')
    assert.deepEqual(await table(), rows)
    await page.selectOption('#language', 'en')
  }
  assert.equal(requests.length, 4)
  const entries = (await log()).slice(start)
  assert.deepEqual(
    entries.map((entry) => entry.filter),
    ['long', 'short', 'all'],
  )
  assert.ok(entries.every((entry) => Number.isFinite(Date.parse(entry.timestamp))))
  await page.setViewportSize({ width: 375, height: 812 })
  await page.selectOption('#language', 'es')
  await page.click('#terminal')
  await page.click('#close')
  await page.click('#menu')
  assert.ok(await page.locator('nav').isVisible())
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.reload()
  await page.locator('tbody tr:nth-child(30)').waitFor()
  assert.equal(await page.locator('html').getAttribute('lang'), 'es')
  assert.deepEqual(errors, [])
  console.log('Browser, language, log and network checks passed')
} finally {
  console.log('Errors:', errors)
  await browser.close()
  await pool.end()
}
