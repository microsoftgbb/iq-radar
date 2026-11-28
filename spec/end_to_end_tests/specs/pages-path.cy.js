describe('Project-path static hosting', () => {
  it('loads assets and navigates between the two IQ views within the project path', () => {
    const host = Cypress.env('host')
    const pathname = new URL(host).pathname
    cy.visit(host)
    cy.get('.hero-banner__title-text').should('contain.text', 'Over The Horizon IQ Radar')
    cy.get('.radar-legends img').each(($image) => {
      cy.wrap($image).should(($img) => {
        if ($img[0].naturalWidth <= 0) throw new Error('Legend image did not load')
        if (!new URL($img[0].src).pathname.startsWith(`${pathname}images/`)) {
          throw new Error('Legend image is outside the project path')
        }
      })
    })
    cy.get('link[rel="icon"]').then(($icon) => {
      if (new URL($icon[0].href).pathname !== `${pathname}images/iq-radar-favicon.svg`) {
        throw new Error('Favicon is outside the project path')
      }
    })
    cy.contains('.horizon-context .iq-view-switcher a', 'IQ Connectivity').click()
    cy.location('pathname').should('eq', pathname)
    cy.title().should('eq', 'IQ Connectivity')
    cy.get('#connectivity-panel-map iframe').then(($frame) => {
      if (new URL($frame[0].src).pathname !== `${pathname}iq-connectivity/iq-map.html`) {
        throw new Error('Connection map frame is outside the project path')
      }
    })
    cy.get('#connectivity-panel-map iframe').its('0.contentDocument.body').should('not.be.empty')
    cy.get('#connectivity-tab-spectrum').click()
    cy.get('#connectivity-panel-spectrum iframe').then(($frame) => {
      if (new URL($frame[0].src).pathname !== `${pathname}iq-connectivity/effort-spectrum.html`) {
        throw new Error('Build spectrum frame is outside the project path')
      }
    })
    cy.get('#connectivity-tab-routes').click()
    cy.get('.connectivity-sector').should('have.length', 4)
    cy.contains('.iq-radar-context:not(.horizon-context) .iq-view-switcher a', 'Over The Horizon').click()
    cy.location('pathname').should('eq', pathname)
    cy.title().should('eq', 'Over The Horizon IQ Radar')
    cy.get('.horizon-ring-key li').should('have.length', 5)
    cy.contains('.iq-nav button', 'Web IQ').click()
    cy.contains('.blip-list button', 'Web IQ Commerce').click()
    cy.get('#iq-route-title').should('have.text', 'Web IQ Commerce')
    cy.reload()
    cy.get('#iq-route-title').should('have.text', 'Web IQ Commerce')
    cy.contains('.horizon-context .iq-view-switcher a', 'IQ Connectivity').click()
    cy.location('pathname').should('eq', pathname)
    cy.get('.hero-banner__title-text').should('have.text', 'IQ Connectivity')
    cy.contains('.iq-radar-context:not(.horizon-context) .iq-view-switcher a', 'Over The Horizon').click()
    cy.location('pathname').should('eq', pathname)
    cy.title().should('eq', 'Over The Horizon IQ Radar')
  })
})
