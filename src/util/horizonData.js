const quadrants = ['Work IQ', 'Web IQ', 'Fabric IQ', 'Foundry IQ']
const rings = ['Generally Available (GA)', 'Public Preview', 'Preview', 'Private Preview', 'Announced']
const officialHosts = [
  'learn.microsoft.com',
  'azure.microsoft.com',
  'blogs.microsoft.com',
  'blogs.bing.com',
  'devblogs.microsoft.com',
  'community.fabric.microsoft.com',
  'techcommunity.microsoft.com',
  'www.microsoft.com',
]

function isOfficialUrl(value) {
  try {
    const url = new URL(value)
    return (
      url.protocol === 'https:' && officialHosts.includes(url.hostname) && !url.username && !url.password && !url.port
    )
  } catch {
    return false
  }
}

function isDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

function validateDataset(dataset, { allowUnreviewed = false } = {}) {
  if (!dataset || dataset.schemaVersion !== 1 || !isDate(dataset.lastReviewed) || !Array.isArray(dataset.features)) {
    throw new Error('Invalid Horizon dataset.')
  }
  const ids = new Set()
  const names = new Set()
  for (const feature of dataset.features) {
    if (
      !feature ||
      typeof feature.id !== 'string' ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(feature.id) ||
      !quadrants.includes(feature.iq) ||
      !rings.includes(feature.ring) ||
      (feature.reviewed === null ? !allowUnreviewed : !isDate(feature.reviewed)) ||
      (feature.reviewed !== null && feature.reviewed > dataset.lastReviewed) ||
      typeof feature.name !== 'string' ||
      /[<>]/.test(feature.name) ||
      [...feature.name].some((char) => char.charCodeAt(0) < 32) ||
      feature.name.length > 150 ||
      !['name', 'summary', 'caveats'].every(
        (key) => typeof feature[key] === 'string' && feature[key].trim() && feature[key].length <= 2000,
      ) ||
      !Array.isArray(feature.sources) ||
      !feature.sources.length
    ) {
      throw new Error('Invalid Horizon feature.')
    }
    const nameKey = `${feature.iq}/${feature.name}`
    if (ids.has(feature.id) || names.has(nameKey)) throw new Error(`Duplicate Horizon feature: ${feature.id}`)
    ids.add(feature.id)
    names.add(nameKey)
    for (const source of feature.sources) {
      if (
        !source ||
        typeof source.id !== 'string' ||
        !source.id.trim() ||
        typeof source.title !== 'string' ||
        !source.title.trim() ||
        !isOfficialUrl(source.url) ||
        (source.published && !isDate(source.published)) ||
        (source.updated && !isDate(source.updated))
      ) {
        throw new Error(`Invalid source for ${feature.id}.`)
      }
    }
  }
  if (quadrants.some((iq) => !dataset.features.some((feature) => feature.iq === iq))) {
    throw new Error('Horizon dataset must include all four IQs.')
  }
  return dataset
}

function escapeHtml(value) {
  return value.replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
  )
}

function toBlips(dataset) {
  validateDataset(dataset)
  return dataset.features.map((feature) => ({
    name: feature.name,
    featureId: feature.id,
    quadrant: feature.iq,
    ring: feature.ring,
    isNew: 'FALSE',
    status: '',
    topic: '',
    description:
      `<p><strong>Feature:</strong> ${escapeHtml(feature.summary)}</p>` +
      `<p><strong>Scope and caveats:</strong> ${escapeHtml(feature.caveats)}</p>` +
      `<p><strong>Reviewed:</strong> ${escapeHtml(feature.reviewed || 'Awaiting human review')}</p>` +
      `<p><strong>Sources:</strong> ${feature.sources
        .map(
          (source) =>
            `<a href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(
              source.title,
            )}</a>`,
        )
        .join('; ')}</p>`,
  }))
}

module.exports = { quadrants, rings, isOfficialUrl, validateDataset, toBlips }
