# ReleaseProof

[![CI](https://github.com/ITJayasuriya/releaseproof/actions/workflows/ci.yml/badge.svg)](https://github.com/ITJayasuriya/releaseproof/actions/workflows/ci.yml)

Open-source project in development. The development CLI builds hash-bound Lighthouse lab packets; the review viewer and remaining v1 workflows are unfinished. See [the collection contract and runnable synthetic example](docs/COLLECTIONS.md).

## Local development

Use Node 24.21.0.

```sh
npm ci
npm run dev
npm run check
npm test
npm run build
npx playwright install chromium
npm run test:e2e:local # Chromium and WebKit on this Mac; CI runs all three browsers
```

Read [implementation plan](docs/IMPLEMENTATION.md), [engineering standards](docs/ENGINEERING.md) and [current status](docs/STATUS.md).

## Contributions

See [CONTRIBUTING.md](CONTRIBUTING.md). Report defects with synthetic data only.

[Live setup page](https://isuru-releaseproof.pages.dev) · [Delivery board](https://github.com/users/ITJayasuriya/projects/2) · [Setup results](docs/SETUP-RESULT.md)

The static [lab viewer alpha](docs/VIEWER.md) now opens a synthetic example or a
local CLI packet, verifies raw evidence and exposes metric/raw sample comparisons.
The [axe viewer](docs/AXE.md) supports local finding lifecycle inspection.
[Screenshot packets](docs/SCREENSHOTS.md) now build through the development CLI,
but screenshot viewing, combined evidence, annotations and release packaging remain
unfinished.
