import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const payload = (filter: string, stories: import('../api/models/Story.d.ts').Story[]) => ({
  timestamp: '2026-12-13T17:22:43.321Z',
  filter,
  stories,
})
const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const status of [502, 200]) {
    const page = await browser.newPage()
    let calls = 0
    await page.route('**/api/news?*', (route) => {
      calls++
      if (calls > 1)
        return route.fulfill({
          json: payload('all', [{ rank: 1, title: 'Recovered', points: 1, comments: 0 }]),
        })
      return route.fulfill({
        status,
        json:
          status === 502
            ? { error: 'news_unavailable', detail: 'http://private.example:8080' }
            : payload('all', []),
      })
    })
    await page.goto('http://127.0.0.1:5173/')
    await page.waitForFunction(() =>
      document.querySelector('.exchange b')?.textContent.startsWith('HTTP'),
    )
    const count = page.locator('#count')
    assert.ok(await page.locator('#download').isDisabled())
    console.log(status, await count.innerText())
    assert.equal(
      await count.innerText(),
      status === 502 ? 'Could not load stories. Select a query to retry.' : '0 stories',
    )
    await page.selectOption('#language', 'es')
    console.log(status, await count.innerText())
    assert.equal(
      await count.innerText(),
      status === 502
        ? 'No se pudieron cargar las noticias. Elige una consulta para reintentar.'
        : '0 noticias',
    )
    assert.equal(await page.locator('tbody tr').count(), 0)
    assert.equal(await page.locator('th').count(), 4)
    await page.click('#terminal')
    const terminal = await page.locator('#inspector').innerText()
    assert.ok(terminal.includes('HTTP ' + status))
    assert.doesNotMatch(terminal, /https?:|private.example|8080|localhost|127\.0\.0\.1/)
    await page.click('#close')
    assert.equal(calls, 1)
    await page.click('[data-mode=all]')
    await page.getByRole('cell', { name: 'Recovered' }).waitFor()
    assert.equal(calls, 2)
    console.log('Retry passed')
    await page.close()
  }
  const page = await browser.newPage()
  const releases: Record<string, () => void> = {}
  await page.route('**/api/news?*', async (route) => {
    const mode = new URL(route.request().url()).searchParams.get('filter')!
    if (mode !== 'all')
      await new Promise<void>((resolve) => {
        releases[mode] = resolve
      })
    await route.fulfill({
      json: payload(mode, [{ rank: 1, title: mode + ' result', points: 1, comments: 0 }]),
    })
  })
  await page.goto('http://127.0.0.1:5173/')
  await page.locator('tbody tr').waitFor()
  await page.click('#terminal')
  for (const mode of ['long', 'short']) {
    await page.click('[data-mode=' + mode + ']')
    assert.equal(await page.locator('tbody tr').count(), 1)
    assert.equal(await page.locator('tbody td:nth-child(2)').innerText(), 'all result')
    assert.equal(await page.locator('.exchange').count(), 1)
    assert.equal(
      await page.locator('.exchange code').innerText(),
      "curl -X GET '/api/news?filter=" + mode + "'",
    )
    assert.equal(await page.locator('.exchange pre').innerText(), 'Waiting for response…')
  }
  releases.short()
  await page.getByRole('cell', { name: 'short result' }).waitFor()
  const done = page.waitForResponse((res) => res.url().endsWith('filter=long'))
  releases.long()
  await (await done).finished()
  await page.waitForLoadState('networkidle')
  assert.ok((await page.locator('tbody').innerText()).includes('short result'))
  assert.ok((await page.locator('#inspector').innerText()).includes('short result'))
  assert.equal(await page.locator('.exchange').count(), 1)
  console.log('Clearing and out-of-order responses passed')
} finally {
  await browser.close()
}
