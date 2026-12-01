# Screenshot evidence boundary (development)

Implemented locally: a version-1 screenshot collection validator, bounded PNG
loader, mask-aware comparison engine and portable screenshot CLI packets. Viewer
import is not implemented yet; the current lab/axe formats still reject screenshots.
JPEG remains required v1 work. This is not a complete visual-review workflow.

A collection directory contains `screenshot-collection.json` and one declared
PNG. See `fixtures/screenshot.ts` for a synthetic manifest factory and
`schemas/screenshot-collection-v1.json` for its structural schema. Regenerate with
`node scripts/export-screenshot-schema.mjs`. Runtime validation also checks unique
mask IDs, mask bounds and the 16,000,000 pixel limit. The loader checks exact
SHA-256 bytes, declared/decoded dimensions and matching declared tool versions.
Hashes bind caller declarations to bytes; they do not authenticate the capture.

Capture compatibility is intentionally pinned to Playwright 1.65.1, disabled
animations, hidden caret, CSS pixel scale, explicit full-page setting and font
fingerprint. Supply a controlled runner/browser version, viewport, locale, theme
and settings fingerprint. A comparison with different scenario, environment,
capture settings, dimensions or mask definitions returns `not_comparable`, with
no changed ratio. Revision and collection timestamp are expected to differ.

PNG support currently covers static, non-interlaced 8-bit RGB/RGBA, plus sRGB,
gAMA and pHYs chunks. Palette/grayscale/16-bit/interlaced/animated PNG, JPEG and
SVG are rejected. Input signature, chunk bounds/count, dimensions and exact
inflated scanline size are checked before pngjs decode; decoded dimensions and
CRC checks remain enabled. No custom image decoder is implemented. Per-file
limit is 20 MiB; manifest plus image share a 100 MiB cumulative reader budget.
Only declared relative regular files are read. Ancestor/file symlinks and
traversal are rejected. Inputs must remain stable during reading, as documented
for other collectors; this is not a hostile shared-directory race sandbox.

Mask rectangles use decoded image pixels, retain an ID and reason and must match
on both revisions. Overlaps count once. Masked regions are opaque violet in the
diff; originals stay untouched. Masks exclude pixels from comparison, **not from
raw evidence**: they are not privacy redaction. Never publish secret screenshots.
The fully masked case returns `incomplete`, not zero changes. Partial masks use
only unmasked pixels as the changed-ratio denominator. Pixelmatch 8.0.0 runs with
threshold 0.1 and `includeAA: true`; these settings accompany every result.
Pixel differences describe raw decoded pixels, not perceptual equivalence or
release safety. No calibrated visual acceptance threshold is claimed.

Next: browser-safe validation, visible masks
and accessible side-by-side/diff/zoom controls, JPEG limits, real capture fixtures
and combined scenario evidence. Existing browser tests cover lab/axe journeys;
only domain/filesystem integration tests currently cover screenshot logic.

## Portable development packet

With Node 24, pass two collection directories containing the manifest and image:

```sh
npm run cli -- build-screenshots --baseline <baseline-dir> --candidate <candidate-dir> --out <new-packet-dir>
```

The result prints the packet ID, absolute output directory and an informational
comparison summary. Exit 0 means the packet was built, including when evidence is
not comparable or fully masked; exit 2 means invalid input or failed output.
A valid mismatch has no diff, changed ratio or release judgment. This command
never executes capture tools or supplied commands. Existing output is preserved;
input/output must not overlap. Use stable input/output parents, as for lab packets.

`packet.json` is a strict `releaseproof-screenshots` schemaVersion 1 contract with
adapterVersion 1 and hash references to baseline/candidate collection and image
bytes. Raw manifests are `assets/<sha256>.json`; original images and the generated
diff use `assets/<sha256>.png`. Files are deduplicated by content and extension.
No original path is used for packet output. The manifest records the derived diff
hash, or null when comparison is unavailable. Comparison counts are recomputed,
not accepted from serialized claims. Metadata, masks and reasons remain bound to
the original raw collection bytes. Unknown fields/versions fail validation.
See `schemas/screenshot-packet-v1.json`; regenerate both screenshot contracts with
`node scripts/export-screenshot-schema.mjs`.

Local verification is available through the Node module (not the browser importer):

```sh
node --input-type=module -e 'import {verifyScreenshotPacket} from "./src/evidence/screenshot-packet.ts"; console.log(await verifyScreenshotPacket(process.argv[1]))' <packet-dir>
```

Verification uses bounded regular-file reads, checks hashes and manifest/image
agreement, decodes originals and recomputes the mask-aware diff. An altered,
missing or substituted diff fails, even if its new hash is internally consistent.
Repeated references consume the read budget once. Both writing and verification
cap each file at 20 MiB and total packet bytes at 100 MiB; a large derived PNG can
exceed the per-file bound even when its inputs fit and is rejected before output.
No unbounded binary arrays appear in CLI stdout. Generation and verification are
pinned to the installed PNG encoder/comparison versions; changing their output
requires compatibility review of adapterVersion.

The current React importer deliberately rejects this packet kind. Do not rename
it to a lab/axe packet. Accessible side-by-side/diff/overlay/zoom, combined evidence,
JPEG and an independent real-capture fixture remain required before v1. The new
packet tests use original MIT synthetic 4×4 images, not real visual audits.
