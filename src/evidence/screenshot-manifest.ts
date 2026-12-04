import { parseJson } from "./json.ts";
import { screenshotCollectionSchema } from "./screenshot-schema.ts";

export function parseScreenshotCollection(collectionBytes: Uint8Array) {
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
  return manifest;
}
