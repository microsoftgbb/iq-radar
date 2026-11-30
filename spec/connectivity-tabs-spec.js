const { initConnectivityTabs } = require('../src/graphing/components/connectivityTabs')

function createPage(url = 'http://localhost/?radar=connectivity') {
  window.history.replaceState(null, '', url)
  document.body.innerHTML = `
    <section id="connectivity-infographic" hidden>
      <div class="connectivity-tabs" role="tablist">
        <button role="tab" id="t-map" aria-controls="p-map" aria-selected="true" data-view="map">Map</button>
        <button role="tab" id="t-spectrum" aria-controls="p-spectrum" aria-selected="false" tabindex="-1" data-view="spectrum">Spectrum</button>
      </div>
      <div role="tabpanel" id="p-map"><iframe data-src="iq-connectivity/iq-map.html"></iframe></div>
      <div role="tabpanel" id="p-spectrum" hidden><iframe data-src="iq-connectivity/effort-spectrum.html"></iframe></div>
    </section>`
  initConnectivityTabs()
}

const selectedView = () => document.querySelector('[role=tab][aria-selected=true]').dataset.view
const keydown = (key) =>
  document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))

describe('IQ Connectivity tabs', () => {
  it('shows the map by default and loads only that frame', () => {
    createPage()
    expect(document.querySelector('#connectivity-infographic').hidden).toBe(false)
    expect(selectedView()).toBe('map')
    expect(document.querySelector('#p-map').hidden).toBe(false)
    expect(document.querySelector('#p-spectrum').hidden).toBe(true)
    expect(document.querySelector('#p-map iframe').getAttribute('src')).toBe('iq-connectivity/iq-map.html')
    expect(document.querySelector('#p-spectrum iframe').hasAttribute('src')).toBe(false)
  })

  it('switches panels, keeps one tab stop, loads frames lazily, and syncs the URL', () => {
    createPage()
    document.querySelector('#t-spectrum').click()

    expect(selectedView()).toBe('spectrum')
    expect(document.querySelector('#p-map').hidden).toBe(true)
    expect(document.querySelector('#p-spectrum').hidden).toBe(false)
    expect(document.querySelector('#p-spectrum iframe').getAttribute('src')).toBe(
      'iq-connectivity/effort-spectrum.html',
    )
    expect([...document.querySelectorAll('[role=tab]')].filter((tab) => tab.tabIndex === 0)).toHaveLength(1)
    expect(window.location.search).toBe('?radar=connectivity&view=spectrum')

    document.querySelector('#t-map').click()
    expect(window.location.search).toBe('?radar=connectivity')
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

  it('supports arrow, Home, and End keys with wrapping', () => {
    createPage()
    document.querySelector('#t-map').focus()

    keydown('ArrowRight')
    expect(selectedView()).toBe('spectrum')
    expect(document.activeElement.id).toBe('t-spectrum')
    keydown('ArrowRight')
    expect(selectedView()).toBe('map')
    keydown('ArrowLeft')
    expect(selectedView()).toBe('spectrum')
    keydown('Home')
    expect(selectedView()).toBe('map')
    keydown('End')
    expect(selectedView()).toBe('spectrum')
  })

  it('switches tabs when a link inside a frame points at the other embedded page', () => {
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
  })
})
