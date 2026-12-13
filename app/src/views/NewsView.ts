import type { Navigate, Filter, Story, TraceDisplay } from '../models/contracts.ts'
import { NewsPresenter } from '../presenters/NewsPresenter.ts'
import { language } from '../language/language.ts'

const $ = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!
const presenter = new NewsPresenter(language)

export function translate() {
  document.documentElement.lang = language.language
  $<HTMLSelectElement>('#language').value = language.language
  for (const el of document.querySelectorAll<HTMLElement>('[data-text]'))
    el.textContent = language.t(el.dataset.text!)
  for (const el of document.querySelectorAll<HTMLElement>('[data-label]'))
    el.setAttribute('aria-label', language.t(el.dataset.label!))
}

export function bind(
  change: Navigate,
  switchLanguage: (locale: string) => void,
  download: () => void,
) {
  $<HTMLButtonElement>('#download').onclick = download
  const dialog = $<HTMLDialogElement>('#inspector')
  const toggle = $('#terminal')
  function close() {
    dialog.close()
    toggle.setAttribute('aria-expanded', 'false')
    toggle.focus()
  }
  toggle.onclick = () => {
    if (dialog.open) return close()
    dialog.show()
    toggle.setAttribute('aria-expanded', 'true')
  }
  $('#close').onclick = close
  document.onkeydown = (event) => {
    if (dialog.open && event.key === 'Escape') close()
  }
  $<HTMLSelectElement>('#language').onchange = () =>
    switchLanguage($<HTMLSelectElement>('#language').value)
  $('#menu').onclick = () => {
    $('#menu').setAttribute('aria-expanded', String($('#index').classList.toggle('open')))
  }
  $('#index').onclick = () => {
    $('#index').classList.remove('open')
    $('#menu').setAttribute('aria-expanded', 'false')
  }
  for (const button of document.querySelectorAll<HTMLElement>('[data-mode]')) {
    button.onclick = () => {
      history.pushState(null, '', '#' + button.dataset.mode)
      change(button.dataset.mode!, false)
    }
  }
  window.onhashchange = () => change(location.hash.slice(1), true)
}

export function highlight(page: string, scroll: boolean) {
  for (const link of document.querySelectorAll<HTMLAnchorElement>('nav a')) {
    link.setAttribute('aria-current', link.hash === '#' + page ? 'location' : 'false')
  }
  if (scroll) {
    const target = presenter.target(page)
    if (!target) window.scrollTo(0, 0)
    else document.getElementById(target)?.scrollIntoView()
  }
}

export function render(mode: Filter, source: string, rows: Story[], message?: string) {
  $('#source').textContent = language.t(source)
  for (const button of document.querySelectorAll<HTMLElement>('[data-mode]')) {
    button.setAttribute('aria-pressed', String(button.dataset.mode === mode))
  }
  const { order, count, cells } = presenter.table(mode, rows, message)
  $<HTMLButtonElement>('#download').disabled = !!message || cells.length === 0
  $('#order').textContent = order
  $('#count').textContent = count
  $('tbody').replaceChildren(
    ...cells.map((values) => {
      const row = document.createElement('tr')
      for (const value of values) row.insertCell().textContent = String(value)
      return row
    }),
  )
  return cells
}

export function showRequest(trace: TraceDisplay, mode: Filter) {
  const timestamp = trace.current.timestamp
  $<HTMLTimeElement>('#requested').hidden = !timestamp
  $<HTMLTimeElement>('#requested').dateTime = timestamp || ''
  $<HTMLTimeElement>('#requested').textContent = presenter.requested(
    timestamp,
    trace.current.filter ?? mode,
  )
  const entry = trace.describe((key) => language.t(key))
  const item = $<HTMLTemplateElement>('#request').content.cloneNode(true) as DocumentFragment
  item.querySelector('code')!.textContent = entry.command
  item.querySelector('span')!.textContent = entry.body
  item.querySelector('b')!.textContent = entry.status
  item.querySelector('pre')!.textContent = entry.output
  $('#requests').replaceChildren(item)
  $('#requests').scrollTop = 0
}
