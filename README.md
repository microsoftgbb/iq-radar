# Microsoft IQ Radars

Two interactive radars explore the four Microsoft IQ capabilities: Work IQ, Web IQ, Fabric IQ, and Foundry IQ.

- **IQ Radar** maps documented integration routes, their availability, prerequisites, and sources.
- **Over The Horizon** maps capabilities and their availability, with cited sources and review dates.

The datasets are maintained in [`src/microsoft-iq-radar.json`](src/microsoft-iq-radar.json) and [`src/horizon-iq-radar.json`](src/horizon-iq-radar.json). Availability applies to each specific route or feature; the details explain its scope and caveats.

## Run locally

Requires Node.js 18 or later and npm 9 or later.

```sh
npm ci
npm run dev
```

Open the address printed by webpack-dev-server. Use `?radar=horizon` to view Over The Horizon.

## Build and publish

```sh
ASSET_PATH=/iq-radar/ npm run build:prod
npm test -- --runInBand
```

GitHub Actions publishes the contents of `dist/` to GitHub Pages when changes are pushed to `main`. The two radars share the site; Over The Horizon uses the `?radar=horizon` query parameter.

## Research and review

The [research workflow](.github/workflows/research.yml) can propose monthly route updates and weekly Horizon updates as pull requests. Scheduled research is disabled until configured; every proposal requires human review. See the [IQ Radar guide](docs/web-iq-radar-updater.md) and [Horizon guide](docs/horizon-iq-review.md) for credentials, manual validation, scheduling, and review.

## Attribution and license

Based on [Build Your Own Radar](https://github.com/thoughtworks/build-your-own-radar), with Microsoft IQ Radar adaptations from [dcasati/build-your-own-radar](https://github.com/dcasati/build-your-own-radar). See [LICENSE.md](LICENSE.md) and [CONTRIBUTORS.md](CONTRIBUTORS.md).
