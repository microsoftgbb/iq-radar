const VIEWS = ['map', 'spectrum']
const DEFAULT_VIEW = VIEWS[0]
const FRAME_VIEWS = { 'iq-map.html': 'map', 'effort-spectrum.html': 'spectrum' }
const MIN_FRAME_HEIGHT = 480

function viewFromSearch(search) {
  const view = new URLSearchParams(search).get('view')
  return VIEWS.includes(view) ? view : DEFAULT_VIEW
}

function readFrameDocument(frame) {
  try {
    return frame.contentDocument && frame.contentDocument.documentElement ? frame.contentDocument : null
  } catch (error) {
    return null
  }
}

function fitFrame(frame) {
  const doc = readFrameDocument(frame)
  if (!doc || frame.closest('[hidden]')) return
  const height = Math.ceil(doc.documentElement.getBoundingClientRect().height)
  if (height > 0) frame.style.height = `${Math.max(height, MIN_FRAME_HEIGHT)}px`
}

function viewForLink(link, doc) {
  let url
  try {
    url = new URL(link.getAttribute('href'), doc.baseURI)
  } catch (error) {
    return null
  }
  if (url.origin !== doc.defaultView.location.origin) return null
  return FRAME_VIEWS[url.pathname.split('/').pop()] || null
}

function initConnectivityTabs() {
  const root = document.querySelector('#connectivity-infographic')
  const tabs = [...root.querySelectorAll('.connectivity-tabs [role="tab"]')]
  const panels = new Map(
    tabs.map((tab) => [tab.dataset.view, root.querySelector(`#${tab.getAttribute('aria-controls')}`)]),
  )
  const frames = new Map()
  panels.forEach((panel, view) => {
    const frame = panel.querySelector('iframe[data-src]')
    if (frame) frames.set(view, frame)
  })

  function watchFrame(frame) {
    const doc = readFrameDocument(frame)
    if (!doc) return

    doc.addEventListener(
      'click',
      (event) => {
        const link = event.target.closest && event.target.closest('a[href]')
        if (!link) return
        const targetView = viewForLink(link, doc)
        if (targetView) {
          event.preventDefault()
          select(targetView, { focus: true })
        } else if (/^https?:/i.test(link.href) && !link.target) {
          link.target = '_blank'
          link.rel = 'noopener noreferrer'
        }
      },
      true,
    )

    const win = doc.defaultView
    if (win && win.ResizeObserver && doc.body) {
      new win.ResizeObserver(() => fitFrame(frame)).observe(doc.body)
    }
    fitFrame(frame)
  }

  function loadFrame(view) {
    const frame = frames.get(view)
    if (!frame) return
    if (!frame.getAttribute('src')) {
      frame.addEventListener('load', () => watchFrame(frame), { once: true })
      frame.setAttribute('src', frame.dataset.src)
    } else {
      fitFrame(frame)
    }
  }

  function select(view, { focus = false, updateUrl = true } = {}) {
    tabs.forEach((tab) => {
      const selected = tab.dataset.view === view
      tab.setAttribute('aria-selected', String(selected))
      tab.tabIndex = selected ? 0 : -1
      panels.get(tab.dataset.view).hidden = !selected
      if (selected && focus) tab.focus()
    })
    loadFrame(view)

    if (updateUrl) {
      const url = new URL(window.location.href)
      if (view === DEFAULT_VIEW) url.searchParams.delete('view')
      else url.searchParams.set('view', view)
      window.history.replaceState(window.history.state, '', url)
    }
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(tab.dataset.view))
    tab.addEventListener('keydown', (event) => {
      const moves = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 }
      if (!(event.key in moves)) return
      event.preventDefault()
      select(tabs[(moves[event.key] + tabs.length) % tabs.length].dataset.view, { focus: true })
    })
  })

  // Retired or unknown views (such as the former `routes` tab) open the map and are dropped from the URL.
  const requestedView = new URLSearchParams(window.location.search).get('view')
  const initialView = viewFromSearch(window.location.search)
  select(initialView, { updateUrl: requestedView !== null && requestedView !== initialView })
  root.hidden = false
}

module.exports = { initConnectivityTabs }
