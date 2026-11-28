const { renderConnectivityInfographic } = require('../src/graphing/components/connectivityInfographic')

const routes = [
  {
    name: 'Work route',
    ring: 'Built in',
    quadrant: 'Work IQ',
    isNew: 'FALSE',
    description: '<p>Work context.</p>',
  },
  {
    name: 'Web route',
    ring: 'Requires setup',
    quadrant: 'Web IQ',
    isNew: 'FALSE',
    description:
      '<p>Web grounding. <a href="https://learn.microsoft.com/example" target="_blank" rel="noopener noreferrer">Source</a></p><script>bad()</script>',
  },
  {
    name: 'Fabric report route',
    ring: 'Preview',
    quadrant: 'Fabric IQ',
    isNew: 'FALSE',
    description: '<p>Fabric report.</p>',
  },
  {
    name: 'Foundry knowledge route',
    ring: 'Coming later',
    quadrant: 'Foundry IQ',
    isNew: 'FALSE',
    description: '<p>Knowledge retrieval.</p>',
  },
]

function createInfographic() {
  document.body.innerHTML = `
    <section id="connectivity-infographic" hidden>
      <input id="connectivity-search" />
      <select id="connectivity-availability"><option value="">All</option><option>Preview</option></select>
      <p class="connectivity-results__status" role="status"></p>
      <div class="connectivity-results"></div>
      <p class="connectivity-empty" hidden>No results</p>
    </section>`
  renderConnectivityInfographic(routes)
}

describe('IQ Connectivity infographic', () => {
  beforeEach(createInfographic)

  it('shows four peer IQ sectors with route status and sanitized source details', () => {
    const root = document.querySelector('#connectivity-infographic')
    expect(root.hidden).toBe(false)
    expect(
      [...root.querySelectorAll('.connectivity-sector h2')].map((heading) => heading.firstChild.textContent),
    ).toEqual(['Work IQ', 'Web IQ', 'Fabric IQ', 'Foundry IQ'])
    expect(root.querySelectorAll('.connectivity-route')).toHaveLength(4)
    expect(root.querySelector('.connectivity-route__status').textContent).toBe('Built in')
    expect(root.querySelector('script')).toBeNull()
    expect(root.querySelector('.connectivity-route__description a').href).toBe('https://learn.microsoft.com/example')
  })

  it('filters by route text and availability, and reports empty results accessibly', () => {
    const search = document.querySelector('#connectivity-search')
    const availability = document.querySelector('#connectivity-availability')
    const feedback = document.querySelector('.connectivity-results__status')

    search.value = 'Fabric'
    search.dispatchEvent(new Event('input'))
    expect(document.querySelectorAll('.connectivity-route:not([hidden])')).toHaveLength(1)
    expect(feedback.textContent).toBe('1 route shown.')

    search.value = ''
    availability.value = 'Preview'
    availability.dispatchEvent(new Event('change'))
    expect(document.querySelectorAll('.connectivity-route:not([hidden])')).toHaveLength(1)

    search.value = 'no matching route'
    search.dispatchEvent(new Event('input'))
    expect(document.querySelector('.connectivity-empty').hidden).toBe(false)
    expect(feedback.textContent).toBe('0 routes shown.')
  })
})
