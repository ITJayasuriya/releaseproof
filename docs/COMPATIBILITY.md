# Evidence compatibility and lab comparison policy

3 December 2026. These are internal alpha contracts, not a released CLI API.

| Input                            | Accepted today                                                                                                                                      | Rejection / missing behavior                                                                                 |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Normalized lab run               | schemaVersion 1; `schemas/lab-run-v1.json` plus runtime validation                                                                                  | Unknown fields/versions, duplicate sample source IDs, invalid provenance or negative/non-finite metrics fail |
| Lighthouse JSON                  | Exactly 13.6.0; numeric LCP, CLS and TBT audit subset                                                                                               | Other versions, wrong units, malformed numeric audits, runtime failures and JSON above 20 MiB fail           |
| axe-core JSON                    | Exactly 4.14.1; bounded four-group observation subset and local `compare-axe` CLI                                                                   | Other versions, missing groups, execution errors and ambiguous results fail; [axe guide](AXE.md)             |
| Lab packets                      | Internal `releaseproof-lab` schemaVersion 1, hash-verified local import                                                                             | Unsupported or forged packet evidence fails; see [viewer guide](VIEWER.md)                                   |
| Screenshot collections / packets | Static RGB/RGBA PNG or bounded profile-free baseline JPEG; Playwright 1.65.1 / 1.64.1 declarations; `build-screenshots` and local Node verification | Profiled/progressive JPEG and browser screenshot import unsupported; [screenshot guide](SCREENSHOTS.md)      |
| Axe packets / viewer             | Internal `releaseproof-axe` version 1; verified local import and lifecycle inspection                                                               | No combined lab/axe/screenshot packet yet; [axe guide](AXE.md)                                               |

The adapter takes a JSON string; callers must bound file reads before loading it.
It also checks UTF-8 size before parsing. Standard Lighthouse metadata and other
audits are ignored, never executed or rendered. Audit modes `error`, `manual` and
`notApplicable`, and absent audits, produce no number and retain an explicit
unavailable reason. Unknown modes fail. Valid zero is preserved. LCP/TBT require
`millisecond`; CLS requires `unitless`. TBT is lab total blocking time, not INP.

`readLighthouse` extracts measurements and collection time; it does not establish
that reports share a browser, runner or measurement configuration. Integration
must bind each report to collected revision/scenario/environment provenance and
verify that binding. Caller-supplied metadata alone is not verified provenance.
The local collection loader and lab packet verifier now implement hash binding
and bounded filesystem/import validation. The static viewer works locally but
publication is blocked; the existing public deployment remains a setup page.
See [COLLECTIONS.md](COLLECTIONS.md) and [AXE.md](AXE.md) for supported boundaries.

`compareMetric` runtime-validates both lab runs. Scenario ID, route label and state
must match, followed by all environment fields (browser/version, runner, viewport,
device scale, locale, theme, tool version and settings fingerprint). A mismatch
returns `not_comparable` with raw available samples and suppresses the delta.
Missing metrics return `incomplete`, even if five other samples are available.
Fewer than five complete samples per revision also return `incomplete`.

Comparable results contain original samples, median, minimum, maximum and an
informational median difference in original units. A zero baseline yields no
percentage. A percentage outside the finite numeric range returns `incomplete`
with reason `numeric_range`, retaining raw summaries and withholding deltas. Five samples is a review rule, not statistical confidence; overlapping
ranges and noisy runs still need human interpretation and repeat collection.
There is no release safety badge or automatic performance CI threshold.

## Fixture provenance and reproduction

`fixtures/lighthouse/numeric.json` is an original synthetic minimal report subset
under this repository's MIT license, not a real measured Lighthouse run. Its
values test a valid zero, milliseconds and unitless extraction. Tests mutate it
to exercise missing/error audits, incompatible units/versions, invalid numbers,
runtime failure, malformed JSON and the byte limit. The installed Lighthouse
13.6.0 metric audit sources were inspected to confirm units. Full collected LHR
fixtures and independent integration are still required before releasing support.

Run `npm run check`, `npm test`, `npm run build`. Schema regeneration instructions
and JSON Schema's cross-record limitations are in `schemas/README.md`.
