# Over The Horizon IQ Radar review

The Horizon radar is a separate, curated feature dataset. Its rings mean current
availability for the named feature in its stated scope: generally available,
public preview, preview with unspecified type, private preview, or announced.
The generic preview ring does not imply public or private access or a maturity
ranking between those two. MRC is the authority when sources conflict for the
same feature and scope. Planned availability dates alone are not evidence of
present availability. The `lastReviewed` date and each feature's `reviewed`
date refer to **editorial source review**, not discovery or deployment.

## Discovery and review

`scripts/horizon/review.js` reads the dataset from the current default branch.
It uses [Microsoft Release Communications MCP](https://learn.microsoft.com/en-us/microsoft-365/admin/manage/mrc-mcp?view=o365-worldwide)
for Azure Updates and the Microsoft 365 roadmap. It pages through records
modified in the window, retrieves each complete description, and retains
records mentioning Microsoft IQ, one of its four peer IQs, or selected named
Fabric and Foundry features, including mentions in the body. It also searches
Web IQ for official Microsoft documentation, announcements, capabilities and
integration routes for each IQ.
Neither source is exhaustive: releases that do not name an IQ, sources outside
the discovery window, and results not returned by search can be missed. A
missing MRC record in the discovery window does not mean none exists; check MRC
for older matching records before accepting a proposed status.

On the first successful run the job uses a 30-day lookback; subsequent runs
use a seven-day overlap from the last successful run. A timestamp is saved only
after a complete discovery and model review, and, when there are proposed
changes, after the pull request is created. The timestamp is stored as
`.horizon-iq-review-checkpoint.json` on the separate
`horizon-iq-review-checkpoint` branch, never the default branch. The timestamp
records the run's start, so concurrent source updates remain in the overlap.
`HORIZON_SINCE=YYYY-MM-DD` can extend the window earlier, never shorten it.
If pagination exceeds the bounded 1,000 records per source, or any required
source, detail, model or GitHub request fails, the run fails without advancing
the checkpoint. An outage longer than the bounded window needs a separately
reviewed backfill; do not skip the gap by resetting the checkpoint.
The job reviews complete records in sequential batches, each at most 40,000
UTF-8 bytes including the prompt and feature catalogue, with a 6,144-token
completion limit. On HTTP 429 it waits at least one minute for the deployment's
rate window, honoring longer retry hints up to two minutes, and retries up to
twice. An oversized individual record, a truncated response, or a failed batch
stops the run before any review or checkpoint write. Logs show batch sizes, not
request bodies or credentials. Each evidence sentence is tagged with a numbered
excerpt ID (`[e1]`, `[e2]`, …); the model cites IDs and the job copies the exact
excerpt text and its source, so quotations cannot be paraphrased. A response
that is not usable JSON gets one correction attempt on the same evidence; a
second unusable response fails the run without writing a review or checkpoint.
Each finding and proposal is then validated individually. Items with unknown
excerpts, missing citations, unsupported status wording, or a conflicting MRC
status are not applied: they are listed under **Rejected model output** in the
research file with the reason, and the remaining valid items still open a PR.
Because the checkpoint advances after that PR, reviewers must read the rejected
list; rejected evidence is not rescanned automatically. All citations and MRC
checks still use the original discovery. Identical results across batches appear
once; differing source accounts remain visible, and overlapping proposals, plus
any beyond 30 per run, are withheld in the report for human review rather than
choosing an arbitrary update.

The model sees evidence as untrusted input and proposes additions or updates
citing excerpts from an official Web IQ result or an MRC record.
MRC citations identify the record (Azure update IDs may be slugs) and link to Microsoft's MRC access guide,
not a fabricated record URL. Deterministic checks reject invalid schema,
unapproved URLs, uncited or unsupported status wording, some contradictory MRC
statuses, future dates, and duplicate IDs. They cannot reliably match features
and scopes across sources and do **not** establish factual correctness,
completeness, or freedom from prompt injection. The PR body summarizes counts
and accepted transitions; MRC record IDs and statuses and cited quotations are
in the research file (**MRC records reviewed**); confirm the matching record and check
the complete context, rollout, product, region, licensing and permissions
before accepting. Where an applicable MRC record conflicts with a web source,
use the MRC status.
Do not treat an MRC planned month, Frontier access, or a related product's GA
as the feature's current availability; do not infer a specific preview type from
a generic preview.

Scheduled reviews use a deterministic branch for each week. A manual Horizon
workflow dispatch uses `horizon-iq-review/manual-<GITHUB_RUN_ID>`, so a new
dispatch can research the same week again without replacing an earlier review.
Retrying the same Actions run reuses its branch and skips an existing review.
Existing reviews are not overwritten, even if closed. A failure after branch creation may leave an orphan
branch; inspect it and any PR before resolving it manually. A checkpoint branch
without a valid checkpoint is an error requiring manual investigation. The
checkpoint is not a human-review date and does not publish feature changes.
Concurrent checkpoint updates use the GitHub file SHA and fail rather than
overwriting one another.

Every successful run opens a review PR with a four-IQ research matrix in
`docs/horizon-iq-weekly-research.md`, even when no radar changes are proposed.
It is **unreviewed model-generated research** from search excerpts, not a
verified inventory. It can include unconfirmed findings that cannot be placed
on the five-ring radar. Missing sections are explicitly marked and require
further research. Verify the linked original
pages and all quoted context; the model cannot browse beyond the evidence
provided to it. The matrix is refreshed on each reviewed PR.

Changes are proposed only on a review branch, never directly to the default
dataset. Proposed additions and changes have `"reviewed": null`; the reviewer must
verify each original source, remove unsupported changes, set each accepted
feature's `reviewed` date, update `lastReviewed`, and merge the PR under the
repository's approval policy. A maintainer can explicitly delegate this editorial
work to an agent; identify that as agent review in the PR, not human sign-off.
Discovery and model output alone never count as editorial review.
The dataset validator and app reject entries still marked as unreviewed; the
required **Validate radar** PR check runs the unit suite and production build
before publication. Unreviewed proposals are expected to fail this check, not
be merged as-is. On `microsoftgbb/iq-radar`, branch protection requires an
up-to-date passing check and one approving review. The named `dcasati` account
has a pull-request review bypass; required validation remains in force.
See the [merge policy](../README.md#build-and-publish) for the full requirements.
When GitHub requests it, a maintainer must select **Approve workflows to run**
on the bot-created PR before validation can start; that action is separate from
source review and PR approval. This script never merges a PR or changes branch
protection. A research-only PR does not change the radar dataset. Merging into
`main` triggers validation again and then the Pages deployment; PR runs cannot
publish.

## Configure the weekly job

The [research workflow](../.github/workflows/research.yml) schedules Horizon
on Mondays at 09:00 UTC. Scheduled runs are disabled until the repository
variable `ENABLE_IQ_RESEARCH` is set to `true`. A manual `validate` run tests
the clients without credentials or research calls. For local tests use Node.js
20 or later, `npm ci --prefix scripts/horizon`, and
`node --test spec/horizon-iq-review.test.js`. The review lockfile resolves
packages through the Microsoft package feed proxy.

Before enabling scheduled runs:

1. Provide repository Actions secrets `WEBIQ_API_KEY`,
   `AZURE_OPENAI_ENDPOINT`, and `AZURE_OPENAI_DEPLOYMENT`. Configure repository
   variables `AZURE_CLIENT_ID` and `AZURE_TENANT_ID` for an Entra identity with
   GitHub Actions OIDC trust and resource-scoped model-inference access. The
   workflow uses Azure CLI authentication, not a stored model key. The endpoint
   must be the Azure OpenAI or Foundry HTTPS resource origin, and the model must
   support strict JSON-schema chat completions. Local runs may instead provide
   `AZURE_OPENAI_API_KEY`, or use `AZURE_OPENAI_AUTH=azure-cli` with an existing
   Azure CLI login. MRC requires no authentication, but Microsoft API terms apply.
2. Allow GitHub Actions to create pull requests in repository settings, and
   configure branch protection or rulesets requiring human approval.
3. Run the workflow manually with `horizon`, inspect its logs and PR, and verify
   source coverage. Then set the repository variable `ENABLE_IQ_RESEARCH` to
   `true`. This also enables the monthly route review. Never commit credentials.

The weekly review has separate operational and service costs. The initial data
review date is not a discovery checkpoint. Inspect the checkpoint branch and
workflow logs for the last successful discovery; if a PR exists but checkpoint
saving failed, the PR remains reviewable and the next successful run will
rescan the earlier window.
