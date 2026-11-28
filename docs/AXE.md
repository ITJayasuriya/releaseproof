# Development axe collection and comparison

29 November 2026. Internal alpha API, not a published package. The development
CLI can compare and package hash-bound axe collections; the lab packet format and static
viewer still explicitly report axe as unsupported. Screenshot evidence, human
equivalence decisions and review exports are separate unfinished workflows.

## Collect with the existing Playwright helper

Use Node 24 and the repository's pinned dependencies (`npm ci`).
`examples/playwright/collect-axe.ts` accepts an existing Playwright page and
declared revision/scenario/environment. It runs the installed axe-core 4.14.1
with full-document scope, selectors/iframes enabled and all four result groups.
It does not navigate, execute imported plugins or accept arbitrary axe options.
Wait for your application's controlled state before calling it. A page whose
content changes during collection does not provide reproducible evidence.

In a trusted Playwright test beside the helper, after navigating to your own
controlled synthetic page:

```ts
import { collectAxe } from "./collect-axe.ts";
import { writeFile, mkdir } from "node:fs/promises";

// declaredContext contains revision (40 hex characters), scenario and environment.
// Use the actual browser version, viewport, runner, locale, theme and settings.
// environment.toolVersion must be "4.14.1".
const collected = await collectAxe(page, declaredContext);
const directory = "artifacts/baseline"; // candidate gets a separate directory
await mkdir(directory, { recursive: true });
await writeFile(`${directory}/axe.json`, collected.bytes, { flag: "wx" });
await writeFile(
  `${directory}/axe-collection.json`,
  JSON.stringify({
    schemaVersion: 1,
    kind: "releaseproof-axe-collection",
    context: collected.context,
    report: { path: "axe.json", sha256: collected.sha256 },
  }),
  { flag: "wx" },
);
```

Use fresh directories; if collection/writing fails, remove the incomplete output
before retrying. The loader rejects missing files or changed bytes. Do not use a
partially written directory or mutate inputs while the loader reads them. This
recipe does not provide a hostile concurrent filesystem sandbox or atomic
collection publication. The generated packet writer has separate staging rules.

`context` uses the lab environment/scenario fields documented in
[COLLECTIONS.md](COLLECTIONS.md), plus a `scopeFingerprint` SHA-256. The helper
computes this from its fixed collector version, scope and options. Revision and
environment labels remain caller declarations. Hash binding proves byte
integrity, not that the declarations are true or that a browser audited every
state. Keep your collection script and fixture revisions with the evidence.

## Compare local collections

From this repository root:

```sh
npm run cli -- compare-axe --baseline artifacts/baseline --candidate artifacts/candidate
```

The command writes JSON to stdout and never modifies either directory. It does
not accept `--out`; shell redirection is optional. `schemaVersion: 1` and kind
`releaseproof-axe-comparison` identify this development output. Both manifest
hashes, normalized evidence and declared contexts accompany results. Exit 0 means
comparison completed, including not-comparable/unknown states; exit 2 means
invalid/incomplete input or command usage. Lab `build` now also uses exit 2 for
invalid input (previous development code was 1). No policy failure exit is
implemented; these observations never authorize an automatic release.

The loader reads only the named manifest and report, enforces the shared
20 MiB/file and 100 MiB collection limits, and rejects traversal, absolute paths,
symlinks, unsupported versions and hash mismatch. Adapter limits include 64 JSON
nesting levels, 1,000 rule results per group, 10,000 total nodes, bounded text and
frame/shadow selector paths. Unsupported results fail visibly; the adapter never
silently omits malformed observations. Raw HTML, check payloads and help URLs
are excluded from normalized output. Description/help strings are plain text;
future consumers must never interpret them as HTML or terminal control commands.

## Interpret the observations

Scenario, environment and scope fingerprints must all match. Otherwise raw
normalized evidence remains available but all lifecycle labels are withheld.
Exact rule ID plus structured target path identifies a node; frame/shadow
boundaries remain distinct. No fuzzy selector normalization is attempted.

- `persistent`: both reports observed a violation at the same identity. Severity
  or wording changes remain visible in baseline/candidate data.
- `newly_observed`: candidate violation, with baseline coverage for that rule and
  no incomplete evidence preventing comparison.
- `resolved_observation`: baseline violation with explicit candidate passing or
  inapplicable coverage for that rule and no contrary incomplete evidence.
- `unknown`: incomplete node, missing rule coverage or ambiguous incomplete rule
  coverage. Missing reports fail rather than becoming empty passing reports.

A renamed/removed DOM node may look like a resolved/new pair. A resolved
observation is not proof of a fix, and matching is not proof of node equivalence.
An empty findings list does not establish accessibility conformance or audit
completeness. Accepted reports can represent only the supplied state. Scope
declarations are not attested; malicious or inaccurate metadata can mislead a
reviewer. Human equivalence/suppression with expiry is not implemented yet.

## Privacy, CI and verification

Raw axe output contains DOM snippets, selectors, page URL and potentially user
data. Normalization does not anonymize the original report. Collect only
approved synthetic data and review raw artifacts before sharing. No production
credentials are needed. Run untrusted revisions in secret-free ephemeral CI
jobs; do not publish fork artifacts automatically or execute fork collection
scripts with deployment/publishing secrets. Use explicit baseline commits and
identical pinned environments, retain bounded artifacts for seven days, and
rebuild a missing baseline. Never update baselines merely because a PR fails.

`tests/axe-collection.spec.ts` runs the real installed engine on a synthetic
control before/after naming it. Chromium/WebKit passed locally; Linux CI must
verify Firefox too. Unit/filesystem/subprocess tests exercise incompatible
versions, incomplete coverage, target changes, hash mismatch, unsafe paths and
bounded malformed-input diagnostics. `fixtures/axe/synthetic.json` is original
MIT synthetic test data, not a measured audit. This local integration is not an
independent repository pilot; that release gate remains open.

## Build a portable axe packet

```sh
npm run cli -- build-axe --baseline artifacts/baseline --candidate artifacts/candidate --out artifacts/axe-packet
```

The output contains `packet.json` and content-addressed raw JSON under `assets/`.
Keep the entire directory together. Input and output must not overlap; output
must be new. A sibling lock and staging-directory rename preserve existing
outputs on failure. Use stable trusted parent directories, as for lab build;
this is not a sandbox against hostile concurrent filesystem changes. Leftover
staging/locks after abrupt termination require confirming the builder stopped
before removal. No output is written until both collections validate.

The separate `releaseproof-axe` kind, schemaVersion 1, adapterVersion 1 records
both contexts and raw manifest/report hashes. IDs hash the deterministic packet
bytes. `verifyAxePacket` reconstructs observations from bounded hash-checked raw
assets; it rejects conflicting contexts or references and never accepts supplied
lifecycle results. All assets can be moved without retaining source directories.
The stdout comparison is informational and includes explicit mismatch/unknown
states. Exit codes match `compare-axe`; no configured release policy exists.

The current lab viewer rejects axe packets visibly. Combined lab/axe packets and
axe review UI remain unfinished; this command does not claim either capability.
Raw HTML and URL payloads remain in copied original reports even though excluded
from normalized observations. Review every raw asset before sharing; hashing is
integrity checking, not anonymization, identity attestation or safe-release proof.

Structural contracts are exported at `schemas/axe-packet-v1.json` and
`schemas/axe-collection-v1.json`; regenerate with `npm run schema:export:axe`.
Drift tests compare them with the strict runtime validators. JSON Schema describes
shape only: use runtime verification for raw hash relationships, version binding,
resource limits and observed lifecycle reconstruction. Unknown fields/versions
are rejected. No prior axe packet version exists to migrate; future incompatible
changes require a new version and an explicit compatibility/migration policy.
