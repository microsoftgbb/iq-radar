const { Client } = require('@modelcontextprotocol/sdk/client/index.js')
const { StreamableHTTPClientTransport } = require('@modelcontextprotocol/sdk/client/streamableHttp.js')
const { search } = require('../web-iq-radar')
const { isOfficialUrl } = require('../../src/util/horizonData')

const endpoint = 'https://www.microsoft.com/releasecommunications/mcp'
const queries = [
  'Microsoft Work IQ capabilities tools APIs availability general availability public preview roadmap',
  'Microsoft Work IQ business applications ERP Copilot Studio Foundry ChatGPT Claude integration availability',
  'Microsoft Work IQ retrieve memory governance listen meeting context announcements roadmap',
  'Microsoft Fabric IQ ontology semantic views data agent availability general availability public preview',
  'Microsoft Fabric IQ integrations Copilot Studio Foundry GitHub Copilot Claude ChatGPT Excel availability',
  'Microsoft Fabric IQ Fabric apps ontology data agent roadmap announcements',
  'Microsoft Foundry IQ knowledge sources SharePoint OneLake MCP Fabric Work IQ availability',
  'Microsoft Foundry IQ knowledge graphs Retriever serverless availability preview announcements',
  'Microsoft Foundry IQ agentic retrieval API permission capabilities roadmap',
  'Microsoft Web IQ search news browse auto advanced places weather commerce availability',
  'Microsoft Web IQ scopes health MCP Foundry Copilot Studio availability announcements',
  'Microsoft Web IQ API integration capabilities preview roadmap',
]
const relevant =
  /\b(?:(?:work|web|fabric|foundry|microsoft)\s+iq|fabric data agents?|fabric ontolog(?:y|ies)|microsoft[ -]retriever[ -]1)\b/i
const maxPages = 20
const maxRecords = 2000

function parseResult(result) {
  if (
    result.isError ||
    !Array.isArray(result.content) ||
    result.content.length !== 1 ||
    result.content[0].type !== 'text'
  ) {
    throw new Error('MRC returned an error or unsupported response.')
  }
  try {
    return JSON.parse(result.content[0].text)
  } catch {
    throw new Error('MRC returned invalid JSON.')
  }
}

function recordId(value) {
  if (typeof value === 'number' && (!Number.isSafeInteger(value) || value < 0))
    throw new Error('MRC returned an invalid item ID.')
  if (
    !['number', 'string'].includes(typeof value) ||
    String(value).length > 256 ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(String(value))
  ) {
    throw new Error('MRC returned an invalid item ID.')
  }
  return String(value)
}

async function call(client, name, args) {
  let lastError
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return parseResult(await client.callTool({ name, arguments: args }, undefined, { timeout: 30000 }))
    } catch (error) {
      lastError = error
      if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)))
    }
  }
  throw new Error(`MRC ${name} failed: ${lastError.message}`)
}

async function enumerate(client, listName, detailName, since) {
  const seen = new Set()
  const records = []
  for (let page = 0; page < maxPages; page++) {
    const data = await call(client, listName, { filter: `modified ge ${since}T00:00:00Z`, skip: page * 50 })
    if (
      !Array.isArray(data.items) ||
      typeof data.hasMore !== 'boolean' ||
      !Number.isSafeInteger(data.totalCount) ||
      data.totalCount < 0 ||
      data.offset !== page * 50 ||
      data.items.length > 50 ||
      (data.hasMore && data.items.length !== 50)
    ) {
      throw new Error(`MRC ${listName} returned incomplete pagination.`)
    }
    for (const item of data.items) {
      const id = recordId(item.id)
      if (seen.has(id)) throw new Error(`MRC pagination returned duplicate ${id}; retry the run.`)
      seen.add(id)
      if (seen.size > maxRecords) throw new Error(`MRC ${listName} exceeded the record limit.`)
    }
    for (let offset = 0; offset < data.items.length; offset += 5) {
      const batch = data.items.slice(offset, offset + 5)
      const details = await Promise.all(batch.map((item) => call(client, detailName, { id: recordId(item.id) })))
      for (let index = 0; index < details.length; index++) {
        const detail = details[index]
        if (
          recordId(detail.id) !== recordId(batch[index].id) ||
          typeof detail.title !== 'string' ||
          typeof detail.description !== 'string'
        ) {
          throw new Error(`MRC detail ${batch[index].id} is incomplete.`)
        }
        if (relevant.test(`${detail.title} ${detail.description}`)) records.push(detail)
      }
    }
    if (!data.hasMore) {
      if (seen.size !== data.totalCount) throw new Error(`MRC ${listName} changed during pagination; retry the run.`)
      return { records, scanned: seen.size }
    }
  }
  throw new Error(`MRC ${listName} exceeded the page limit; a separately reviewed backfill is required.`)
}

async function discover({ webKey, since, fetchImpl = fetch, client: injectedClient }) {
  const client = injectedClient || new Client({ name: 'over-the-horizon-iq-review', version: '1.0.0' })
  if (!injectedClient) {
    await client.connect(new StreamableHTTPClientTransport(new URL(endpoint)), { timeout: 30000 })
  }
  try {
    const tools = await client.listTools()
    const required = [
      'get_recent_azure_updates',
      'get_azure_update_by_id',
      'get_recent_m365_roadmaps',
      'get_m365_roadmap_by_id',
    ]
    if (!Array.isArray(tools.tools) || required.some((name) => !tools.tools.some((tool) => tool.name === name))) {
      throw new Error('MRC does not expose all required list and detail tools.')
    }
    const azure = await enumerate(client, required[0], required[1], since)
    const m365 = await enumerate(client, required[2], required[3], since)
    const webResults = []
    for (const query of queries) {
      const result = await search(query, webKey, fetchImpl)
      const official = result.webResults.filter((entry) => entry && isOfficialUrl(entry.url))
      if (!official.length) throw new Error(`Web IQ returned no official Microsoft sources for: ${query}`)
      webResults.push(...official)
    }
    const urls = new Set()
    const officialResults = webResults.filter((entry) => {
      if (urls.has(entry.url)) return false
      urls.add(entry.url)
      return true
    })
    if (!officialResults.length) throw new Error('Web IQ returned no official Microsoft sources.')
    return { since, azure, m365, webResults: officialResults }
  } finally {
    if (!injectedClient) await client.close()
  }
}

module.exports = { discover, enumerate, parseResult, recordId }
