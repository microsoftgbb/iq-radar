const { initIqTheme } = require('../src/static/iq-connectivity/theme')

describe('IQ collection theme', () => {
  let media
  let dispose
  const selectedTheme = () => document.documentElement.dataset.theme

  beforeEach(() => {
    dispose = () => {}
    window.history.replaceState(null, '', '/?radar=connectivity')
    window.localStorage.clear()
    document.body.className = 'connectivity-page'
    document.body.innerHTML = `
      <button class="mode-toggle iq-theme-toggle" data-iq-theme aria-label="Dark mode" aria-pressed="false">
        <svg class="moon" aria-hidden="true"></svg><svg class="sun" aria-hidden="true"></svg>
      </button>`
    media = new window.EventTarget()
    media.matches = true
    window.matchMedia = jest.fn(() => media)
  })

  afterEach(() => {
    dispose()
    window.localStorage.clear()
    document.body.className = ''
    delete document.documentElement.dataset.embedded
  })

  const start = () => {
    dispose = initIqTheme(window)
    document.dispatchEvent(new Event('DOMContentLoaded'))
  }
  const toggle = () => document.querySelector('[data-iq-theme]').click()
  const restoreSystem = () =>
    window.dispatchEvent(
      new MessageEvent('message', {
        origin: window.location.origin,
        source: window.parent,
        data: { type: 'iq-theme-sync', preference: 'system' },
      }),
    )
  const systemTheme = (dark) => {
    media.matches = dark
    media.dispatchEvent(new Event('change'))
  }

  it('follows system changes until overridden and allows returning to system mode', () => {
    start()
    expect(selectedTheme()).toBe('dark')
    expect(document.querySelector('[data-iq-theme]').hidden).toBe(false)
    systemTheme(false)
    expect(selectedTheme()).toBe('light')
    toggle()
    systemTheme(true)
    systemTheme(false)
    expect(selectedTheme()).toBe('dark')
    window.localStorage.removeItem('iq-radar-theme')
    restoreSystem()
    expect(selectedTheme()).toBe('light')
    expect(window.localStorage.getItem('iq-radar-theme')).toBeNull()
    systemTheme(true)
    expect(selectedTheme()).toBe('dark')
  })

  it('remembers explicit choices and keeps standalone toggle state consistent', () => {
    start()
    toggle()
    expect(selectedTheme()).toBe('light')
    expect(window.localStorage.getItem('iq-radar-theme')).toBe('light')
    expect(document.querySelector('.mode-toggle').getAttribute('aria-pressed')).toBe('false')
    expect(document.querySelector('.mode-toggle').getAttribute('aria-label')).toBe('Dark mode')
    dispose()
    start()
    expect(selectedTheme()).toBe('light')
    expect(document.querySelector('.mode-toggle').title).toBe('Switch to dark mode')
  })

  it('synchronizes known same-origin frames without accepting unrelated messages', () => {
    document.body.insertAdjacentHTML('beforeend', '<iframe></iframe>')
    start()
    const frame = document.querySelector('iframe').contentWindow
    const send = (origin, preference) =>
      window.dispatchEvent(
        new MessageEvent('message', {
          origin,
          source: frame,
          data: { type: 'iq-theme-sync', preference },
        }),
      )
    send('https://unrelated.example', 'light')
    expect(selectedTheme()).toBe('dark')
    send(window.location.origin, 'invalid')
    expect(selectedTheme()).toBe('dark')
    send(window.location.origin, 'light')
    expect(selectedTheme()).toBe('light')
    expect(document.querySelector('[data-iq-theme]').getAttribute('aria-pressed')).toBe('false')
    window.dispatchEvent(
      new MessageEvent('message', {
        origin: window.location.origin,
        source: null,
        data: { type: 'iq-theme-sync', preference: 'dark' },
      }),
    )
    expect(selectedTheme()).toBe('light')
  })

  it('preserves explicit theme links and ignores invalid URL preferences', () => {
    window.history.replaceState(null, '', '/iq-connectivity/iq-map.html?clawpilotTheme=light')
    document.body.insertAdjacentHTML('beforeend', '<a href="effort-spectrum.html">Spectrum</a>')
    start()
    expect(selectedTheme()).toBe('light')
    expect(new URL(document.querySelector('a').href).searchParams.get('clawpilotTheme')).toBe('light')
    restoreSystem()
    expect(new URL(document.querySelector('a').href).searchParams.has('clawpilotTheme')).toBe(false)
    dispose()
    window.history.replaceState(null, '', '/?clawpilotTheme=invalid')
    start()
    expect(selectedTheme()).toBe('dark')
  })

  it('keeps the single button available on every outer page', () => {
    document.body.className = ''
    start()
    expect(document.querySelectorAll('[data-iq-theme]')).toHaveLength(1)
    expect(document.querySelector('[data-iq-theme]').hidden).toBe(false)
    toggle()
    expect(selectedTheme()).toBe('light')
  })

  it('hides an embedded control and requests the authoritative parent preference', () => {
    document.body.insertAdjacentHTML('beforeend', '<iframe class="connectivity-frame" src="/"></iframe>')
    const child = document.querySelector('iframe').contentWindow
    child.document.write('<html><body><button class="mode-toggle" data-iq-theme>Dark mode</button></body></html>')
    child.matchMedia = jest.fn(() => media)
    const post = jest.spyOn(window, 'postMessage').mockImplementation(() => {})
    const disposeChild = initIqTheme(child)
    child.document.dispatchEvent(new child.Event('DOMContentLoaded'))
    try {
      expect(child.document.documentElement.dataset.embedded).toBe('true')
      expect(child.document.querySelector('[data-iq-theme]').hidden).toBe(true)
      expect(post).toHaveBeenCalledWith({ type: 'iq-theme-request' }, window.location.origin)
      child.dispatchEvent(
        new child.MessageEvent('message', {
          origin: window.location.origin,
          source: window,
          data: { type: 'iq-theme-sync', preference: 'light' },
        }),
      )
      expect(child.document.documentElement.dataset.theme).toBe('light')
      expect(post).toHaveBeenCalledTimes(1)
    } finally {
      disposeChild()
      post.mockRestore()
    }
  })

  it('sends the active preference to both loaded and newly loaded frames', () => {
    document.body.insertAdjacentHTML('beforeend', '<iframe></iframe><iframe></iframe>')
    const frames = [...document.querySelectorAll('iframe')]
    const posts = frames.map((frame) => jest.spyOn(frame.contentWindow, 'postMessage').mockImplementation(() => {}))
    start()
    toggle()
    posts.forEach((post) =>
      expect(post).toHaveBeenLastCalledWith({ type: 'iq-theme-sync', preference: 'light' }, window.location.origin),
    )
    posts[1].mockClear()
    frames[1].dispatchEvent(new Event('load'))
    expect(posts[1]).toHaveBeenCalledWith({ type: 'iq-theme-sync', preference: 'light' }, window.location.origin)
    posts.forEach((post) => post.mockRestore())
  })
})
