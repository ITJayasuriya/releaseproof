import { afterEach, beforeEach, expect, it } from "vitest";
import { mkdtemp, writeFile, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { PNG } from "pngjs";
import { screenshotManifest } from "../../fixtures/screenshot";
import { loadScreenshotCollection } from "./screenshot-collection";
import { readScreenshotPng } from "./screenshot-image";
let root: string;
let bytes: Buffer;
let manifest: ReturnType<typeof screenshotManifest>;
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "releaseproof-image-"));
  const image = new PNG({ width: 4, height: 4 });
  image.data.fill(255);
  bytes = PNG.sync.write(image);
  manifest = screenshotManifest();
  manifest.image.sha256 = createHash("sha256").update(bytes).digest("hex");
  await writeFile(join(root, "image.png"), bytes);
});
afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});
async function load() {
  await writeFile(
    join(root, "screenshot-collection.json"),
    JSON.stringify(manifest),
  );
  return loadScreenshotCollection(root);
}
it("loads exact declared bytes, dimensions and reasoned masks", async () => {
  const result = await load();
  expect(result.bytes).toEqual(bytes);
  expect(result.image.data).toEqual(Buffer.alloc(64, 255));
  expect(result.manifest.masks).toEqual(manifest.masks);
  expect(result.provenance).toBe("caller_declared_hash_bound");
});
it("rejects altered evidence, dimension lies and tool disagreement", async () => {
  manifest.image.sha256 = "0".repeat(64);
  await expect(load()).rejects.toThrow(/SHA-256/);
  manifest.image.sha256 = createHash("sha256").update(bytes).digest("hex");
  manifest.image.width = 5;
  await expect(load()).rejects.toThrow(/dimensions/);
  manifest.image.width = 4;
  manifest.context.environment.toolVersion = "other";
  await expect(load()).rejects.toThrow(/tool version/);
});
it("rejects traversal and symlink image paths through the shared reader", async () => {
  manifest.image.path = "../image.png";
  await expect(load()).rejects.toThrow(/relative/);
  await symlink(join(root, "image.png"), join(root, "alias.png"));
  manifest.image.path = "alias.png";
  await expect(load()).rejects.toThrow(/Symlink/);
});
it("rejects active formats, oversized dimensions, interlace and CRC corruption", () => {
  const dimensions = { width: 4, height: 4 };
  expect(() =>
    readScreenshotPng(Buffer.from('<svg onload="bad()"/>'), dimensions),
  ).toThrow(/PNG/);
  const huge = Buffer.from(bytes);
  huge.writeUInt32BE(0xffffffff, 16);
  expect(() => readScreenshotPng(huge, dimensions)).toThrow(/limit/);
  const interlaced = Buffer.from(bytes);
  interlaced[28] = 1;
  expect(() => readScreenshotPng(interlaced, dimensions)).toThrow(/interlaced/);
  const corrupt = Buffer.from(bytes);
  corrupt[29] = corrupt[29]! ^ 1;
  expect(() => readScreenshotPng(corrupt, dimensions)).toThrow(
    /Invalid or oversized PNG/,
  );
  expect(() =>
    readScreenshotPng(bytes.subarray(0, bytes.length - 1), dimensions),
  ).toThrow();
  expect(() =>
    readScreenshotPng(
      Buffer.concat([bytes, Buffer.from("trailing")]),
      dimensions,
    ),
  ).toThrow();
});
it("caps inflated scanlines before decoder allocation and rejects animation chunks", () => {
  const dimensions = { width: 4, height: 4 };
  const taller = new PNG({ width: 4, height: 8 });
  taller.data.fill(255);
  const bomb = PNG.sync.write(taller);
  bomb.writeUInt32BE(4, 20);
  expect(() => readScreenshotPng(bomb, dimensions)).toThrow(/oversized PNG/);
  const animated = Buffer.from(bytes);
  animated.write("acTL", 37, "ascii");
  expect(() => readScreenshotPng(animated, dimensions)).toThrow(
    /chunk or animation/,
  );
});
it("compares two loaded PNG collections while preserving original evidence", async () => {
  const { compareScreenshots } = await import("./compare-screenshots");
  const before = await load();
  const changed = new PNG({ width: 4, height: 4 });
  changed.data.fill(255);
  changed.data.set([0, 0, 0, 255], 4);
  bytes = PNG.sync.write(changed);
  await writeFile(join(root, "image.png"), bytes);
  manifest.image.sha256 = createHash("sha256").update(bytes).digest("hex");
  manifest.context.revision = "d".repeat(40);
  const after = await load();
  expect(compareScreenshots(before, after)).toMatchObject({
    status: "compared",
    changedPixels: 1,
    comparedPixels: 15,
  });
  expect(PNG.sync.read(before.bytes).data).toEqual(Buffer.alloc(64, 255));
});
