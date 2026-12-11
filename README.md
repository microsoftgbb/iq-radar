# Microsoft IQ Radars

Explore two complementary views of the four Microsoft IQ capabilities: Work IQ, Web IQ, Fabric IQ, and Foundry IQ.

- **Over The Horizon** is the landing view for capabilities and availability, with cited sources and review dates.
- **IQ Connectivity** has two tabs: a **Connection map** of where each IQ connects and a **Build spectrum** comparing consume, configure, compose, and code approaches.

The map and spectrum are self-contained pages in [`src/static/iq-connectivity/`](src/static/iq-connectivity/). Webpack emits them to `iq-connectivity/` and the tabs embed them in same-origin frames, so they work under the GitHub Pages project path. They are authored artifacts, not generated from the route dataset; update them separately when routes change. Open a tab directly with `?radar=connectivity&view=map|spectrum`; any other `view` value opens the map.

The route and Horizon datasets are maintained in [`src/microsoft-iq-radar.json`](src/microsoft-iq-radar.json) and [`src/horizon-iq-radar.json`](src/horizon-iq-radar.json). Availability applies to each specific route or feature; the details explain its scope and caveats.

## Run locally

Requires Node.js 18 or later and npm 9 or later.

```sh
npm ci
npm run dev
```

Open the address printed by webpack-dev-server for Over The Horizon. Use `?radar=connectivity` to view IQ Connectivity. The former IQ Radar remains available at `?radar=iq` for compatibility, but is no longer linked from the primary navigation.

## Build and publish

```sh
ASSET_PATH=/iq-radar/ npm run build:prod
npm test -- --runInBand
```

The [Pages workflow](.github/workflows/pages.yml) runs the **Validate radar** check on every pull request targeting `main`: the complete unit suite and the production build. PR validation is read-only and cannot publish Pages. After a merge, the workflow repeats validation and publishes `dist/` from `main`. Both views share the site; the IQ Connectivity view uses the `?radar=connectivity` query parameter.

On `microsoftgbb/iq-radar`, `main` requires an up-to-date branch, a passing **Validate radar** check from GitHub Actions, one approving review, and resolved review conversations. New commits dismiss stale approvals. The named `dcasati` account can bypass the pull-request review requirement; required checks and the other protections still apply. Use PRs for updates; force pushes and branch deletion remain blocked. The policy is configured in **Settings > Branches**, not by the workflow itself.

For research PRs opened by GitHub Actions, select **Approve workflows to run** in the PR banner when GitHub requests it. This only authorizes CI to run; it does not approve the proposed content. Unreviewed Horizon entries (`"reviewed": null`) deliberately fail validation until a reviewer verifies the sources and dates or removes the unsupported proposals.

## Research and review

The [research workflow](.github/workflows/research.yml) can propose monthly route updates and weekly Horizon updates as pull requests. Scheduled research is disabled until configured; every proposal requires editorial source review. A maintainer can explicitly delegate Horizon source review to an agent, with that provenance recorded in the PR. New manual Horizon dispatches create separate review branches, while scheduled runs remain one review per week. See the [IQ Radar guide](docs/web-iq-radar-updater.md) and [Horizon guide](docs/horizon-iq-review.md) for credentials, manual validation, scheduling, and review.

For agent-assisted Horizon updates, use the repository's [Horizon update skill](.github/skills/horizon-iq-radar-update/SKILL.md).

## Attribution and license

Based on [Build Your Own Radar](https://github.com/thoughtworks/build-your-own-radar), with Microsoft IQ Radar adaptations from [dcasati/build-your-own-radar](https://github.com/dcasati/build-your-own-radar). See [LICENSE.md](LICENSE.md) and [CONTRIBUTORS.md](CONTRIBUTORS.md).
