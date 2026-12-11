function initIqTheme(win) {
  const doc = win.document
  const key = 'iq-radar-theme'
  const media = win.matchMedia('(prefers-color-scheme: dark)')
  const valid = (value) => ['light', 'dark', 'system'].includes(value)
  let saved
  try {
    saved = win.localStorage.getItem(key)
  } catch (error) {
    win.console.warn('IQ theme preference could not be read.', error)
  }
  const requested = new URLSearchParams(win.location.search).get('clawpilotTheme')
  let preference = valid(requested) ? requested : valid(saved) ? saved : 'system'
  const embedded = win.frameElement?.classList.contains('connectivity-frame') === true
  if (embedded) doc.documentElement.dataset.embedded = 'true'

  const frames = () => [...doc.querySelectorAll('iframe')].map((frame) => frame.contentWindow).filter(Boolean)
  const message = () => ({ type: 'iq-theme-sync', preference })
  const render = () => {
    const theme = preference === 'system' ? (media.matches ? 'dark' : 'light') : preference
    doc.documentElement.dataset.theme = theme
    doc.querySelectorAll('.mode-toggle').forEach((button) => {
      button.setAttribute('aria-pressed', String(theme === 'dark'))
      button.title = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
    })
    doc.querySelectorAll('a[href]').forEach((link) => {
      const target = new URL(link.getAttribute('href'), win.location.href)
      if (target.origin !== win.location.origin || !/\/(iq-map|effort-spectrum)\.html$/.test(target.pathname)) return
      if (preference === 'system') target.searchParams.delete('clawpilotTheme')
      else target.searchParams.set('clawpilotTheme', preference)
      link.href = target.href
    })
    win.dispatchEvent(new win.CustomEvent('iq-theme-mode', { detail: theme }))
    frames().forEach((frame) => frame.postMessage(message(), win.location.origin))
  }
  const choose = (value) => {
    preference = value
    const url = new URL(win.location.href)
    if (url.searchParams.has('clawpilotTheme') || doc.body.matches('.iq-connectivity-document')) {
      if (value === 'system') url.searchParams.delete('clawpilotTheme')
      else url.searchParams.set('clawpilotTheme', value)
      win.history.replaceState(win.history.state, '', url)
    }
    try {
      if (value === 'system') win.localStorage.removeItem(key)
      else win.localStorage.setItem(key, value)
    } catch (error) {
      win.console.warn('IQ theme preference could not be saved.', error)
    }
    render()
    if (embedded) win.parent.postMessage(message(), win.location.origin)
  }
  const onMediaChange = () => {
    if (preference === 'system') render()
  }
  const onStorage = (event) => {
    if (event.storageArea !== win.localStorage || (event.key !== key && event.key !== null)) return
    preference = valid(event.newValue) ? event.newValue : 'system'
    render()
  }
  const onMessage = (event) => {
    if (event.origin !== win.location.origin || (event.source !== win.parent && !frames().includes(event.source))) {
      return
    }
    if (event.data?.type === 'iq-theme-request') {
      event.source.postMessage(message(), win.location.origin)
    } else if (event.data?.type === 'iq-theme-sync' && valid(event.data.preference)) {
      preference = event.data.preference
      render()
    }
  }
  const onFrameLoad = (event) => {
    if (event.target.tagName === 'IFRAME') event.target.contentWindow.postMessage(message(), win.location.origin)
  }
  const onToggle = () => choose(doc.documentElement.dataset.theme === 'dark' ? 'light' : 'dark')
  const initializeControls = () => {
    doc.querySelectorAll('.mode-toggle').forEach((button) => {
      button.hidden = embedded
      button.addEventListener('click', onToggle)
    })
    render()
  }

  render()
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', initializeControls, { once: true })
  else initializeControls()
  media.addEventListener('change', onMediaChange)
  win.addEventListener('storage', onStorage)
  win.addEventListener('message', onMessage)
  doc.addEventListener('load', onFrameLoad, true)
  if (embedded) win.parent.postMessage({ type: 'iq-theme-request' }, win.location.origin)

  return () => {
    doc.removeEventListener('DOMContentLoaded', initializeControls)
    media.removeEventListener('change', onMediaChange)
    win.removeEventListener('storage', onStorage)
    win.removeEventListener('message', onMessage)
    doc.removeEventListener('load', onFrameLoad, true)
    doc.querySelectorAll('.mode-toggle').forEach((button) => button.removeEventListener('click', onToggle))
  }
}

if (typeof module !== 'undefined' && module.exports) module.exports = { initIqTheme }
else initIqTheme(window)
