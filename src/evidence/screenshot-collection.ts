import { createHash } from "node:crypto";
import { localByteReader } from "./local-files.ts";
import { parseJson } from "./json.ts";
import { screenshotCollectionSchema } from "./screenshot-schema.ts";
import { readScreenshotPng } from "./screenshot-image.ts";

export async function loadScreenshotCollection(directory: string) {
  const read = await localByteReader(directory);
  const collectionBytes = await read("screenshot-collection.json");
  const parsed = screenshotCollectionSchema.safeParse(
    parseJson(collectionBytes),
  );
  if (!parsed.success)
    throw new Error("Unsupported screenshot collection manifest");
  const manifest = parsed.data;
  if (
    manifest.context.environment.toolVersion !==
    manifest.context.capture.toolVersion
  )
    throw new Error("Screenshot tool version differs from environment");
  const bytes = await read(manifest.image.path);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  if (sha256 !== manifest.image.sha256)
    throw new Error("Screenshot SHA-256 mismatch");
  const image = readScreenshotPng(bytes, manifest.image);
  return {
    manifest,
    bytes,
    image,
    collectionBytes,
    sha256,
    provenance: "caller_declared_hash_bound" as const,
  };
}
