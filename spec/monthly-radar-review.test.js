const { test } = require('node:test')
const assert = require('node:assert/strict')
const { run, modelEndpoint, modelHeaders } = require('../scripts/monthly-radar-review')

const source = 'https://techcommunity.microsoft.com/blog/example'
const route = (quadrant, name = quadrant) => ({
  name,
  quadrant,
  ring: 'Preview',
  isNew: 'TRUE',
  description: `<p><strong>Route:</strong> Example.</p><p><strong>Status:</strong> Preview.</p><p><strong>Prerequisites and caveats:</strong> Access required.</p><p><strong>Sources:</strong> <a href="${source}">Source</a></p>`,
})
const baseline = ['Work IQ', 'Web IQ', 'Fabric IQ', 'Foundry IQ'].map((quadrant) => route(quadrant))
const modelRoute = (quadrant, name = quadrant) => ({
  name,
  quadrant,
  ring: 'Preview',
  isNew: 'TRUE',
  route: 'Example.',
  status: 'Preview.',
  caveats: 'Access required.',
  sourceIds: ['source-1'],
})
const env = {
  WEBIQ_API_KEY: 'web-key',
  AZURE_OPENAI_API_KEY: 'model-key',
  AZURE_OPENAI_ENDPOINT: 'https://example.openai.azure.com',
  AZURE_OPENAI_DEPLOYMENT: 'model',
  GITHUB_TOKEN: 'github-key',
  GITHUB_REPOSITORY: 'owner/repo',
}
const ok = (data) => ({ ok: true, json: async () => data })

function fakeFetch(updates) {
  const calls = []
  async function fetchImpl(url, options) {
    calls.push({ url, options })
    if (url === 'https://api.github.com/repos/owner/repo') return ok({ default_branch: 'main' })
    if (url.endsWith('/git/ref/heads/main')) return ok({ object: { sha: 'base-sha' } })
    if (url.includes('/contents/src/microsoft-iq-radar.json?')) {
      return ok({
        encoding: 'base64',
        sha: 'file-sha',
        content: Buffer.from(JSON.stringify(baseline)).toString('base64'),
      })
    }
    if (url === 'https://api.microsoft.ai/v3/search/web') return ok({ webResults: [{ url: source }] })
    if (url === 'https://example.openai.azure.com/openai/v1/chat/completions') {
      return ok({ choices: [{ message: { content: JSON.stringify({ updates }) } }] })
    }
    if (url.endsWith('/git/refs') || url.endsWith('/contents/src/microsoft-iq-radar.json')) return ok({})
    if (url.endsWith('/pulls')) return ok({ html_url: 'https://github.com/owner/repo/pull/1' })
    throw new Error(`Unexpected request: ${url}`)
  }
  return { calls, fetchImpl }
}

test('creates a monthly branch and review PR only after validating model proposals', async () => {
  const added = modelRoute('Foundry IQ', 'New route')
  const { calls, fetchImpl } = fakeFetch([added])
  await run(env, fetchImpl, new Date('2026-11-01T09:00:00Z'))
  const createRef = calls.find((call) => call.url.endsWith('/git/refs'))
  assert.deepEqual(JSON.parse(createRef.options.body), { ref: 'refs/heads/iq-radar-review/2026-11', sha: 'base-sha' })
  const put = calls.find((call) => call.options.method === 'PUT')
  const payload = JSON.parse(put.options.body)
  assert.equal(payload.branch, 'iq-radar-review/2026-11')
  const candidate = JSON.parse(Buffer.from(payload.content, 'base64').toString('utf8'))
  assert.deepEqual(candidate.slice(0, -1), baseline)
  assert.equal(candidate.at(-1).name, added.name)
  assert.match(candidate.at(-1).description, /https:\/\/techcommunity\.microsoft\.com\/blog\/example/)
  assert.equal(calls.filter((call) => call.url === 'https://api.microsoft.ai/v3/search/web').length, 4)
  assert.equal(calls.filter((call) => call.url.endsWith('/pulls')).length, 1)
  assert.match(JSON.parse(calls.find((call) => call.url.endsWith('/pulls')).options.body).body, /radar data date/)
  assert.equal(calls.find((call) => call.url.includes('/openai/v1/')).options.redirect, 'error')
  const modelRequest = JSON.parse(calls.find((call) => call.url.includes('/openai/v1/')).options.body)
  assert.equal(modelRequest.response_format.type, 'json_schema')
  assert.deepEqual(modelRequest.response_format.json_schema.schema.required, ['updates'])
})

test('does not publish unverified citations or create empty pull requests', async () => {
  const bad = { ...modelRoute('Foundry IQ', 'Bad'), sourceIds: ['source-999'] }
  const badRun = fakeFetch([bad])
  await assert.rejects(run(env, badRun.fetchImpl), /unrecognized source IDs/)
  assert.equal(
    badRun.calls.some((call) => call.url.endsWith('/git/refs')),
    false,
  )
  const emptyRun = fakeFetch([])
  await run(env, emptyRun.fetchImpl)
  assert.equal(
    emptyRun.calls.some((call) => call.url.endsWith('/git/refs')),
    false,
  )
})

test('escapes model text before constructing source-linked route descriptions', async () => {
  const update = { ...modelRoute('Foundry IQ', 'New route'), route: '<script>bad</script>' }
  const { calls, fetchImpl } = fakeFetch([update])
  await run(env, fetchImpl, new Date('2026-11-01T09:00:00Z'))
  const payload = JSON.parse(calls.find((call) => call.options.method === 'PUT').options.body)
  const candidate = JSON.parse(Buffer.from(payload.content, 'base64').toString('utf8'))
  assert.match(candidate.at(-1).description, /&lt;script&gt;bad&lt;\/script&gt;/)
  assert.doesNotMatch(candidate.at(-1).description, /<script>/)
})

test('rejects unsafe model endpoints and missing credentials before network access', async () => {
  assert.throws(() => modelEndpoint('https://example.com'), /Azure OpenAI/)
  assert.throws(() => modelEndpoint('https://example.openai.azure.com.evil.example'), /Azure OpenAI/)
  assert.throws(() => modelEndpoint('https://example.openai.azure.com/path'), /Azure OpenAI/)
  await assert.rejects(
    run({ ...env, WEBIQ_API_KEY: '' }, async () => {
      throw new Error('unexpected network')
    }),
    /WEBIQ_API_KEY/,
  )
})

test('model authentication selects one credential and fails closed', () => {
  assert.deepEqual(modelHeaders(env), { 'api-key': 'model-key', 'content-type': 'application/json' })
  assert.deepEqual(
    modelHeaders({ AZURE_OPENAI_AUTH: 'azure-cli' }, () => ' token \n'),
    {
      Authorization: 'Bearer token',
      'content-type': 'application/json',
    },
  )
  assert.throws(() => modelHeaders({ AZURE_OPENAI_AUTH: 'azure-cli' }, () => ' '), /empty model access token/)
  assert.throws(
    () =>
      modelHeaders({ AZURE_OPENAI_AUTH: 'azure-cli' }, () => {
        throw new Error('sensitive diagnostic')
      }),
    (error) => /Could not obtain/.test(error.message) && !error.message.includes('sensitive diagnostic'),
  )
  assert.throws(() => modelHeaders({ AZURE_OPENAI_AUTH: 'invalid' }), /must be api-key or azure-cli/)
  assert.throws(() => modelHeaders({}), /AZURE_OPENAI_API_KEY/)
})
