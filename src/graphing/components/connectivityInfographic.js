const InputSanitizer = require('../../util/inputSanitizer')

const iqDescriptions = {
  'Work IQ': 'Workplace context and actions',
  'Web IQ': 'Public web information and grounding',
  'Fabric IQ': 'Business data, analytics, and definitions',
  'Foundry IQ': 'Knowledge bases and retrieval',
}

function renderConnectivityInfographic(routes) {
  const root = document.querySelector('#connectivity-infographic')
  const sanitizer = new InputSanitizer()
  const sanitizedRoutes = routes.map((route) => sanitizer.sanitize(route))
  const search = root.querySelector('#connectivity-search')
  const availability = root.querySelector('#connectivity-availability')
  const results = root.querySelector('.connectivity-results')
  const feedback = root.querySelector('.connectivity-results__status')
  const sectors = new Map()

  sanitizedRoutes.forEach((route) => {
    if (!sectors.has(route.quadrant)) {
      const section = document.createElement('section')
      section.className = 'connectivity-sector'
      section.setAttribute('aria-labelledby', `connectivity-${route.quadrant.replace(/\s+/g, '-').toLowerCase()}`)

      const heading = document.createElement('h2')
      heading.id = `connectivity-${route.quadrant.replace(/\s+/g, '-').toLowerCase()}`
      heading.textContent = route.quadrant
      section.append(heading)

      const description = document.createElement('p')
      description.className = 'connectivity-sector__description'
      description.textContent = iqDescriptions[route.quadrant]
      section.append(description)

      const list = document.createElement('ul')
      list.className = 'connectivity-sector__routes'
      section.append(list)
      results.append(section)
      sectors.set(route.quadrant, { section, list, count: 0 })
    }

    const sector = sectors.get(route.quadrant)
    const listItem = document.createElement('li')
    listItem.className = 'connectivity-route'
    listItem.dataset.availability = route.ring

    const details = document.createElement('details')
    details.className = 'connectivity-route__details'

    const summary = document.createElement('summary')
    summary.className = 'connectivity-route__summary'
    summary.textContent = route.name

    const status = document.createElement('span')
    status.className = 'connectivity-route__status'
    status.textContent = route.ring
    summary.append(status)
    details.append(summary)

    const description = document.createElement('div')
    description.className = 'connectivity-route__description'
    description.innerHTML = route.description
    details.append(description)
    listItem.append(details)
    sector.list.append(listItem)
    sector.count++
  })

  sectors.forEach(({ section, count }) => {
    const countLabel = document.createElement('span')
    countLabel.className = 'connectivity-sector__count'
    countLabel.textContent = `${count} routes`
    section.querySelector('h2').append(countLabel)
  })

  function filterRoutes() {
    const term = search.value.trim().toLocaleLowerCase()
    const selectedAvailability = availability.value
    let visibleCount = 0

    sectors.forEach(({ section, list }) => {
      let sectorCount = 0
      list.querySelectorAll('.connectivity-route').forEach((route) => {
        const matchesTerm = !term || route.textContent.toLocaleLowerCase().includes(term)
        const matchesAvailability = !selectedAvailability || route.dataset.availability === selectedAvailability
        route.hidden = !matchesTerm || !matchesAvailability
        if (!route.hidden) {
          sectorCount++
          visibleCount++
        }
      })
      section.hidden = sectorCount === 0
    })

    feedback.textContent = `${visibleCount} ${visibleCount === 1 ? 'route' : 'routes'} shown.`
    root.querySelector('.connectivity-empty').hidden = visibleCount > 0
  }

  search.addEventListener('input', filterRoutes)
  availability.addEventListener('change', filterRoutes)
  root.hidden = false
  filterRoutes()
}

module.exports = { renderConnectivityInfographic }
