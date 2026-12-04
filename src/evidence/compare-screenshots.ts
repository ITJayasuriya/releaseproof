import pixelmatch from "pixelmatch";
import type { loadScreenshotCollection } from "./screenshot-collection.ts";
type Evidence = Awaited<ReturnType<typeof loadScreenshotCollection>>;

export function compareScreenshots(baseline: Evidence, candidate: Evidence) {
  const left = baseline.manifest,
    right = candidate.manifest;
  for (const field of ["scenario", "environment", "capture"] as const) {
    if (
      JSON.stringify(left.context[field]) !==
      JSON.stringify(right.context[field])
    )
      return { status: "not_comparable", reason: field } as const;
  }
  if (
    left.image.width !== right.image.width ||
    left.image.height !== right.image.height
  )
    return { status: "not_comparable", reason: "dimensions" } as const;
  if (left.image.format !== right.image.format)
    return { status: "not_comparable", reason: "encoding" } as const;
  // Mask ordering is immaterial; IDs, reasons and exact geometry remain review evidence.
  const ordered = (masks: typeof left.masks) =>
    [...masks].sort((a, b) => a.id.localeCompare(b.id));
  if (
    JSON.stringify(ordered(left.masks)) !== JSON.stringify(ordered(right.masks))
  )
    return { status: "not_comparable", reason: "masks" } as const;
  const { width, height } = left.image;
  const totalPixels = width * height;
  const masked = new Uint8Array(totalPixels);
  for (const mask of left.masks) {
    for (let y = mask.y; y < mask.y + mask.height; y++)
      masked.fill(1, y * width + mask.x, y * width + mask.x + mask.width);
  }
  const maskedPixels = masked.reduce((sum, value) => sum + value, 0);
  const comparedPixels = totalPixels - maskedPixels;
  if (!comparedPixels)
    return {
      status: "incomplete",
      reason: "fully_masked",
      maskedPixels,
    } as const;
  const before = Buffer.from(baseline.image.data),
    after = Buffer.from(candidate.image.data);
  for (let i = 0; i < totalPixels; i++) {
    if (masked[i]) {
      before.fill(255, i * 4, i * 4 + 4);
      after.fill(255, i * 4, i * 4 + 4);
    }
  }
  const diff = Buffer.alloc(totalPixels * 4);
  const threshold = 0.1;
  const changedPixels = pixelmatch(before, after, diff, width, height, {
    threshold,
    includeAA: true,
  });
  // Make exclusions visible in the diff rather than suggesting identical evidence.
  for (let i = 0; i < totalPixels; i++) {
    if (masked[i]) diff.set([91, 63, 179, 255], i * 4);
  }
  return {
    status: "compared",
    changedPixels,
    comparedPixels,
    maskedPixels,
    changedRatio: changedPixels / comparedPixels,
    width,
    height,
    diff,
    config: {
      engine: "pixelmatch",
      version: "8.0.0",
      threshold,
      includeAA: true,
    },
    masks: left.masks,
  } as const;
}
