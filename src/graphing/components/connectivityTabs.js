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
  const links = [...document.querySelectorAll('.iq-page-nav a')]
  const panels = new Map([...root.querySelectorAll('.connectivity-panel')].map((panel) => [panel.dataset.view, panel]))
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

  function select(view, { focus = false, updateUrl = true, pushHistory = false } = {}) {
    panels.forEach((panel, panelView) => {
      panel.hidden = panelView !== view
    })
    links.forEach((link) => {
      link.setAttribute('aria-current', link.dataset.view === view ? 'page' : 'false')
    })
    const selectedLink = links.find((link) => link.dataset.view === view)
    if (focus) selectedLink.focus()
    loadFrame(view)

    if (updateUrl) {
      const url = new URL(window.location.href)
      if (view === DEFAULT_VIEW) url.searchParams.delete('view')
      else url.searchParams.set('view', view)
      if (url.href !== window.location.href) {
        window.history[pushHistory ? 'pushState' : 'replaceState'](window.history.state, '', url)
      }
    }
  }

  links
    .filter((link) => VIEWS.includes(link.dataset.view))
    .forEach((link) => {
      link.addEventListener('click', (event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        select(link.dataset.view, { pushHistory: true })
      })
    })
  window.addEventListener('popstate', () => select(viewFromSearch(window.location.search), { updateUrl: false }))

  // Retired or unknown views (such as the former `routes` tab) open the map and are dropped from the URL.
  const requestedView = new URLSearchParams(window.location.search).get('view')
  const initialView = viewFromSearch(window.location.search)
  select(initialView, { updateUrl: requestedView !== null && requestedView !== initialView })
  root.hidden = false
}

module.exports = { initConnectivityTabs }
