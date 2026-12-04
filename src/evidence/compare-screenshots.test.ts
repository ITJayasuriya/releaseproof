import { expect, it } from "vitest";
import { screenshotManifest } from "../../fixtures/screenshot";
import { screenshotCollectionSchema } from "./screenshot-schema";
import { compareScreenshots } from "./compare-screenshots";
function evidence() {
  return {
    manifest: screenshotCollectionSchema.parse(screenshotManifest()),
    image: { width: 4, height: 4, data: Buffer.alloc(64, 255) },
    bytes: Buffer.alloc(0),
    collectionBytes: Buffer.alloc(0),
    sha256: "a".repeat(64),
    provenance: "caller_declared_hash_bound" as const,
  };
}
it("reports identical and changed pixels with an explicit unmasked denominator", () => {
  const before = evidence(),
    after = evidence();
  expect(compareScreenshots(before, after)).toMatchObject({
    status: "compared",
    changedPixels: 0,
    changedRatio: 0,
    comparedPixels: 15,
    maskedPixels: 1,
  });
  after.image.data.set([0, 0, 0, 255], 4);
  expect(compareScreenshots(before, after)).toMatchObject({
    status: "compared",
    changedPixels: 1,
    changedRatio: 1 / 15,
  });
  after.image.data.set([0, 0, 0, 255], 0);
  const result = compareScreenshots(before, after);
  expect(result).toMatchObject({ changedPixels: 1 });
  if (result.status !== "compared")
    throw new Error("Expected comparable fixture");
  expect([...result.diff.subarray(0, 4)]).toEqual([91, 63, 179, 255]);
  expect(before.image.data).toEqual(Buffer.alloc(64, 255));
});
it("counts overlapping exclusions once and withholds fully masked comparisons", () => {
  const before = evidence(),
    after = evidence();
  const masks = [
    { id: "all", reason: "fixture", x: 0, y: 0, width: 4, height: 4 },
    ...before.manifest.masks,
  ];
  before.manifest.masks = masks;
  after.manifest.masks = masks;
  expect(compareScreenshots(before, after)).toEqual({
    status: "incomplete",
    reason: "fully_masked",
    maskedPixels: 16,
  });
});
it.each([
  "scenario",
  "environment",
  "capture",
  "dimensions",
  "masks",
  "encoding",
] as const)("withholds a ratio on %s mismatch", (field) => {
  const before = evidence(),
    after = evidence();
  if (field === "scenario") after.manifest.context.scenario.state = "different";
  if (field === "environment")
    after.manifest.context.environment.viewport.width = 8;
  if (field === "capture")
    after.manifest.context.capture.fontsFingerprint = "d".repeat(64);
  if (field === "encoding") after.manifest.image.format = "jpeg";
  if (field === "dimensions") after.manifest.image.height = 5;
  if (field === "masks") after.manifest.masks[0]!.reason = "changed exclusion";
  expect(compareScreenshots(before, after)).toEqual({
    status: "not_comparable",
    reason: field,
  });
});

it("allows revision/time differences and equivalent mask ordering", () => {
  const before = evidence(),
    after = evidence();
  before.manifest.masks.push({
    id: "second",
    reason: "fixture",
    x: 1,
    y: 1,
    width: 1,
    height: 1,
  });
  after.manifest.masks = [...before.manifest.masks].reverse();
  after.manifest.context.revision = "b".repeat(40);
  after.manifest.collectedAt = "2026-12-02T00:00:00.000Z";
  expect(compareScreenshots(before, after)).toMatchObject({
    status: "compared",
    comparedPixels: 14,
    changedPixels: 0,
  });
});
