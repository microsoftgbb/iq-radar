describe('Over The Horizon IQ Radar', () => {
  it('uses Horizon as the landing view and keeps Microsoft IQ context accurate', () => {
    cy.visit(`${Cypress.env('host')}?radar=horizon`)
    cy.get('.hero-banner__eyebrow').should('be.visible').and('have.text', 'Looking beyond the line of sight')
    cy.get('.hero-banner__title-text').should('have.text', 'Over The Horizon IQ Radar')
    cy.get('.horizon-context').should('not.contain.text', 'not a fifth sector')
    cy.get('.horizon-context').should('not.contain.text', 'Select a feature for its scope and sources')
    cy.visit(Cypress.env('host'))
    cy.get('.hero-banner__eyebrow').should('be.visible')
    cy.get('.hero-banner__title-text').should('have.text', 'Over The Horizon IQ Radar')
    cy.contains('.horizon-context .iq-view-switcher a', 'Over The Horizon').should('have.attr', 'aria-current', 'page')
  })

  it('keeps old IQ Radar deep links resolvable without putting the legacy radar in navigation', () => {
    const route = encodeURIComponent('Work IQ/Microsoft 365 Copilot context')
    cy.visit(`${Cypress.env('host')}/#route=${route}`)
    cy.title().should('eq', 'IQ Radar')
    cy.get('#iq-route-title').should('have.text', 'Microsoft 365 Copilot context')
    cy.get('.iq-view-switcher').should('not.be.visible')
    cy.visit(Cypress.env('host'))
    cy.get('.hero-banner__title-text').should('have.text', 'Over The Horizon IQ Radar')
  })

  it('matches each availability legend color to its radar ring', () => {
    cy.visit(`${Cypress.env('host')}?radar=horizon`)
    cy.get('.horizon-ring-key li')
      .should('have.length', 5)
      .each(($item, index) => {
        cy.get(`#radar-plot .ring-arc-${index}`)
          .first()
          .then(($ring) => {
            const view = $item[0].ownerDocument.defaultView
            const bounds = $ring[0].getBBox()
            if (bounds.width <= 0 || bounds.height <= 0) throw new Error('Radar ring has no area')
            cy.wrap($item).should('have.css', 'background-color', view.getComputedStyle($ring[0]).fill)
            cy.wrap($item).should('not.have.css', 'border-left-color', 'rgb(208, 215, 222)')
          })
      })
  })

  it('shows unspecified previews in their own ring', () => {
    cy.viewport(1440, 1000)
    cy.visit(`${Cypress.env('host')}?radar=horizon`)
    cy.get('.horizon-ring-key__preview').should('contain.text', 'Type not specified')
    cy.contains('.iq-nav button', 'Fabric IQ').click()
    cy.contains('.blip-list button', 'Fabric IQ ontology').click()
    cy.get('.iq-route-meta').should('have.text', 'Fabric IQ / Preview')
    cy.get('.iq-route-content').should('contain.text', 'without specifying its preview type')
  })

  it('distinguishes Announced from Public Preview', () => {
    cy.visit(`${Cypress.env('host')}?radar=horizon`)
    cy.get('.horizon-ring-key__public').then(($public) => {
      cy.get('.horizon-ring-key__announced').then(($announced) => {
        const view = $public[0].ownerDocument.defaultView
        const channels = (node) => view.getComputedStyle(node).backgroundColor.match(/\d+/g).map(Number)
        const publicColor = channels($public[0])
        const announcedColor = channels($announced[0])
        const distance = Math.hypot(...publicColor.map((channel, index) => channel - announcedColor[index]))
        if (distance < 30) throw new Error('Public Preview and Announced are too similar')
      })
    })
  })

  it('centers the radar and reveals feature details below it without resizing', () => {
    cy.viewport(1440, 1000)
    cy.visit(`${Cypress.env('host')}?radar=horizon`)
    cy.get('.iq-map__hint').should('be.visible').and('contain.text', 'Select a dot or feature name')
    cy.get('.iq-route-panel').should('not.be.visible')
    cy.get('.iq-map').should(($map) => {
      const map = $map[0].getBoundingClientRect()
      const radar = $map[0].parentElement.getBoundingClientRect()
      if (map.width !== Math.min(radar.width, 920)) throw new Error('Radar is not using the responsive width')
      if (Math.abs(map.left + map.width / 2 - (radar.left + radar.width / 2)) > 1) {
        throw new Error('Radar is not centered')
      }
    })
    cy.get('#radar-plot').invoke('width').as('mapWidth')
    cy.get('.blip-link[aria-label*="Web IQ Commerce"]').click()
    cy.get('#iq-route-title').should('be.visible').and('be.focused').and('have.text', 'Web IQ Commerce')
    cy.get('.iq-route-permalink').should('be.visible')
    cy.get('@mapWidth').then((width) => cy.get('#radar-plot').invoke('width').should('eq', width))
    cy.document().then((doc) => {
      const map = doc.querySelector('.iq-map').getBoundingClientRect()
      const panel = doc.querySelector('.iq-route-panel').getBoundingClientRect()
      if (panel.top < map.bottom) throw new Error('Feature details should appear below the radar')
    })
    cy.get('#iq-route-title').type('{esc}')
    cy.get('.iq-route-panel').should('not.be.visible')
    cy.get('.blip-link[aria-label*="Web IQ Commerce"]').should('be.focused')
    cy.go('back')
    cy.get('#iq-route-title').should('be.visible').and('have.text', 'Web IQ Commerce')
    cy.go('forward')
    cy.get('.iq-route-panel').should('not.be.visible')
    cy.viewport(950, 1000)
    cy.get('.iq-map').should(($map) => {
      const map = $map[0].getBoundingClientRect()
      const radar = $map[0].parentElement.getBoundingClientRect()
      if (Math.abs(map.width - Math.min(radar.width, 920)) > 1) throw new Error('Radar does not fit the viewport')
    })
  })

  it('links Horizon and the IQ Connectivity map, keeping feature evidence on Horizon', () => {
    cy.viewport(1440, 1000)
    cy.visit(Cypress.env('host'))
    cy.contains('.horizon-context .iq-view-switcher a', 'IQ Connectivity').click()
    cy.title().should('eq', 'IQ Connectivity')
    cy.get('#connectivity-infographic').should('be.visible')
    cy.get('.connectivity-tabs [role="tab"]').then(($tabs) => {
      const names = [...$tabs].map((tab) => tab.textContent.trim())
      if (names.join('|') !== 'Connection map|Build spectrum') throw new Error(`Unexpected tabs: ${names}`)
    })
    cy.get('#connectivity-tab-map').should('have.attr', 'aria-selected', 'true')
    cy.get('#connectivity-panel-map iframe').should('have.attr', 'src').and('include', 'iq-connectivity/iq-map.html')
    cy.contains('.iq-radar-context:not(.horizon-context) .iq-view-switcher a', 'Over The Horizon').click()
    cy.title().should('eq', 'Over The Horizon IQ Radar')
    cy.get('#auto-complete').should('be.visible').and('have.attr', 'aria-label', 'Find a feature')
    cy.get('.horizon-ring-key').should('be.visible').and('contain.text', 'Private Preview')
    cy.contains('summary', 'Research notes: not plotted').should('not.exist')
    cy.contains('.iq-nav button', 'Web IQ').click()
    cy.contains('.blip-list button', 'Web IQ Auto Advanced')
      .should('be.visible')
      .parent()
      .should('have.attr', 'data-group-id')
    cy.document().then((doc) => {
      if (!doc.getElementById('blip-link-second-generally-available-(ga)-group-existing-blips')) {
        throw new Error('Expected the grouped GA marker to exist')
      }
    })
    cy.contains('.blip-list button', 'Web IQ Commerce').click()
    cy.get('#iq-route-title').should('have.text', 'Web IQ Commerce')
    cy.get('.iq-route-meta').should('contain.text', 'Private Preview')
    cy.location('hash').should('include', 'web-iq-commerce')
    cy.reload()
    cy.get('#iq-route-title').should('have.text', 'Web IQ Commerce')
    cy.get('.iq-route-content').should('contain.text', 'Sources')
  })

  it('embeds the IQ connection map and build spectrum and switches tabs from inside the frames', () => {
    cy.viewport(1440, 1000)
    cy.visit(`${Cypress.env('host')}?radar=connectivity`)
    cy.get('#connectivity-panel-map iframe')
      .its('0.contentDocument.body')
      .should('not.be.empty')
      .then(cy.wrap)
      .should('contain.text', 'Where each IQ connects')
    cy.get('#connectivity-panel-spectrum iframe').should('not.have.attr', 'src')
    cy.get('#connectivity-tab-spectrum').click()
    cy.location('search').should('include', 'view=spectrum')
    cy.get('#connectivity-panel-map').should('not.be.visible')
    cy.get('#connectivity-panel-spectrum iframe')
      .its('0.contentDocument.body')
      .should('not.be.empty')
      .then(cy.wrap)
      .should('contain.text', 'Decision factors')
    cy.get('#connectivity-panel-spectrum iframe').its('0.contentDocument.body').then(cy.wrap).find('a.back').click()
    cy.get('#connectivity-tab-map').should('have.attr', 'aria-selected', 'true')
    cy.location('pathname').should('not.include', 'iq-map.html')
    cy.visit(`${Cypress.env('host')}?radar=connectivity&view=spectrum`)
    cy.get('#connectivity-tab-spectrum').should('have.attr', 'aria-selected', 'true')
    cy.get('#connectivity-panel-map iframe').should('not.have.attr', 'src')
  })

  it('supports feature navigation on mobile without horizontal overflow', () => {
    cy.viewport(390, 844)
    cy.visit(`${Cypress.env('host')}?radar=horizon`)
    cy.contains('.all-quadrants-mobile button', 'Web IQ').click()
    cy.contains('.blip-list button', 'Web IQ Commerce').click()
    cy.get('#iq-route-title').should('be.visible').and('have.text', 'Web IQ Commerce')
    cy.document().should((doc) => {
      if (doc.documentElement.scrollWidth > doc.defaultView.innerWidth) throw new Error('Horizontal overflow')
    })
  })
})
