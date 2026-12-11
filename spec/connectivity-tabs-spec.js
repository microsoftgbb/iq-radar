const { initConnectivityTabs } = require('../src/graphing/components/connectivityTabs')

function createPage(url = 'http://localhost/?radar=connectivity') {
  window.history.replaceState(null, '', url)
  document.body.innerHTML = `
    <nav class="iq-page-nav" aria-label="Microsoft IQ pages">
      <a href="?radar=horizon" data-page="horizon">Over The Horizon</a>
      <a href="?radar=connectivity" id="nav-map" data-view="map">Connection map</a>
      <a href="?radar=connectivity&view=spectrum" id="nav-spectrum" data-view="spectrum">Build spectrum</a>
    </nav>
    <section id="connectivity-infographic" hidden>
      <div class="connectivity-panel" data-view="map" id="p-map"><iframe data-src="iq-connectivity/iq-map.html"></iframe></div>
      <div class="connectivity-panel" data-view="spectrum" id="p-spectrum" hidden><iframe data-src="iq-connectivity/effort-spectrum.html"></iframe></div>
    </section>`
  initConnectivityTabs()
}

const selectedView = () => document.querySelector('.iq-page-nav [aria-current=page]').dataset.view

describe('IQ Connectivity page navigation', () => {
  it('shows the map by default and loads only that frame', () => {
    createPage()
    expect(document.querySelector('#connectivity-infographic').hidden).toBe(false)
    expect(selectedView()).toBe('map')
    expect(document.querySelector('#p-map').hidden).toBe(false)
    expect(document.querySelector('#p-spectrum').hidden).toBe(true)
    expect(document.querySelector('#p-map iframe').getAttribute('src')).toBe('iq-connectivity/iq-map.html')
    expect(document.querySelector('#p-spectrum iframe').hasAttribute('src')).toBe(false)
  })

  it('switches views through native links, keeps every link keyboard reachable, and loads frames lazily', () => {
    createPage()
    const mapFrame = document.querySelector('#p-map iframe')
    document.querySelector('#nav-spectrum').click()

    expect(selectedView()).toBe('spectrum')
    expect(document.querySelector('#p-map').hidden).toBe(true)
    expect(document.querySelector('#p-spectrum').hidden).toBe(false)
    expect(document.querySelector('#p-spectrum iframe').getAttribute('src')).toBe(
      'iq-connectivity/effort-spectrum.html',
    )
    expect([...document.querySelectorAll('.iq-page-nav a')].every((link) => link.tabIndex === 0)).toBe(true)
    expect(document.querySelectorAll('.iq-page-nav [aria-current=page]')).toHaveLength(1)
    expect(document.querySelector('#nav-map').getAttribute('aria-current')).toBe('false')
    expect(window.location.search).toBe('?radar=connectivity&view=spectrum')

    document.querySelector('#nav-map').click()
    expect(window.location.search).toBe('?radar=connectivity')
    expect(document.querySelector('#p-map iframe')).toBe(mapFrame)
  })

  it('opens the view named in the URL and sends retired or unknown views to the map', () => {
    createPage('http://localhost/?radar=connectivity&view=spectrum')
    expect(selectedView()).toBe('spectrum')
    expect(document.querySelector('#p-map iframe').hasAttribute('src')).toBe(false)
    expect(window.location.search).toBe('?radar=connectivity&view=spectrum')

    createPage('http://localhost/?radar=connectivity&view=routes#top')
    expect(selectedView()).toBe('map')
    expect(window.location.search).toBe('?radar=connectivity')
    expect(window.location.hash).toBe('#top')
  })

  it('preserves native modified link clicks and restores the current page on history navigation', () => {
    createPage()
    const link = document.querySelector('#nav-spectrum')
    const modifiedClick = new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true })
    link.addEventListener(
      'click',
      (event) => {
        expect(event.defaultPrevented).toBe(false)
        event.preventDefault()
      },
      { once: true },
    )
    link.dispatchEvent(modifiedClick)
    expect(selectedView()).toBe('map')
    expect(link.getAttribute('href')).toBe('?radar=connectivity&view=spectrum')
    const pushState = jest.spyOn(window.history, 'pushState')
    link.click()
    expect(pushState).toHaveBeenCalledTimes(1)
    expect(selectedView()).toBe('spectrum')
    window.history.replaceState(null, '', '?radar=connectivity')
    window.dispatchEvent(new PopStateEvent('popstate'))
    expect(selectedView()).toBe('map')
    expect(document.querySelectorAll('.iq-page-nav [aria-current=page]')).toHaveLength(1)
    expect(link.getAttribute('aria-current')).toBe('false')
    expect(document.querySelector('#p-map').hidden).toBe(false)
    expect(document.querySelector('#p-spectrum').hidden).toBe(true)
    pushState.mockRestore()
  })

  it('switches views and focuses the current navigation link from inside a frame', () => {
    createPage()
    const frame = document.querySelector('#p-map iframe')
    const doc = frame.contentDocument
    doc.appendChild(doc.createElement('html')).innerHTML =
      '<body><a id="spectrum" href="effort-spectrum.html?clawpilotTheme=light">Spectrum</a><a id="ext" href="https://learn.microsoft.com/">Docs</a></body>'
    frame.dispatchEvent(new Event('load'))

    const external = doc.querySelector('#ext')
    external.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    expect(external.target).toBe('_blank')
    expect(external.rel).toBe('noopener noreferrer')

    const internal = new MouseEvent('click', { bubbles: true, cancelable: true })
    doc.querySelector('#spectrum').dispatchEvent(internal)
    expect(internal.defaultPrevented).toBe(true)
    expect(selectedView()).toBe('spectrum')
    expect(document.activeElement.id).toBe('nav-spectrum')
  })

  it('fits a loaded same-origin frame to its document height', () => {
    createPage()
    const frame = document.querySelector('#p-map iframe')
    const doc = frame.contentDocument
    doc.appendChild(doc.createElement('html')).innerHTML = '<body>Map</body>'
    jest.spyOn(doc.documentElement, 'getBoundingClientRect').mockReturnValue({ height: 900.5 })
    frame.dispatchEvent(new Event('load'))
    expect(frame.style.height).toBe('901px')
  })
})
