describe('Over The Horizon IQ Radar', () => {
  it('shows sourced platform and Business Plugins spotlight cards outside the radar', () => {
    cy.visit(`${Cypress.env('host')}?radar=horizon`)
    cy.contains('.horizon-spotlight h2', 'In the spotlight').should('be.visible')
    cy.contains('.horizon-spotlight__card', 'Microsoft IQ').within(() => {
      cy.get('.horizon-status').should('have.text', 'Generally available')
      cy.contains('a', 'Explore Microsoft IQ').should(
        'have.attr',
        'href',
        'https://www.microsoft.com/en-ca/ai/microsoft-iq',
      )
    })
    cy.contains('.horizon-spotlight__card', 'Business Plugins').within(() => {
      cy.get('.horizon-status').should('contain.text', 'Preview').and('contain.text', 'Limited access')
      cy.root().should('contain.text', 'not guaranteed')
      cy.contains('a', 'Request early access').should(
        'have.attr',
        'href',
        'https://go.microsoft.com/fwlink/?LinkId=2388524',
      )
    })
    cy.get('#radar .horizon-spotlight').should('not.exist')
    cy.get('.horizon-feature-count').invoke('text').then(Number).should('be.greaterThan', 0)
    cy.visit(`${Cypress.env('host')}?radar=connectivity`)
    cy.get('.horizon-spotlight').should('not.exist')
    cy.get('.horizon-collection-link').should('be.visible')
  })

  it('uses larger quadrant names without clipping their links', () => {
    cy.viewport(1440, 1000)
    cy.visit(`${Cypress.env('host')}?radar=horizon`)
    cy.get('#radar-plot .quadrant-name-group').should('have.length', 4)
    cy.get('#radar-plot .quadrant-name-group').each(($group) => {
      const text = $group[0].querySelector('text')
      cy.wrap(text).should('have.css', 'font-size', '28px')
      const bounds = $group[0].getBoundingClientRect()
      const plot = $group[0].closest('svg').getBoundingClientRect()
      if (bounds.left < plot.left || bounds.right > plot.right) throw new Error('Quadrant name link is clipped')
    })
    cy.get('[data-quadrant-name="Work IQ"]').click()
    cy.get('.iq-nav button[aria-pressed=true]').should('have.text', 'Work IQ')
  })

  it('uses the context stack to filter and focus the radar, including browser history', () => {
    cy.viewport(1440, 1000)
    cy.visit(`${Cypress.env('host')}?radar=horizon`)
    cy.contains('.horizon-iq-link', 'Web IQ').click()
    cy.get('#iq-radar-explorer').should('be.focused')
    cy.get('.iq-nav button[aria-pressed=true]').should('have.text', 'Web IQ')
    cy.location('hash').should('include', 'iq=Web+IQ')
    cy.contains('.blip-list button', 'Web IQ Commerce').click()
    cy.get('#iq-route-title').should('have.text', 'Web IQ Commerce')
    cy.go('back')
    cy.get('.iq-route-panel').should('not.be.visible')
    cy.get('.iq-nav button[aria-pressed=true]').should('have.text', 'Web IQ')
    cy.go('back')
    cy.get('.iq-nav button[aria-pressed=true]').should('have.text', 'All IQs')
  })

  it('uses the compact Horizon hierarchy and typography as the reference for all three views', () => {
    cy.viewport(1440, 1000)
    cy.visit(`${Cypress.env('host')}?radar=horizon`)
    const reference = {}
    cy.get('#horizon-context-title').then(($title) => {
      const style = $title[0].ownerDocument.defaultView.getComputedStyle($title[0])
      for (const property of ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing']) {
        reference[property] = style[property]
      }
      reference.left = $title[0].getBoundingClientRect().left
    })
    cy.get('.horizon-iq-link').should('have.length', 4)
    cy.get('.horizon-kicker').then(($kicker) => {
      reference.top = $kicker[0].getBoundingClientRect().top
    })
    cy.get('.horizon-hero').should(($hero) => {
      if ($hero[0].getBoundingClientRect().height > 360) throw new Error('Horizon introduction is not compact')
    })
    cy.get('#auto-complete').should(($search) => {
      if ($search[0].getBoundingClientRect().top > 900)
        throw new Error('Feature search is buried below the introduction')
    })
    for (const view of ['map', 'spectrum']) {
      cy.get(`.iq-page-nav a[data-view="${view}"]`).click()
      cy.get('.iq-radar-context').should('not.be.visible')
      cy.get('.connectivity-infographic__intro').should('not.exist')
      cy.get(`#connectivity-panel-${view} iframe`).should(($frame) => {
        const doc = $frame[0].contentDocument
        const title = doc.querySelector('h1')
        if (!title) throw new Error('Connectivity introduction did not load')
        const style = doc.defaultView.getComputedStyle(title)
        for (const property of ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing']) {
          if (style[property] !== reference[property]) throw new Error(`Heading ${property} differs from Horizon`)
        }
        const left = $frame[0].getBoundingClientRect().left + title.getBoundingClientRect().left
        if (Math.abs(left - reference.left) > 1) throw new Error('Connectivity content does not align with Horizon')
        const kicker = doc.querySelector('.header .eyebrow, .hero .eyebrow')
        const top = $frame[0].getBoundingClientRect().top + kicker.getBoundingClientRect().top
        if (Math.abs(top - reference.top) > 1) throw new Error('Connectivity introduction spacing differs from Horizon')
      })
    }
    cy.viewport(390, 844)
    cy.get('.iq-page-nav a').should(($links) => {
      const positions = [...$links].map((link) => link.getBoundingClientRect().top)
      if (Math.max(...positions) - Math.min(...positions) > 1) {
        throw new Error('The three page choices do not share one row on mobile')
      }
    })
  })

  it('uses Horizon as the landing view and keeps Microsoft IQ context accurate', () => {
    cy.visit(`${Cypress.env('host')}?radar=horizon`)
    cy.get('.hero-banner__eyebrow').should('be.visible').and('have.text', 'Looking beyond the line of sight')
    cy.get('.hero-banner__title-text').should('have.text', 'Over The Horizon IQ Radar')
    cy.get('.horizon-context').should('not.contain.text', 'not a fifth sector')
    cy.get('.horizon-context').should('not.contain.text', 'Select a feature for its scope and sources')
    cy.visit(Cypress.env('host'))
    cy.get('.hero-banner__eyebrow').should('be.visible')
    cy.get('.hero-banner__title-text').should('have.text', 'Over The Horizon IQ Radar')
    cy.get('.iq-page-nav a[data-page="horizon"]').should('have.attr', 'aria-current', 'page')
    cy.get('.hero-banner > .iq-page-nav').should('have.length', 1).and('be.visible')
    cy.get('.iq-page-nav a').then(($links) => {
      const names = [...$links].map((link) => link.textContent.trim()).join('|')
      if (names !== 'Over The Horizon|Connection map|Build spectrum') throw new Error(`Unexpected pages: ${names}`)
    })
    cy.get('.horizon-actions, .iq-view-switcher, .connectivity-tabs, [role="tablist"]').should('not.exist')
  })

  it('keeps old IQ Radar deep links resolvable without putting the legacy radar in navigation', () => {
    const route = encodeURIComponent('Work IQ/Microsoft 365 Copilot context')
    cy.visit(`${Cypress.env('host')}/#route=${route}`)
    cy.title().should('eq', 'IQ Radar')
    cy.get('#iq-route-title').should('have.text', 'Microsoft 365 Copilot context')
    cy.get('.iq-page-nav').should('not.be.visible')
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
    cy.get('.iq-page-nav a[data-view="map"]').click()
    cy.title().should('eq', 'IQ Connectivity')
    cy.get('#connectivity-infographic').should('be.visible')
    cy.get('.iq-page-nav [aria-current="page"]').should('have.text', 'Connection map')
    cy.get('#connectivity-panel-map iframe').should('have.attr', 'src').and('include', 'iq-connectivity/iq-map.html')
    cy.get('.iq-page-nav a[data-page="horizon"]').click()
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

  it('embeds both Connectivity views with lazy loading, history, and internal-frame navigation', () => {
    cy.viewport(1440, 1000)
    cy.visit(`${Cypress.env('host')}?radar=connectivity`)
    cy.get('#connectivity-panel-map iframe')
      .its('0.contentDocument.body')
      .should('not.be.empty')
      .then(cy.wrap)
      .should('contain.text', 'Where each IQ connects')
    cy.get('#connectivity-panel-spectrum iframe').should('not.have.attr', 'src')
    cy.get('.iq-page-nav a[data-view="spectrum"]').click()
    cy.location('search').should('include', 'view=spectrum')
    cy.get('#connectivity-panel-map').should('not.be.visible')
    cy.get('#connectivity-panel-spectrum iframe')
      .its('0.contentDocument.body')
      .should('not.be.empty')
      .then(cy.wrap)
      .should('contain.text', 'Decision factors')
    cy.go('back')
    cy.get('.iq-page-nav [aria-current="page"]').should('have.length', 1).and('have.text', 'Connection map')
    cy.get('#connectivity-panel-map').should('be.visible')
    cy.go('forward')
    cy.get('.iq-page-nav [aria-current="page"]').should('have.text', 'Build spectrum')
    cy.get('#connectivity-panel-spectrum iframe')
      .its('0.contentDocument.body')
      .then(cy.wrap)
      .find('a.back')
      .should('not.be.visible')
      .then(($link) => $link[0].click())
    cy.get('.iq-page-nav [aria-current="page"]').should('have.text', 'Connection map').and('be.focused')
    cy.location('pathname').should('not.include', 'iq-map.html')
    cy.visit(`${Cypress.env('host')}?radar=connectivity&view=spectrum`)
    cy.get('.iq-page-nav [aria-current="page"]').should('have.text', 'Build spectrum')
    cy.get('#connectivity-panel-map iframe').should('not.have.attr', 'src')
  })

  it('supports feature navigation on mobile without horizontal overflow', () => {
    cy.viewport(390, 844)
    cy.visit(`${Cypress.env('host')}?radar=horizon`)
    cy.get('.iq-page-nav a').each(($link) => cy.wrap($link).should('be.visible'))
    cy.contains('.all-quadrants-mobile button', 'Web IQ').click()
    cy.contains('.blip-list button', 'Web IQ Commerce').click()
    cy.get('#iq-route-title').should('be.visible').and('have.text', 'Web IQ Commerce')
    cy.document().should((doc) => {
      if (doc.documentElement.scrollWidth > doc.defaultView.innerWidth) throw new Error('Horizontal overflow')
    })
  })
})
