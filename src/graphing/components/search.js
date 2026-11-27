const d3 = require('d3')

const AutoComplete = require('../../util/autoComplete')
const { selectRadarQuadrant, removeScrollListener } = require('../components/quadrants')

function renderSearch(radarHeader, quadrants) {
  const isIqRadar = document.body.classList.contains('iq-radar-page')
  const isHorizon = document.body.classList.contains('horizon-radar-page')
  const searchLabel = isHorizon ? 'Find a feature' : 'Find a connection'
  const searchContainer = radarHeader.append('div').classed('search-container', true)

  if (isIqRadar) {
    searchContainer.append('label').attr('for', 'auto-complete').text(searchLabel)
  }

  const searchInput = searchContainer
    .append('input')
    .classed('search-container__input', true)
    .attr(
      'placeholder',
      isHorizon
        ? 'Try grounding, data agent, retrieval...'
        : isIqRadar
        ? 'Try Copilot, Teams, Claude...'
        : 'Search this radar',
    )
    .attr('aria-label', isIqRadar ? searchLabel : 'Search this radar')
    .attr('type', 'search')
    .attr('id', 'auto-complete')

  const searchFeedback = isIqRadar
    ? searchContainer.append('p').classed('iq-search-feedback', true).attr('role', 'status').attr('aria-live', 'polite')
    : null
  if (searchFeedback) searchInput.on('input', () => searchFeedback.text(''))

  AutoComplete(
    '#auto-complete',
    quadrants,
    function (e, ui) {
      if (isIqRadar) {
        e.preventDefault()
        searchFeedback.text('')
        window.dispatchEvent(
          new CustomEvent('iq-select-route', {
            detail: { id: String(ui.item.blip.id()), trigger: document.querySelector('#auto-complete') },
          }),
        )
        return
      }
      const blipId = ui.item.blip.id()
      const quadrant = ui.item.quadrant

      selectRadarQuadrant(quadrant.order, quadrant.startAngle, quadrant.quadrant.name())
      const blipElement = d3.select(
        `.blip-list__item-container[data-blip-id="${blipId}"] .blip-list__item-container__name`,
      )

      removeScrollListener()
      blipElement.dispatch('search-result-click')

      setTimeout(() => {
        blipElement.node().scrollIntoView({
          behavior: 'smooth',
        })
      }, 1500)
    },
    isIqRadar
      ? (term, count) => {
          if (searchInput.property('value') === term) {
            searchFeedback.text(
              term.trim() && count === 0
                ? `No ${isHorizon ? 'features' : 'connections'} found. Try a different search term.`
                : '',
            )
          }
        }
      : null,
  )
}

module.exports = {
  renderSearch,
}
