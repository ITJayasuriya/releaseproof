# Status

4 December 2026 — lab/axe viewers, PNG/JPEG CLI packets and browser asset staging implemented locally.
Publication remains blocked; alpha integration and v1 unfinished.

## Delivered

- Runtime version-1 lab schema: revision/environment provenance, bounded samples,
  unknown-field/version rejection and unique source IDs.
- Informational comparison: raw samples, median/range, five-complete-sample rule,
  scenario/environment mismatch and missing metric states. Zero baseline has no
  percentage. Numeric overflow is incomplete, not an infinite delta.
- Bounded Lighthouse 13.6.0 numeric LCP/CLS/TBT adapter, with explicit unavailable
  reasons and rejection of unsupported versions/units/runtime failures.
- Versioned structural JSON Schema, regeneration/parity test, synthetic fixtures
  and compatibility policy. Runtime source-ID uniqueness cannot be expressed by
  the exported structural schema; the runtime validator remains authoritative.

## Verification and review

Implementation head `ff2a579`: check, 42 domain tests and production build passed.
Local Chromium/WebKit setup and automated axe smoke: 2 passed. These smoke tests
cover the existing setup page, not a product workflow. Local Firefox remains
unrun due to its documented startup issue; Linux CI must cover all three engines.

Ponytail and Thermo-Nuclear branch review applied: closed adapter score-mode
boundary replaced string fallback handling; no generic registry or wrapper layer
added. Review found and fixed overflowing even medians/percentages, with regression
coverage. Lighthouse units verified against installed 13.6.0 audit sources. No
real Lighthouse measurements, human review feedback or statistical claims made.

Original writer chat was verified idle before reclaiming its stale shared-server
PID lock. Recovery retained the day's target of five commits and preserved work.
Two earlier commits plus three recovery commits comprise the day's goal.

## Integration and next action

Implementation [PR #13](https://github.com/ITJayasuriya/releaseproof/pull/13) merged as
`919f87aa98fe661f0f58c0dd20be5bbf1846acab`
from `build/lab-evidence-contract`, tested at
`ff2a579696cf53c5d6154578546a1fdf41d2ab54`. Required quality CI passed:
check, 42 domain tests, build and 3 Linux browser setup smoke tests. Run: https://github.com/ITJayasuriya/releaseproof/actions/runs/45608039615.
Owner directly approved the merge and gave standing authorization to merge
necessary reviewed PRs after required checks without asking again. The merge
respected normal branch protection; the merged source tree equals the tested
head. The daily implementation goal is complete; alpha/v1 gates remain open.
No deployment needed for this domain-only work. Live setup remains at
https://isuru-releaseproof.pages.dev; it has no product workflow yet.

Next: safe bounded filesystem inputs and report-to-provenance binding, packet
manifest/CLI generation, then static summary/raw sample viewer to complete M1.
Remaining v1: axe observations, screenshot masks/diffs, local import,
annotations/exports, independent CI integration, packed CLI install, resource and
security hardening, accessible browser journeys, release/publisher verification.

Three-maintainer discovery observation and real pilot evidence remain unavailable.
Proceed with synthetic engineering work without claiming demand validation.
Deadline remains 5 January 2027; interruption and recovery did not complete an
extra delivery day or move the deadline. No credential blocker for current work.

## PR readiness and next scheduled implementation

The owner requested maintenance after completing the daily product goal. Keep the
five product commits and commit target unchanged; dependency integration and
handoff documentation are separate maintenance, not an extra delivery day.

- PR #1 (checkout) merged as `ef815d4` after fresh required quality run
  [45623790958](https://github.com/ITJayasuriya/releaseproof/actions/runs/45623790958).
- PR #2 (setup-node) merged as `29fbc70` after fresh required quality run
  [45624296377](https://github.com/ITJayasuriya/releaseproof/actions/runs/45624296377).
  Its adjacent workflow-line conflict was resolved in an isolated worktree using a
  normal merge commit, preserving both reviewed pins; no force push. That temporary
  worktree was removed. Both CI runs cover install, check, 42 domain tests, build
  and all three Linux browser setup smoke tests. Both action definitions use Node
  24 and retain our required inputs. No registry authentication or publishing is
  configured in this workflow. No product UI or deployment changed.
- PR #3 (TypeScript 7): hold. Its `npm ci` failed with ERESOLVE because
  `typescript-eslint@8.73.0` requires TypeScript `>=4.8.4 <6.1.0`. Keep 6.0.3
  until compatible tooling is verified; do not force dependency resolution.
- PR #12 (external alpha proposal): hold as submitted. It changes only docs and
  browser tests, falsely marks M1 complete, has no CI checks and targets UI that
  does not exist. Its invalid-input test can skip the error assertions. A useful
  revision needs actual implementation, fixture-driven behavior tests and honest
  milestone status; it must not close #7 until the alpha gate is satisfied.

Tomorrow's first unit is bounded filesystem loading plus an explicit collection
manifest that binds raw report hashes to revision, scenario and environment. Read
only declared local inputs, reject traversal and escaping symlinks, and enforce
byte/file limits before parsing. Preserve unavailable metric reasons. Prove valid
zero, missing evidence, malformed/version errors and unsafe paths with fixtures.
Then build the normalized packet writer and CLI with atomic output that preserves
existing files on failure, followed by the static summary and raw sample table.
Do not claim verified provenance from caller-supplied labels alone.

Before writing tomorrow: read RUN-STATE and check the writer lock, use current
main, keep the existing lockfile and run the required checks. Final handoff is
committed through a separate documentation PR so the local checkout can be clean. There is no need to
create another schedule or change the deadline.

## 26 November — collection implementation in progress

Daily target selected once: three coherent commits. Bounded declared-file reader
implemented with 20 MiB JSON/100 MiB collection limits, strict UTF-8, nesting cap,
regular-file enforcement and rejection of traversal and symlink inputs. Nine
boundary tests passed, including cumulative resource limits. No UI/deployment
changed. Next: manifest/hash binding and atomic packet output. Alpha remains open.

Collection contract now binds report byte hashes to a strict versioned revision,
scenario and environment declaration. Duplicate IDs, paths and hashes are rejected
rather than counted as additional samples. Report tool-version disagreement,
malformed/unsupported reports and altered bytes fail explicitly; unavailable
metric reasons survive normalization. All 61 domain tests and check passed.
Hashes verify bytes, not independent measurements or truth of caller metadata.

Development lab packet CLI now works from Node 24 (`npm run cli -- build ...`):
normalized schema-versioned packet, raw report/manifest assets under SHA-256 names,
deterministic ID, explicit unsupported axe/screenshots, staged directory output,
cooperating builder lock and no overwrite of existing output. Two five-sample
synthetic fixture collections exercise the real CLI. See [COLLECTIONS.md](COLLECTIONS.md)
for contract, exact command, recovery and stable-directory limitations.

Ponytail/Thermo-Nuclear branch review kept filesystem reads, collection validation,
packet writing and CLI errors in focused modules with no adapter registry or new
dependency. Fixed parse errors that could echo raw JSON contents; subprocess
regression proves secret-like malformed input is not echoed. Hash duplication is
rejected rather than counted as independent sampling. No independent reviewer or
real performance measurements claimed.

Check, 67 domain/integration tests and build pass on this branch. Local
Chromium/WebKit setup+axe: 2 passed after retry with permission to bind the test
port (initial sandbox EPERM was not a product failure). Local Firefox unrun.
Required Linux CI and PR integration are next. PRs #3/#12 heads remain unchanged
and retain their prior blockers. Issues #4–#9 remain open; this is partial M1 work.
Next: static summary/raw sample viewer and strict packet import/hash verification,
then axe and screenshot workflows. Full remaining v1 scope above still applies.
No npm publication or deployment; public setup page has not been replaced.

## Current handoff — 26 November

Today's retained target of three implementation commits is complete: `67775bf`
(bounded reader), `cac7b4d` (collection binding), `0a58b20` (lab packet CLI,
fixtures and docs). [PR #15](https://github.com/ITJayasuriya/releaseproof/pull/15)
merged normally as `e9e259fc4ac16cb38c9fc56a105fae776a0787de` after rechecking
its exact reviewed head `0a58b206985a9d3172ebf1dc76922d89a155e7a2`.
Required quality [run 45860621099](https://github.com/ITJayasuriya/releaseproof/actions/runs/45860621099)
passed install, check, 67 domain/integration tests, build and all three Linux
browser setup smoke tests (Chromium, Firefox, WebKit). Earlier local Chromium/
WebKit setup+axe: 2 passed; local Firefox remains unrun. Browser smoke is not
packet-viewer coverage. Fetched main equals the merge SHA and its full tree equals
the tested head. No source changed after CI, so tests were not repeated.

Ponytail/Thermo-Nuclear recovery review re-read the changed implementation and
regressions: focused bounded reader/collection/packet/CLI modules, no dependency
or workflow changes, and no new blocking structural findings. Earlier review
resolved payload exposure and duplicate-hash sample inflation. No independent
review approval claimed. Held PRs #3/#12 remain outside this integration.

No deployment or npm publication. The earlier live desktop inspection found the
unchanged public setup marker. This recovery only integrated completed work;
no new product work, daily target reroll or padding commit. Final checkpoint and
merge evidence remain local for the next meaningful implementation commit.

Next: static summary/raw sample viewer and strict hash/relational validation on
packet import, followed by axe and screenshot evidence. Issues #4–#9 remain open;
M1/alpha and full v1 are incomplete. Remaining v1 scope and missing human feedback
are documented above; no credential blocker for the next unit. Deadline remains
5 January 2027.

## 27 November — verified viewer boundary

Browser-safe packet/collection contracts now share the CLI validators without
Node imports. The verifier checks content hashes, reconstructs samples and
unavailable reasons from raw Lighthouse evidence, and rejects forged normalized
values or missing assets. Bounded JSON rejects excessive nesting and bad UTF-8.
76 tests pass; check passed. No dependency changes or deployment. Next: bounded
local selection, then summary and raw sample UI. Daily target retained: five.

Bounded loose-file selection now checks filenames, duplicate names, file count and
aggregate bytes before reading. Cancellation and missing assets fail explicitly.
Check and 78 tests passed before UI wiring. Next: summary UI/browser journeys.

Summary UI now exposes baseline/candidate revisions, environment details, explicit
comparison states, medians/ranges and accessible raw-sample tables. No imported
HTML or external URLs execute. Check, 78 tests, build and four real CLI-to-browser
Chromium/WebKit journeys passed after authorized localhost sandbox retry. Desktop
Chromium and mobile WebKit screenshots inspected; axe passed, focus after import
verified, offline loose-file import and clear/error recovery passed. Firefox local
unrun; Linux CI required. Initial JS 98.72 KiB gzip. Next: built-in synthetic sample
and directory selection, then mismatch regressions and operating documentation.

Built-in synthetic packet and directory picker use the same verified import path
as loose files. Sample assets load only on demand and preserve hash-bound bytes.
Check/build pass; six local browser journeys pass. Sample data is explicitly
labeled synthetic; no real measurements or pilot evidence claimed.

## 27 November — integration readiness

Five coherent units delivered: verified packet boundary (`d1f9d2e`), bounded
selection (`d2c28da`), summary/raw samples (`7477bec`), synthetic sample/directory
import (`d6c54a9`), and mismatch regression/operations guide (this commit).
Check, 78 unit/integration tests, production build and 10 local Chromium/WebKit
journeys pass. Valid viewport mismatch and four-sample packets withhold all three
deltas while retaining raw evidence. Production entry JS: 100.62 kB gzip plus
lazy sample chunks; this is bundle evidence, not a lab performance measurement.

Ponytail/Thermo-Nuclear self-review found no remaining structural blockers: shared
Node-free contracts, one bounded verifier, direct file selection and focused UI
modules, no registry/wrapper framework or new dependency. Interface Design and
Better Typography applied; paired revision strips, slate uncertainty, tabular
values, natural headings and scrollable raw data. Review fixed cramped mobile
tables; desktop/mobile screenshots and axe verified. Large-import responsiveness,
manual assistive technology and local Firefox are not verified.

PR #16 replaces earlier #3 but still fails npm ci: typescript-eslint 8.74.0
requires TypeScript <6.1.0, incompatible with proposed 7.0.2. Required run
45868212518 failed before checks/tests; leave held. PR #12 still has no real
implementation and remains held. Issues #4–#9 remain open until acceptance and
human evidence are reconciled; no invented reviewer feedback.

Next: open this implementation PR, require Linux CI including Firefox, then merge
and deploy the checked viewer to the existing Pages project. M1 now has a local
CLI-to-viewer synthetic workflow; full alpha integration is pending CI/deployment.
V1 remains incomplete: axe/new-resolved-persistent findings, screenshot masks/diff,
annotations/export/persistence, independent collection/CI integration, packed CLI
and publisher setup, performance/security/a11y hardening, pilots and release.
Deadline remains 5 January 2027. No quota loss or credential blocker this run.

### Publication blocker

Automatic approval review rejected the implementation push twice. Read-only
GitHub connector verification confirms authenticated owner/repository and push
permission; review still requires direct user authorization to publish this
branch rather than accepting the saved automation prompt. Requested approval for
`build/lab-viewer` to the existing `ITJayasuriya/releaseproof` remote and opening
the implementation PR. Do not bypass or retry until that input arrives.
Five local implementation commits are preserved. No PR, CI run, merge, deployment
or npm publication was created for this branch. Final checkpoint records exact
head after commit; required Linux CI remains unrun. Live Chromium screenshot
confirms the existing development setup page, not this viewer.

Next permitted step is publication after direct approval, then exact-head CI,
normal protected merge and deployment. Deadline is unchanged; integration time
is blocked, not a completed delivery day. The local end-to-end feature work is
complete for this daily goal. Native keyboard sample-disclosure activation also
passed in the final 10 local browser journeys. No additional daily work/commits
are needed to meet the target.

### 27 November — bounded recovery triage

Recovered at 2026-11-27T15:59:10.562877+00:00. No prior writer lock found; acquired and released
repository lock for checkpoint only. Exact local head remains `e4f6f7c43d95bc729a2c6a139ada3a5e52147a05`;
retained all five daily commits and target five. No new implementation, tests,
commits, publication or deployment; prior test evidence above remains historical.
PR #16 head `3546700` is unchanged and quality run 45868212518 still failed.
PR #12 head `7c5a0a3` is unchanged; workflow 45014582165 is action_required,
not passed. Neither is merge-ready; no fork execution authorized.

Earlier automatic approval rejection remains unresolved: direct owner approval
is needed to push build/lab-viewer and open its PR. No retry or bypass attempted.
Integration has remained blocked since the primary build; this invocation does
not complete another delivery day. Next remains approved publication, exact-head
Linux CI, protected merge and checked deployment. Original Jan 5 deadline and
remaining v1 scope above are unchanged. Final checkpoint/status edits remain
local for the next meaningful commit.

## 28 November — axe evidence boundary

Retained daily target: five. Viewer publication remains blocked by automatic
approval review; no push retry or bypass. Independent M2 work adds a bounded
axe-core 4.14.1 adapter: explicit four outcome groups, frame/shadow target
boundaries, unknown impact, rule-error and ambiguous/duplicate result rejection.
HTML/URLs/check payloads are not retained; imported messages remain plain text.
12 new adapter tests and TypeScript check passed. Synthetic fixture is original
MIT test data, not a measured accessibility audit. No CLI/packet/viewer axe
support yet. Next: conservative finding lifecycle matching and real-engine
collector verification. PR16/12 heads and failed/action_required checks unchanged.

Conservative axe comparison now matches exact rule/target paths, validates declared
revision/scenario/environment/scope, and withholds all lifecycle labels on mismatch.
Explicit passing/inapplicable coverage supports resolved observations; absent
rules and incomplete coverage remain unknown. DOM target changes may appear as
a resolved/new observation pair, never proof of a fix. Nine comparison regressions
and TypeScript passed; no fuzzy equivalence or policy gating added. Next: real
axe/Playwright collector verification.

Full-page Playwright helper uses a fixed options/scope fingerprint and the installed
axe-core 4.14.1 engine. Two actual Chromium/WebKit journeys collected unnamed/
named controls and verified resolved observations plus tool-version disagreement.
Localhost initially hit sandbox EPERM; authorized browser retry passed. Local
Firefox remains unrun. This exercises actual axe output, unlike the synthetic
unit fixtures. Caller metadata is declared, not independently attested. Next:
hash-bound filesystem collection loader and documented independent recipe.

Bounded axe collection loader binds a strict version-1 manifest to raw report
SHA-256, preserves raw bytes/manifest hashes and validates declared engine. It
reuses the canonical limited reader; undeclared files are ignored, traversal and
symlinks rejected. Eight filesystem integration tests passed, including changed
bytes, missing files and malformed/unsupported metadata. No packet format was
changed. Next: development CLI comparison and contributor collection recipe.

## 28 November — tested local delivery, publication still blocked

Five coherent local units: bounded axe adapter `1dcda3c`, conservative lifecycle
comparison `5303831`, real-engine Playwright collector `d6cb5aa`, hash-bound
filesystem loader `0c83cad`, and development CLI/guide (this commit).
`npm run cli -- compare-axe --baseline <dir> --candidate <dir>` now produces
hash-bound JSON observations without modifying inputs. Invalid CLI input uses
exit 2, including existing lab build; affected subprocess regressions updated.
See [AXE.md](AXE.md) for collection, interpretation, privacy and secret-free CI
boundaries. This is not a combined axe packet/viewer or independent pilot.

Full check passed, 109 unit/filesystem/subprocess tests passed, production build
passed, and all 12 local Chromium/WebKit journeys passed. Actual axe-core 4.14.1
was exercised on synthetic DOM states; no measured accessibility conformance
claim. Final source/worktree was tested before this documentation commit; exact
revision is recorded in RUN-STATE after committing. Linux CI/local Firefox remain
unrun. Viewer JS remains 100.62 kB gzip; no UI changes or new dependencies.
Ponytail/Thermo-Nuclear review resolved explicit-null impact fallback and repeated
rule scans using one coverage map per side; focused modules remain 41–117 lines.
No architectural blocker or fabricated independent approval. No unchanged-code
refactoring. No weekly audit due yet (delivery day four).

The browser connector could not start because system Chrome is absent; bundled
Chromium successfully inspected/screenshot the public setup marker at
https://isuru-releaseproof.pages.dev. No deployment, npm publication, remote push,
new PR or merge. PR16 head3546700 still has failed CI45868212518; PR12 head7c5a0a3
still action_required on45014582165. Neither is merge-ready.

Automatic approval review's earlier push rejection remains binding: direct owner
approval is needed to publish build/lab-viewer. No retry/bypass attempted. The
viewer has awaited publication since Nov27; this is integration delay, not quota
loss or an extra completed delivery day. Independent implementation continued;
original Jan5 deadline unchanged. Do not reroll today's target5 on recovery.
After approval: update PR body for accumulated viewer/axe scope, push, open PR,
verify exact-head Linux quality including Firefox, merge normally and deploy the
checked viewer. Combined axe packet/viewer support, screenshots/masks/diff,
annotations/local persistence/exports, scenario navigation, safe CI/baseline
lifecycle integration, independent sample/pilots, packed install/trusted publisher,
performance/security/accessibility hardening and release gates remain unfinished.

### 28 November — bounded recovery triage

Recovered at 2026-11-28T15:44:27.432291+00:00. No prior writer lock; acquired repository lock for
checkpoint only. Retained target five, all five completed local units and head
`3389e72344acb37c53605e4fa975e20035276e77`. GitHub connector confirms only
PRs #16/#12 open, unchanged heads `3546700`/`7c5a0a3`; CI runs
45868212518/45014582165 remain failure/action_required. Neither is merge-ready.
No implementation, tests, commits, publication or deployment repeated. Prior
109 tests/check/build and 12 local browser journeys remain historical evidence;
Linux CI/local Firefox unrun for this unpublished branch. No new review findings.

Automatic approval review previously rejected push because saved automation
authorization was not accepted as direct owner publication approval; no retry or
bypass. Next: direct owner approval for build/lab-viewer push and PR, updated
viewer-plus-axe PR body, exact-head Linux CI, protected merge, checked deployment.
Integration remains blocked since Nov 27; this is not another completed delivery
day. Jan 5 deadline and remaining v1 scope above remain unchanged. Checkpoint and
status edits intentionally uncommitted for the next meaningful work commit.
Own writer lock released at exit.

## 29 November — portable axe packets in progress

Daily target selected once: four. Existing viewer publication rejection remains;
no retry or bypass. PR16 retains failed CI45868212518; PR12 retains
action_required45014582165, unchanged heads and prior substantive blockers.
Extracted the existing atomic packet output writer for both evidence kinds and
moved the axe collection contract to a browser-safe module. Existing lab v1 bytes,
no-overwrite, output isolation and cleanup behavior retained; 15 affected tests
passed. No dependency or workflow change. Next: axe packet contract, verification,
CLI generation and regression tests. Combined evidence/viewer remains pending.

Portable standalone `releaseproof-axe` v1 contract and builder now preserve raw
content-addressed report/collection assets. Browser-safe verification reconstructs
findings, validates metadata/version/hash relationships, deduplicates assets and
withholds lifecycle labels on scope mismatch. Nine new tests cover roundtrip,
portability without source directories, deterministic output, tampering, unknown
versions/fields, missing assets, mismatch and output preservation. Check passed.
Lab-only viewer visibly rejects this separate kind; combined viewer integration
is still pending. Next: CLI command and exported structural schema.

Development CLI `build-axe --baseline <dir> --candidate <dir> --out <new-dir>`
now emits portable packet.json/assets plus informational stdout. Real subprocess
regression proves roundtrip and malformed-input exit2 without payload exposure or
partial output. Existing compare-axe/lab commands preserved. All119 tests and
check passed. Privacy and recovery instructions in AXE.md distinguish normalized
text from sensitive original DOM/URL payloads. No npm publication or UI claim.

## 29 November — tested portable axe delivery

Four coherent local units delivered: shared atomic output/browser-safe collection
contract (`0c013d1`), portable axe packet/revalidation (`0eaf6fd`), development CLI
and privacy/recovery guide (`52b81df`), strict exported structural contracts and
drift coverage (this commit). Target four retained; no publication retried.
Check,121 unit/filesystem/subprocess tests,build and12 Chromium/WebKit browser
journeys passed. Initial localhost/browser sandbox failures were infrastructure
restrictions; authorized retries passed. Firefox remains unrun locally; required
Linux CI is blocked on branch publication. Viewer bundle unchanged100.62kB gzip.
Live Chromium screenshot inspected: public setup marker unchanged, no deployment.

Ponytail/Thermo-Nuclear self-review checked the entire daily diff: shared writer
removes duplicated staging/locking logic, browser contract has no Node imports,
raw hashes/context reconstruct findings, direct CLI dispatch, no dependency or
workflow changes. Removed duplicate axe parsing from verifier; canonical comparison
still validates adapter/tool agreement. No structural blocker or independent
approval claimed. JSON Schema exports cover shape only; runtime integrity checks
remain mandatory. No UI changes, so no new design review/screenshot journeys.

Next: direct owner approval for push of `build/lab-viewer` and implementation PR;
update PR description for viewer, axe collector/comparison and portable packets,
require exact-head Linux CI, protected merge, checked deployment. Earlier automatic
approval review rejected publication because saved automation authorization was
not accepted as direct owner input; no bypass. Integration has been blocked since
Nov27 (third daily build awaiting publication), reducing integration/feedback time.
Deadline remains Jan5; this is local progress, not a completed integrated day.

Independent next feature: combined lab/axe packet and accessible axe findings UI.
Standalone axe packets remain visibly unsupported by the lab viewer. Remaining
v1: combined evidence/scenario navigation, screenshots/manifests/masks/diffs,
annotations/local persistence/exports, independent sample integration and actual
secret-free CI/baseline lifecycle, packed CLI/trusted publisher, resource/security/
a11y/performance hardening, pilot evidence and release verification. No quota loss,
no npm publication and no claimed v1 completion. Final checkpoint records exact
commit after commit creation and remains intentionally dirty for recovery.

## 29 November — bounded recovery triage

Recovered at 2026-11-29T15:49:17.507525+00:00. No existing writer lock; own atomic lock acquired
and released. Reconciled all four retained daily SHAs with actual history; head
remains `42ef71ced5adf20fe854f21a55d6c88276c9d006`, matching last tested revision.
No target reroll, duplicate units, new implementation commits or repeated tests.
Earlier check/121 tests/build/12 local browser passes remain historical evidence;
Linux CI for the implementation branch remains unavailable until publication.

Open PRs now #12/#17/#18. Dependabot closed #16 as superseded, not merged.
#18 head `9df3e4c` failed quality run46270858843 at npm ci; remaining checks
were skipped. Proposed TypeScript7 still conflicts with typescript-eslint8.74
peer <6.1.0; do not force install. #12 unchanged `7c5a0a3` remains
action_required45014582165 with prior implementation/test blockers.
#17 head `68494a6` changes only React Router8.5.2 to8.5.3 and integrity pins;
quality run46270734201 passed install/check/tests/build/all Linux browsers.
Reviewed actual diff and supplied upstream patch notes; no structural change.
Router has no imports in current src/tests, so this unused dependency patch does
not unblock required behavior and is deferred, not merged to clear the queue.

Automatic publication rejection remains binding; no push/PR/deploy retry or
bypass. Direct owner approval for build/lab-viewer push+PR remains next action,
then exact-head Linux CI/protected merge/deploy. Integration blocked sinceNov27;
Jan5 deadline unchanged, v1 unfinished. No new live/browser check, no npm publish,
no quota loss or extra completed day. Status/checkpoint remain intentionally
uncommitted for the next meaningful implementation commit.

## 30 November — axe import boundary

Daily target selected once: three coherent commits. The local picker now dispatches
lab and standalone axe packets through their existing strict verifiers; it never
trusts serialized findings. Regression coverage exercises filesystem-built axe
packets, altered assets and unsupported kinds/versions. 122 tests passed. Existing
lab behavior remains supported. Publication rejection from Nov27 remains binding;
no push retry, PR, merge, deployment or npm publication. Next: accessible axe
inspection, mismatch/unknown states and real CLI browser coverage.

Axe inspection now shows paired provenance, exact-target lifecycles and unknown
reasons, rule coverage, raw observation disclosures and a native lifecycle filter.
Mismatches withhold counts while retaining each side's observations. HTML-like
report text is inert. Check/build and all16 Chromium/WebKit journeys passed
(after authorized localhost sandbox retry); desktop Chromium/mobile WebKit
screenshots inspected and automated axe passed. Review simplified repeated
filtering and widened mobile count labels. No dependencies/workflows changed.
Local Firefox, Linux CI, manual assistive technology and large-packet performance
remain unverified. Next: bundled reproducible axe sample through the same importer.

The bundled axe sample now demonstrates all four lifecycles through the same
verified importer, with reproducible original MIT source collections and honest
synthetic metadata. Sample switching resets filters. All18 local Chromium/WebKit
journeys passed, including axe sample and existing lab paths. 122 unit/integration
tests passed; final build/check follow fixture refresh. Initial JS about103.44kB
gzip (bundle evidence, not a measured performance claim).

Ponytail/Thermo-Nuclear self-review kept lifecycle computation in the existing
comparison module and packet verification in existing boundaries; the UI only
presents typed results. Removed duplicate filtering; used native select/details
and preserved frame/shadow target boundaries. Desktop/mobile screenshots checked;
mobile count labels widened and native select has44px minimum height. No
independent review or human pilot claimed. No weekly whole-project audit claimed
in this run (day6); next primary day should assess pace and audit the whole project.

PR triage: #12 unchanged7c5a0a3 remains action_required and lacks implementation;
#18 unchanged9df3e4c still fails CI (TypeScript7/linter peer incompatibility);
#17 unchanged68494a6 is green but unused routing dependency remains deferred.
No PR is ready and necessary to merge for this feature. No publication retry.
Integration has been blocked sinceNov27; deadline remainsJan5 with reduced
integration buffer. Software v1 and external pilot evidence are incomplete.
Next: owner-approved push/PR, exact-head Linux CI, protected merge and deployment;
independent critical path: combined evidence manifest, screenshots/masks/diff,
annotations/JSON-Markdown export, independent CI/baseline integration, packed CLI,
security/performance/accessibility hardening and verified publishing/release.

Final check/build passed after sample byte refresh. Live Chromium inspection confirms
the unchanged setup page at https://isuru-releaseproof.pages.dev; no deployment.
Three meaningful commits fulfill the retained target; publication remains blocked
and this is not recorded as an integrated completed delivery day.

Final tested source revision: `0867665433eb2a51882a6fad4ad985a572401900`. Commits: `12bedc9`,
`4d48063`, `0867665`. Check, 122 tests, build and 18 browser journeys passed
on its source content; no code changed afterward. Exact-head handoff documentation
remains local for the next meaningful commit. Writer lock released on exit.

## 1 December — screenshot evidence foundation

Daily target selected once: three coherent commits. Strict version-1 screenshot
collection schema now requires revision/scenario/environment, pinned Playwright
capture settings, fonts fingerprint, image hash/dimensions and explicit reasoned
masks. Runtime rejects oversized images, duplicate masks and out-of-bounds masks;
structural JSON Schema is exported with a parity test. Two focused tests passed.
No screenshot packet, CLI or viewer support is claimed yet. Next: safe binary
loading and bounded PNG decode, then conservative mask-aware comparison.

Shared bounded byte loading now serves JSON and image inputs through the existing
path/symlink/regular-file and cumulative-budget checks. Screenshot loading checks
hashes and declared dimensions before bounded PNG decode. Only non-interlaced
8-bit RGB/RGBA PNG is supported by this first boundary; JPEG and other PNG modes
remain explicitly unsupported, not silently normalized. Preflight blocks animation,
chunk abuse, decompression overrun and dimension bombs before pngjs decode.
Fifteen focused filesystem/contract/image tests and check passed before the final
inflation/animation regression was added. Next: full tests and visual comparison.

Screenshot comparison now uses pixelmatch 8.0.0 with recorded threshold/AA
settings, a union mask bitmap, unmasked pixel denominator and visible violet
mask regions in the diff. Fully masked images are incomplete; scenario,
environment, capture, dimensions and mask mismatches withhold ratios. Original
images remain intact. This is domain logic, not yet a screenshot CLI/viewer.
Check, 138 unit/filesystem/subprocess tests and build passed; all 18 existing
Chromium/WebKit browser journeys passed after approved localhost sandbox retry.
Local Firefox and required exact-head Linux CI remain unrun. Initial JS remains
103.44 kB gzip; no large-packet performance measurement claimed. Live Chromium
inspection confirmed unchanged setup page; no deployment or npm publication.

Day-seven whole-project Ponytail/Thermo-Nuclear self-review and pace assessment:
[QUALITY-AUDIT-2026-12-01.md](QUALITY-AUDIT-2026-12-01.md). Resolved canonical
reader duplication, overlapping-mask counts and decoder resource hazards; no
remaining blocking structural findings in reviewed scope. No independent human
review claimed. See [SCREENSHOTS.md](SCREENSHOTS.md) for limits and next gates.

PR12/17/18 heads and CI unchanged: action_required/success/failure respectively.
PR12 lacks implementation, PR18 TypeScript 7 violates linter peer bounds; unused
router PR17 remains deferred. Prior automatic approval rejection still blocks
pushing this implementation branch and opening its PR pending direct owner
approval; no retry or bypass. Integration buffer lost since November 27; January
5 deadline unchanged. Local daily units complete, integrated alpha/v1 incomplete.
Next: approved publication, Linux CI/protected merge/deploy; local screenshot
packet/CLI/viewer, JPEG and combined evidence/scenario workflows, then review
persistence/export, independent CI/baseline integration, packed CLI/publisher,
hardening, actual feedback and release gates. Final checkpoint remains dirty to
record exact final commit without padding history. Writer lock released on exit.

## 1 December — evening recovery triage

At 2026-12-01T16:08:17.320864+00:00, reconciled checkpoint against actual Git history: all three
local daily units already committed (b13817a, c92ef1b, b17fdb0), source head
unchanged. No writer lock was present. Bounded checkpoint lock acquired/released.
GitHub connector confirms PR12/17/18 heads and CI remain unchanged at the
recorded action_required/success/failure runs; no necessary merge-ready PR.
No duplicate implementation, target reroll, new commits, tests or deployment.
Prior 138 tests/check/build and 18 local browser journeys remain historical
evidence; exact-head Linux CI is still unrun. Publication approval blocker is
unchanged and was not retried. Daily local work complete; state remains
blocked_other because integration is unfinished. Next: direct owner approval
for branch push/PR, then Linux CI/protected merge/deploy. Next primary local
unit remains screenshot packet/CLI/viewer, JPEG and combined evidence.
January 5 deadline and remaining v1 scope above are unchanged.

## 2 December — binary packet output

Daily target selected once: two coherent commits. Shared atomic packet writer now
accepts content-addressed JSON/PNG asset names, rejects traversal and unsupported
extensions before creating output, and preserves exact binary bytes. Lab/axe
builders retain their existing `.json` asset layout. All 143 tests passed;
checkpoint formatting corrected before check. No UI/dependency/workflow change.
Next: screenshot packet builder/CLI with mask-aware comparison and portable assets.
Prior branch publication auto-review blocker remains; no push retry or bypass.

## 2 December — portable screenshot packets

Second daily unit adds `build-screenshots`, strict versioned packet/JSON Schema,
content-addressed original PNG/manifests and generated mask-visible diff PNG.
Local Node verification works after deleting both input directories, checks every
referenced hash and manifest/image binding, and recomputes the exact derived diff.
Mismatched evidence and fully masked inputs retain explicit states with no ratio
or diff. CLI stdout contains counts/config/masks, not a serialized binary buffer.
Unknown fields/versions, tampering, missing assets, unsafe output and malformed
input fail explicitly without raw-payload error disclosure or partial output.

Check and 159 unit/filesystem/subprocess tests passed on the working source after
`372c2b5`; production build passed (entry JS unchanged 103.44 kB gzip). Existing
18 Chromium/WebKit journeys passed after approved retry for sandbox localhost /
Chromium process restrictions. These cover lab/axe, not screenshot viewer support.
Live Chromium screenshot inspected: public setup marker unchanged; no deployment.
Local Firefox, exact-head Linux CI, manual AT and large-workload performance unrun.
One initial regression expected the wrong bounded JSON error text; corrected the
assertion to the canonical parser diagnostic, then all tests passed.

Ponytail/Thermo-Nuclear self-review reused the canonical atomic writer, bounded
reader, collection parser/decoder and comparison engine. Review fixed per-file
output bounds (a derived PNG can exceed input size) and cached repeated hash reads
so deduplicated packets are charged once. No new dependency, UI, workflow or
adapter framework. Structural self-review found no remaining blocking findings;
no independent approval, pilot feedback or release-safety claim made.

Two meaningful local commits satisfy today's retained target of two; final exact
SHA is recorded in RUN-STATE after commit. PR12/17/18 and exact-head CI remain
unchanged: action_required / success / failure respectively. PR12 still lacks
implementation, PR18 has the TypeScript7 peer conflict, PR17 is unused and deferred.
No merge-ready necessary PR; no push/PR retry of the prior automatic rejection.
Direct owner approval to push build/lab-viewer and open its full-scope PR is still
needed, then required Linux CI, protected merge and checked deployment. Integration
has been delayed since Nov27 (five calendar dates by Dec2); no quota loss or new
schedule. Jan5 deadline remains, v1 is incomplete; local progress is not deployed.

Next critical path: browser screenshot validation/import and accessible inspection,
JPEG, combined scenario evidence; then local annotations/persistence/JSON-Markdown
export, independent safe CI/baseline lifecycle and dogfood without sibling edits,
packed CLI/trusted publisher, security/performance/a11y hardening, honest pilot
feedback and release gates. No mandatory scope removed to match commit counts.

## 2 December — recovery triage

At 2026-12-02T16:16:40.915356+00:00, reconciled retained target two and commits `372c2b5` /
`9bef9d7` against actual Git history. Both local units are already complete;
no duplicate implementation, tests, commits, target reroll or deployment.
No prior writer lock present; checkpoint lock acquired and released.
GitHub connector confirms PR12/17/18 heads and exact-head CI runs unchanged:
action_required / success / failure. No necessary merge-ready PR.
Prior branch push/PR automatic approval rejection remains unresolved; no retry
or bypass. State remains blocked_other, not completed_day. Existing 159 tests,
check/build and 18 local browser passes remain historical evidence; Linux CI
and screenshot browser workflow remain unverified. Next: direct owner approval
for publication, exact-head Linux CI/protected merge/checked deployment; next
primary local unit is screenshot browser import/inspection, JPEG and combined
evidence. January 5 deadline and all remaining v1 scope stay unchanged.
Checkpoint/status edits remain intact for the next meaningful commit.

## 3 December — JPEG input implementation

Daily target selected once: four coherent commits. Bounded JPEG decoder added
using installed jpeg-js, with preallocation frame dimensions, 16 MP/20 MiB input
bounds and 256 MiB decoder-accounted allocation cap. Single baseline scan,
8-bit grayscale/RGB only; EXIF/ICC metadata, progressive and CMYK rejected.
Four boundary tests pass; no new dependency. Next: manifest/packet integration.
PR12/17/18 heads and checks unchanged (action_required/success/failure);
none needs merging. Existing publication approval blocker retained.

JPEG now participates in the strict collection contract and portable CLI packets.
Original JPEG bytes use generated `.jpeg` names; diff remains PNG. Verification
chooses the decoder from the validated raw manifest, preserving hash and dimension
binding. CLI roundtrip survives source deletion; tampering and format lies fail.
165 tests and build pass. Initial integration test caught the writer's PNG-only
allowlist; the shared allowlist now permits JPEG without relaxing safe names.
Next: encoding mismatch state and actual browser JPEG capture verification.

Mixed PNG/JPEG pairs retain portable raw evidence but return `not_comparable: encoding`
without ratio/diff. This prevents lossy encoding artifacts from being presented as
frontend changes. 27 affected comparison/packet tests passed. Matching JPEG quality
still belongs in the declared environment settings fingerprint; bytes cannot prove
identical capture settings. Next: actual Chromium/WebKit capture integration.

## 3 December — verified handoff

Four local units delivered: bounded JPEG decoder (`bb2f5be`), portable JPEG packet
integration (`bfc4881`), mixed-encoding mismatch state (`5e6246b`), and browser-pixel
integration/compatibility documentation (this commit). Check, 168 tests and build
passed; 20 Chromium/WebKit journeys passed after approved localhost sandbox retry.
Initial direct browser JPEG tests exposed ICC metadata rejection in both engines;
the final regression explicitly normalizes actual PNG capture pixels to profile-free
JPEG via jpeg-js, and the guide records the direct-capture limitation. Unsupported
metadata is not silently stripped by the product. Local Firefox/Linux CI, manual
AT and large-workload performance remain unrun. Entry JS remains 103.44 kB gzip;
this is bundle size, not measured runtime performance.

Ponytail/Thermo-Nuclear self-review retained focused schema/decoder/collection/
comparison/packet ownership and the shared safe writer. Fixed the writer's format
allowlist and withheld cross-encoding ratios. No dependency, UI or workflow change,
independent reviewer, pilot or automatic release-safety claim. Actual captured
baseline/candidate fixtures and live setup screenshot were inspected. Chrome
DevTools could not find system Chrome; bundled Playwright Chromium verified the
live unchanged setup page at https://isuru-releaseproof.pages.dev instead.
No deployment or npm publication occurred.

PR12/17/18 heads remain unchanged with action_required/success/failure checks;
prior necessity/compatibility blockers remain. Publication is still blocked by
prior automatic approval review requiring direct owner approval to push
`build/lab-viewer` and open its full implementation PR. No retry or bypass.
Integration has been delayed since Nov27 (six elapsed calendar days); the Jan5
2027 deadline is unchanged. No quota loss. Local daily units are complete,
but the run remains blocked_other for integration, not a completed delivery day.

Next: approved branch publication, exact-head Linux CI, protected merge and checked
deploy. Independent local critical path: browser-safe screenshot verification/import,
visible masks and accessible side-by-side/diff/overlay/zoom, then combined scenario
evidence. Remaining v1 includes annotations/local persistence/JSON-Markdown export,
independent safe CI/baseline integration and portfolio dogfood without sibling writes,
packed CLI/publisher verification, security/a11y/performance hardening, missing human
feedback and release gates. Final checkpoint SHA update remains local for the next
meaningful commit; preserve it. Own writer lock is released on exit.

## 3 December — recovery triage

2026-12-03T15:50:35.797070+00:00 — Dec3 recovery: actual HEAD 3f202baf545dd15ff2a3dfd2c1fc9fd090fc0b2b and four recorded commits reconciled; open PR12/17/18 heads unchanged, exact-head CI action_required/success/failure. No necessary merge-ready PR; daily local goal already complete. Existing publication approval blocker retained; no retry, new implementation, tests, commits or deployment.
Prior check/168 tests/build/20 Chromium-WebKit passes are historical, not rerun.
Retained target four and blocked_other state; v1 and January 5 deadline unchanged.
Checkpoint/status edits remain for the next meaningful commit. Own lock released.

## 4 December — browser-safe screenshot boundary

Daily target retained: four. Portable screenshot asset verification now validates
packet/collection contracts, hash references, generated asset names and byte
budgets with browser APIs. It explicitly returns pixelVerification=unverified;
valid hashes alone cannot validate image contents or a generated diff. The shared
manifest parser preserves capture-version checks. 13 focused tests and TypeScript
passed. Next: reuse this boundary in the Node pixel verifier and bounded local
selection, then browser integration. No UI or deployment changed.

Open PR12/17/18 heads and exact-head checks remain unchanged: action_required,
success, failure. Prior review holds remain; no necessary ready PR. Publication
still needs direct owner approval after the earlier auto-review rejection.

The Node pixel verifier now uses the same portable integrity boundary, removing
duplicate asset/cache/hash orchestration. It still decodes originals and
recomputes exact diff bytes; forged diffs remain rejected. 18 packet regressions
passed. One existing assertion now expects the earlier, clearer reference-mismatch
error. Next: bounded screenshot file selection.

Shared local file selection preserves the existing lab/axe JSON-only allowlist
and adds explicit PNG/JPEG extension support for screenshot staging. Count,
per-file/aggregate bytes, duplicate names, missing files, changed sizes and
cancellation are checked without opening original collection paths. Check and
178 tests pass. The user-facing importer still rejects screenshot packets pending
pixel verification and accessible inspection; no partial green result is exposed.

### 4 December — tested local handoff

Four coherent units delivered: portable integrity (`bb2dbed`), shared CLI verifier
(`7a6cbe8`), bounded file reader (`098c971`), and real-browser staging integration
(this commit). Check, 178 unit/filesystem/subprocess tests, build and 24 local
Chromium/WebKit tests passed. Initial browser invocation stopped before tests at
localhost EPERM; approved retry passed. Entry JS103.47 kB gzip is bundle evidence,
not runtime performance. Local Firefox, Linux CI, manual AT and large-workload
performance remain unrun. No new dependencies, workflow changes or UI changes.

Ponytail/Thermo-Nuclear self-review removed duplicated Node integrity orchestration
and kept filesystem/decoding outside the browser graph. Explicit unverified pixel
state prevents byte-integrity checks masquerading as visual correctness. No
independent review or human feedback claimed. Staging API remains outside the
production UI until pixel validation and accessible inspection are complete.

No push/PR retry, merge, deployment or npm publication. Earlier automatic approval
review requires direct owner approval to push build/lab-viewer and open its full
implementation PR. Integration delay since Nov27 is seven elapsed calendar days;
Jan5 deadline unchanged, no quota loss. V1 remains incomplete: browser visual
inspection/masks, combined scenarios, local reviews/persistence/JSON-Markdown
exports, independent safe CI/baseline integration and dogfood, packed CLI/trusted
publisher, security/performance/accessibility hardening, feedback/release gates.
Next: approved branch publication/LinuxCI/merge/deploy; independently continue
bounded browser pixel verification and accessible screenshot workflow.

Live bundled Chromium text and full-page screenshot inspected: unchanged setup
marker at https://isuru-releaseproof.pages.dev. No product deployment claimed.

## 4 December — recovery triage

2026-12-04T14:54:55.323641+00:00 — Reconciled HEAD 6513eb9dc22c69255bd71c2f1227ea4ddfb46d11 and all four recorded
implementation commits; retained target four. Open PR12/17/18 have unchanged
heads and exact-head CI action_required/success/failure. Existing review holds
remain; no necessary merge-ready PR. No new code, tests, commits, deployment or
publication retry. Earlier check/178 tests/build/24 Chromium-WebKit passes are
historical, not rerun. State remains blocked_other pending direct owner approval
for branch push/full-scope PR after prior automatic approval review rejection.
Next independent feature remains bounded browser pixel verification and accessible
screenshot inspection. Integration delayed since Nov27; Jan5 deadline unchanged,
v1 incomplete. Checkpoint/status preserved for next meaningful commit. Own lock
released on exit.

## 4 December — owner-approved integration

The owner directly confirmed publication approval in this chat. The previous
automatic approval review blocker is resolved. Existing build/lab-viewer will be
pushed as one full-scope PR, followed by exact-head required Linux CI, normal
protected squash merge and revision-stamped deployment if all checks pass.
Daily implementation target remains four; integration documentation is separate.

Full-branch self-review revisited raw/hash/normalization boundaries, local file
selection, atomic output, bounded PNG/JPEG decoding and conservative axe matching.
No dependency lockfile or workflow change; no imported HTML/plugin execution.
Focused modules remain below 1,000 lines. Existing day-seven audit and subsequent
regressions cover structural remedies; no additional blocking finding identified.
The existing UI retains provenance/raw tables, explicit uncertainty, keyboard focus
and local-only import. No independent approval or full v1 claim is made.

Next: finish local validation, publish PR and verify exact-head Linux quality CI.

Integration validation passed: npm run check, 178 unit/filesystem/subprocess
tests, npm run build and 24 local Chromium/WebKit journeys. The initial browser
attempt could not bind localhost in the sandbox; approved retry passed. Desktop
Chromium axe and mobile WebKit lab screenshots inspected; no blocking layout
finding. Local Firefox/manual AT/large-workload performance remain unrun.

PR19 https://github.com/ITJayasuriya/releaseproof/pull/19 is open at
b7014215413ced84dc81a44acec5cc1c08c04a42. Push succeeded after direct owner
approval. Exact-head Linux CI pending; no merge or deployment yet. Codex and
codex-automation labels are unavailable in this repository.

### Firefox CI regression correction at the test boundary

Initial PR19 quality run47363449147 passed check/178 tests/build but failed
2/36 browser journeys: Firefox1572 crashed during axe after getByLabel.
[Upstream regression43967](https://github.com/microsoft/playwright/issues/43967)
documents this cross-world ARIA reflection crash. Current stable1.65.2 release
notes list advisory fixes, not the Firefox patch; no prerelease or browser override
was introduced. In the two axe-scanned journeys only, use existing field IDs and
assert the visible associated label. Keep every axe rule, engine, keyboard, focus,
offline, screenshot and error assertion; other journeys still use label locators.
This avoids the documented harness trigger without modifying product semantics.
Rerun exact-head full Linux CI; no red check is waived.

Correction validation: check/178 tests/build/24 local Chromium-WebKit journeys
passed. Review confirms only locator selection changed, with associated-label
assertions retained and all behavior/axe assertions enabled. Full Linux CI pending.

Linux run47371262848 still failed the same two Firefox axe scans (34/36 passed).
The first harness correction was insufficient: upstream43967 also identifies role
name lookups, not only getByLabel. The two axe-scanned journeys now use structural
selectors throughout, preserving focus/table counts/label text/keyboard/filter/
offline/axe assertions. Semantic locators remain exercised in separate journeys.
No browser preference, test skip, suppressed rule or product workaround added.

Complete locator correction passed check and all24 local Chromium/WebKit
journeys. Structural table/row selectors explicitly retain visible-only semantics
from the original role locators. Linux exact-head verification remains required.

Linux run47372025355 confirmed the structural selectors let both Firefox axe
scans pass; crashes moved to post-scan re-import/React updates. Run full axe scans
last, after offline re-import and restoring the same expanded evidence/filter
state. Both keyboard/offline interactions and full scans remain tested in all
engines; no product or browser settings changed. Required CI rerun follows.

### Final integration correction: known-good stable browser, original journeys

The harness workarounds were insufficient and are removed. Original tests are
restored byte-for-byte from b701421. The attempted official1.66 prerelease passed
26 Chromium/WebKit tests but failed TypeScript compatibility with axe's stable
playwright-core peer; it is not retained, cast around or forced. Pin stable
@playwright/test1.64.1, the last good release identified by upstream43967, with
matching browser binaries and a focused main-world ARIA reflection followed by
accessible-name lookup/click regression. No test skips, rule exclusions, browser
preferences or executable overrides. Move to a newer stable fixed release after
that regression passes. Upstream:
https://github.com/microsoft/playwright/issues/43967 and
https://github.com/microsoft/playwright/issues/44135.

Screenshot contracts accept exactly1.64.1 and the original1.65.1; real-browser
captures record the actual package version in capture/environment metadata.
Cross-version evidence remains non-comparable.

Dependency review found existing cross-spawn critical Windows argument injection
and Wrangler/ws high denial-of-service advisories. Update cross-spawn to7.1.0
within existing ranges and Wrangler to4.171.0 (Node>=22.12 compatible with Node24).
No force or peer overrides. Fresh complete validation and audit are required.
Sources: https://github.com/advisories/GHSA-ghv9-86vm-4v8m and
https://github.com/advisories/GHSA-37g9-w4hg-h9qr.

Aligned axe's direct playwright-core peer at1.64.1; npm ls confirms a single
compatible Page type/binary lineage. Check/178 unit-filesystem-subprocess tests/
build and26 local Chromium-WebKit journeys passed on stable1.64.1, including the
new upstream regression. npm install audit reports zero vulnerabilities.
Ponytail/Thermo-Nuclear self-review retained original tests, direct version pins
and exact capture compatibility; no casts/wrappers or special browser settings.
Linux exact-head39-journey verification remains required before merge.

Correction to the preceding local26-pass record: final local run completed
25/26 with a WebKit insufficient-sample import timeout. Focused unchanged retry
passed in698ms; complete2-worker rerun in progress. No failing assertion waived.
PR19 exact head dad4f76222b9371e318222ac721137d077099e97 is in Linux CI.

All26 local journeys passed at2workers. Linux47373895502 initial attempt passed
38/39, including ARIA regression and formerly crashing lab journey. One Firefox
axe import timed out before analysis; one unchanged-head failed-job rerun requested
to distinguish transient failure. No blind retry loop; repeated failure requires
diagnosis. Merge/deploy remain gated on exact-head quality success.

Stable-tooling Linux retry again passed38/39; the remaining30-second timeout
moved from Firefox initial import to WebKit offline re-import after axe and two
screenshots. Both include CLI generation, scan, focus/filters and repeated import
in one test. Give only those two heavy journeys a bounded60-second budget; all
assertions, engine coverage and assertion deadlines remain unchanged. No automatic
retries added. Fresh CI is required, and a repeat failure needs diagnostics.
