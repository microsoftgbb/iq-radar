const dataset = require('../src/horizon-iq-radar.json')
const { validateDataset, rings } = require('../src/util/horizonData')

describe('Over The Horizon IQ Radar data', () => {
  it('requires a valid human-reviewed dataset before publication', () => {
    expect(() => validateDataset(dataset)).not.toThrow()
    const unreviewed = JSON.parse(JSON.stringify(dataset))
    unreviewed.features[0].reviewed = null
    expect(() => validateDataset(unreviewed)).toThrow('Invalid Horizon feature')
  })

  it('keeps unspecified previews separate and uses MRC status for the identified conflicts', () => {
    expect(rings).toEqual(['Generally Available (GA)', 'Public Preview', 'Preview', 'Private Preview', 'Announced'])
    for (const id of [
      'fabric-iq-ontology',
      'fabric-iq-ontology-agent',
      'fabric-iq-semantic-views',
      'fabric-data-agent-copilot-studio',
      'fabric-iq-foundry-tool',
      'web-iq-scopes-auto',
    ]) {
      expect(dataset.features.find((feature) => feature.id === id).ring).toBe('Preview')
    }
    expect(dataset.features.find((feature) => feature.id === 'work-iq-retrieve').ring).toBe('Generally Available (GA)')
    expect(dataset.features.find((feature) => feature.id === 'foundry-iq-mcp-knowledge-source').ring).toBe(
      'Generally Available (GA)',
    )
  })
})
