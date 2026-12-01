# Screenshot evidence boundary (development)

Implemented locally: a version-1 screenshot collection validator, bounded PNG
loader and mask-aware comparison engine. Screenshot CLI packets and viewer import
are not implemented yet; the current lab/axe formats still reject screenshots.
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

Next: portable screenshot packet/CLI and browser-safe validation, visible masks
and accessible side-by-side/diff/zoom controls, JPEG limits, real capture fixtures
and combined scenario evidence. Existing browser tests cover lab/axe journeys;
only domain/filesystem integration tests currently cover screenshot logic.
