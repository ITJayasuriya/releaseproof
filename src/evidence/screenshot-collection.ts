import { createHash } from "node:crypto";
import { localByteReader } from "./local-files.ts";
import { parseScreenshotCollection } from "./screenshot-manifest.ts";
export { parseScreenshotCollection } from "./screenshot-manifest.ts";
import { readScreenshotJpeg } from "./screenshot-jpeg.ts";
import { readScreenshotPng } from "./screenshot-image.ts";

export async function loadScreenshotCollection(directory: string) {
  const read = await localByteReader(directory);
  const collectionBytes = await read("screenshot-collection.json");
  const manifest = parseScreenshotCollection(collectionBytes);
  const bytes = await read(manifest.image.path);
  return decodeScreenshotCollection(collectionBytes, bytes);
}

export function decodeScreenshotCollection(
  collectionBytes: Buffer,
  bytes: Buffer,
) {
  const manifest = parseScreenshotCollection(collectionBytes);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  if (sha256 !== manifest.image.sha256)
    throw new Error("Screenshot SHA-256 mismatch");
  const image =
    manifest.image.format === "png"
      ? readScreenshotPng(bytes, manifest.image)
      : readScreenshotJpeg(bytes, manifest.image);
  return {
    manifest,
    bytes,
    image,
    collectionBytes,
    sha256,
    provenance: "caller_declared_hash_bound" as const,
  };
}
