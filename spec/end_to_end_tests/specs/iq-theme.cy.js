describe('IQ collection themes', () => {
  const mapFrame = '#connectivity-panel-map iframe'
  const spectrumFrame = '#connectivity-panel-spectrum iframe'
  const frameTheme = (selector, theme) =>
    cy.get(selector).its('0.contentDocument.documentElement').should('have.attr', 'data-theme', theme)
  const chooseTheme = (theme) =>
    cy.get('html').then(($html) => {
      if ($html.attr('data-theme') !== theme) cy.get('.hero-banner [data-iq-theme]').click()
    })
  const singleHeaderControl = () => {
    cy.get('[data-iq-theme]').should('have.length', 1).and('be.visible')
    cy.get('.hero-banner button[data-iq-theme]')
      .should('have.attr', 'aria-label', 'Dark mode')
      .find('svg')
      .should('have.length', 2)
    cy.get('select[data-iq-theme]').should('not.exist')
  }
  const embeddedControlsHidden = (selector) =>
    cy
      .get(selector)
      .its('0.contentDocument.body')
      .find('.mode-toggle, .spectrum-link, .top > .back')
      .each(($control) => cy.wrap($control).should('not.be.visible'))
  const footer = () => {
    cy.get('.iq-radar-footer-credit')
      .should('have.css', 'text-align', 'center')
      .and('have.css', 'font-size', '12px')
      .should('contain.text', 'Curated by the IQ Global Black Belt team at Microsoft - Contact')
      .find('a')
      .should('have.attr', 'href', 'mailto:diego.casati@microsoft.com')
      .and('have.text', 'Diego Casati')
  }

  it('shares explicit themes with both lazy-loaded frames and remembers them across views', () => {
    cy.visit(`${Cypress.env('host')}?radar=connectivity`)
    singleHeaderControl()
    chooseTheme('light')
    chooseTheme('dark')
    cy.get('html').should('have.attr', 'data-theme', 'dark')
    cy.get('body').should('have.css', 'background-color', 'rgb(46, 52, 64)')
    frameTheme(mapFrame, 'dark')
    footer()
    embeddedControlsHidden(mapFrame)
    cy.get('.iq-page-nav a[data-view="spectrum"]').click()
    frameTheme(spectrumFrame, 'dark')
    cy.get(spectrumFrame).its('0.contentDocument.body').should('have.css', 'background-color', 'rgb(46, 52, 64)')
    embeddedControlsHidden(spectrumFrame)
    cy.get('.hero-banner [data-iq-theme]').focus().should('be.focused').click()
    cy.get('html').should('have.attr', 'data-theme', 'light')
    cy.get('[data-iq-theme]').should('have.attr', 'aria-pressed', 'false')
    frameTheme(mapFrame, 'light')
    frameTheme(spectrumFrame, 'light')
    cy.get('.iq-page-nav a[data-view="map"]').click()
    cy.get('.hero-banner [data-iq-theme]').click()
    cy.get('html').should('have.attr', 'data-theme', 'dark')
    frameTheme(spectrumFrame, 'dark')
    cy.reload()
    singleHeaderControl()
    cy.get('[data-iq-theme]').should('have.attr', 'aria-pressed', 'true')
    frameTheme(mapFrame, 'dark')
    cy.get('.iq-page-nav a[data-page="horizon"]').click()
    singleHeaderControl()
    footer()
    cy.get('html').should('have.attr', 'data-theme', 'dark')
    cy.get('.horizon-ring-key__ga').should('not.have.css', 'background-color', 'rgb(239, 248, 241)')
    cy.get('.horizon-ring-key li').each(($item, index) => {
      cy.get(`#radar-plot .ring-arc-${index}`)
        .first()
        .then(($ring) => {
          const view = $item[0].ownerDocument.defaultView
          cy.wrap($item).should('have.css', 'background-color', view.getComputedStyle($ring[0]).fill)
        })
    })
  })

  it('defaults to the system preference and follows OS changes until manually overridden', () => {
    let media
    cy.visit(`${Cypress.env('host')}?radar=horizon`, {
      onBeforeLoad(win) {
        win.localStorage.removeItem('iq-radar-theme')
        media = new win.EventTarget()
        media.matches = true
        win.matchMedia = () => media
      },
    })
    singleHeaderControl()
    cy.get('html').should('have.attr', 'data-theme', 'dark')
    cy.then(() => {
      media.matches = false
      media.dispatchEvent(new Event('change'))
    })
    cy.get('html').should('have.attr', 'data-theme', 'light')
    cy.get('[data-iq-theme]').click()
    cy.then(() => {
      media.matches = true
      media.dispatchEvent(new Event('change'))
      media.matches = false
      media.dispatchEvent(new Event('change'))
    })
    cy.get('html').should('have.attr', 'data-theme', 'dark')
    cy.window().its('localStorage').invoke('getItem', 'iq-radar-theme').should('eq', 'dark')
  })

  it('keeps mobile views within the viewport and includes a single visible contact credit', () => {
    cy.viewport(390, 844)
    cy.visit(`${Cypress.env('host')}?radar=connectivity&view=spectrum`)
    for (const [tab, frame] of [
      ['spectrum', spectrumFrame],
      ['map', mapFrame],
    ]) {
      cy.get(`.iq-page-nav a[data-view="${tab}"]`).click()
      singleHeaderControl()
      chooseTheme('dark')
      frameTheme(frame, 'dark')
      embeddedControlsHidden(frame)
      cy.get(frame).its('0.contentDocument.body').should('not.be.empty')
      cy.get(frame)
        .its('0.contentDocument')
        .should((doc) => {
          if (doc.documentElement.scrollWidth > doc.documentElement.clientWidth) {
            throw new Error('Embedded view overflows the viewport')
          }
          if (doc.querySelector('.iq-curation-credit').getBoundingClientRect().height !== 0) {
            throw new Error('Embedded view duplicates the parent credit')
          }
        })
      cy.document().should((doc) => {
        if (doc.documentElement.scrollWidth > doc.documentElement.clientWidth) {
          throw new Error('Connectivity page overflows the viewport')
        }
      })
      footer()
    }
  })

  it('renders the Decision factors card with a complete border and balanced padding', () => {
    for (const [path, width, theme] of [
      ['?radar=connectivity&view=spectrum', 1440, 'light'],
      ['?radar=connectivity&view=spectrum', 390, 'dark'],
      ['iq-connectivity/effort-spectrum.html', 1440, 'dark'],
      ['iq-connectivity/effort-spectrum.html', 390, 'light'],
    ]) {
      cy.viewport(width, 844)
      cy.visit(`${Cypress.env('host')}${path}`)
      cy.get('html').then(($html) => {
        if ($html.attr('data-theme') !== theme) cy.get('[data-iq-theme]').click()
      })
      const embedded = path.startsWith('?')
      if (embedded) frameTheme(spectrumFrame, theme)
      const body = embedded ? cy.get(spectrumFrame).its('0.contentDocument.body') : cy.get('body')
      body
        .find('.hero-aside')
        .should('be.visible')
        .and('contain.text', 'Decision factors')
        .should(($card) => {
          const style = $card[0].ownerDocument.defaultView.getComputedStyle($card[0])
          const sides = ['Top', 'Right', 'Bottom', 'Left']
          const borders = sides.map((side) => parseFloat(style[`border${side}Width`]))
          const padding = sides.map((side) => parseFloat(style[`padding${side}`]))
          if (borders[0] <= 0 || new Set(borders).size !== 1) {
            throw new Error('Decision factors must have a complete, uniform border instead of a left bracket')
          }
          if (padding[0] < 16 || new Set(padding).size !== 1) {
            throw new Error('Decision factors must have balanced interior spacing')
          }
        })
    }
  })

  it('retains the shared theme and contact credit when either document is opened full page', () => {
    for (const file of ['iq-map.html', 'effort-spectrum.html']) {
      cy.visit(`${Cypress.env('host')}iq-connectivity/${file}`)
      cy.get('[data-iq-theme]').should('have.length', 1).and('be.visible').click()
      cy.get('header [data-iq-theme]').should('have.length', 1)
      cy.get('.iq-curation-credit')
        .should('be.visible')
        .and('have.css', 'text-align', 'center')
        .and('have.css', 'font-size', '12px')
        .find('a')
        .should('have.attr', 'href', 'mailto:diego.casati@microsoft.com')
      cy.get('.mode-toggle').should(($button) => {
        const doc = $button[0].ownerDocument
        if ($button.attr('aria-pressed') !== String(doc.documentElement.dataset.theme === 'dark')) {
          throw new Error('Standalone toggle state does not match the theme')
        }
      })
    }
  })
})
