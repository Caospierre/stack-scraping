import { test, expect, vi, afterEach } from 'vitest'
import en from '../../src/language/en.json'
import es from '../../src/language/es.json'

const instance = vi.hoisted(() => ({ init: vi.fn(), changeLanguage: vi.fn() }))
vi.mock('i18next', () => ({ default: { createInstance: () => instance } }))

afterEach(() => {
  vi.resetModules()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

test.each([
  [null, 'en'],
  ['es', 'es'],
  ['invalid', 'en'],
])('initializes from %s and saves changes', async (stored, expected) => {
  const storage = { getItem: () => stored, setItem: vi.fn() }
  vi.stubGlobal('localStorage', storage)
  const { choose } = await import('../../src/language/language.ts')
  expect(instance.init).toHaveBeenCalledWith(
    expect.objectContaining({ lng: expected, fallbackLng: 'en' }),
  )
  choose('es')
  expect(storage.setItem).toHaveBeenCalledWith('stack-scraping.language', 'es')
  expect(instance.changeLanguage).toHaveBeenCalledWith('es')
})

test('storage restrictions still allow switching', async () => {
  vi.stubGlobal('localStorage', null)
  const { choose } = await import('../../src/language/language.ts')
  expect(instance.init).toHaveBeenCalledWith(expect.objectContaining({ lng: 'en' }))
  choose('es')
  expect(instance.changeLanguage).toHaveBeenCalledWith('es')
})

test('both catalogs provide matching keys', () => {
  expect(Object.keys(en).sort()).toEqual(Object.keys(es).sort())
})
