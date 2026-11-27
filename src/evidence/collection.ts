import { createHash } from "node:crypto";
import { labRunSchema } from "./schema.ts";
import { readLighthouse } from "./lighthouse.ts";
import { localJsonReader } from "./local-files.ts";

import { collectionSchema } from "./collection-schema.ts";

export async function loadCollection(directory: string) {
  const read = await localJsonReader(directory);
  const manifest = await read("collection.json");
  const collection = collectionSchema.parse(JSON.parse(manifest.text));
  const samples = [];
  const reports = [];
  // Sequential reads keep the byte budget and peak memory predictable.
  for (const reference of collection.reports) {
    try {
      const { bytes, text } = await read(reference.path);
      const sha256 = createHash("sha256").update(bytes).digest("hex");
      if (sha256 !== reference.sha256) throw new Error("SHA-256 mismatch");
      const report = readLighthouse(text);
      if (report.toolVersion !== collection.environment.toolVersion) {
        throw new Error("Declared tool version differs from report");
      }
      samples.push({
        sourceId: reference.sourceId,
        collectedAt: report.collectedAt,
        metrics: report.metrics,
      });
      reports.push({
        sourceId: reference.sourceId,
        sha256,
        unavailable: report.unavailable,
        bytes,
      });
    } catch (cause) {
      throw new Error(`Invalid report ${reference.path}`, { cause });
    }
  }
  const run = labRunSchema.parse({
    schemaVersion: collection.schemaVersion,
    revision: collection.revision,
    scenario: collection.scenario,
    environment: collection.environment,
    samples,
  });
  return {
    collectionBytes: manifest.bytes,
    run,
    reports,
    collectionSha256: createHash("sha256").update(manifest.bytes).digest("hex"),
  };
}

export { collectionSchema } from "./collection-schema.ts";
