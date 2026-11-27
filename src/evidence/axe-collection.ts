import { createHash } from "node:crypto";
import { z } from "zod";
import { axeContextSchema } from "./compare-axe.ts";
import { sha256Schema } from "./collection-schema.ts";
import { readAxe } from "./axe.ts";
import { localJsonReader } from "./local-files.ts";
import { parseJson } from "./json.ts";

export const axeCollectionSchema = z.strictObject({
  schemaVersion: z.literal(1),
  kind: z.literal("releaseproof-axe-collection"),
  context: axeContextSchema,
  report: z.strictObject({
    path: z.string().min(1).max(1024),
    sha256: sha256Schema,
  }),
});

export async function loadAxeCollection(directory: string) {
  const read = await localJsonReader(directory);
  const manifest = await read("axe-collection.json");
  const parsed = axeCollectionSchema.safeParse(parseJson(manifest.bytes));
  if (!parsed.success) throw new Error("Unsupported axe collection manifest");
  const collection = parsed.data;
  const { bytes } = await read(collection.report.path);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  if (sha256 !== collection.report.sha256)
    throw new Error("axe report SHA-256 mismatch");
  const evidence = readAxe(bytes);
  if (evidence.toolVersion !== collection.context.environment.toolVersion)
    throw new Error("Declared axe tool version differs from report");
  return {
    bytes,
    context: collection.context,
    evidence,
    sha256,
    provenance: "caller_declared_hash_bound" as const,
    collectionBytes: manifest.bytes,
    collectionSha256: createHash("sha256").update(manifest.bytes).digest("hex"),
  };
}
