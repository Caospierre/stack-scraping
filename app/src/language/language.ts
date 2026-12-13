import i18next from 'i18next'
import en from './en.json'
import es from './es.json'

const key = 'stack-scraping.language'

function preferred() {
  try {
    return localStorage.getItem(key) === 'es' ? 'es' : 'en'
  } catch {
    return 'en'
  }
}

export const language = i18next.createInstance()
language.init({
  resources: { en: { translation: en }, es: { translation: es } },
  lng: preferred(),
  fallbackLng: 'en',
  initAsync: false,
  interpolation: { escapeValue: false },
})

export function choose(locale: string) {
  language.changeLanguage(locale)
  try {
    localStorage.setItem(key, locale)
  } catch {
    return
  }
}
