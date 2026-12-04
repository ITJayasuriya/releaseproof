import { z } from "zod";
import { sha256Schema } from "./collection-schema.ts";
const side = z.strictObject({
  collectionSha256: sha256Schema,
  imageSha256: sha256Schema,
});
export const screenshotPacketSchema = z.strictObject({
  schemaVersion: z.literal(1),
  kind: z.literal("releaseproof-screenshots"),
  adapterVersion: z.literal(1),
  provenance: z.literal("caller_declared_hash_bound"),
  evidence: z.strictObject({
    lighthouse: z.literal("unsupported"),
    axe: z.literal("unsupported"),
  }),
  baseline: side,
  candidate: side,
  diffSha256: sha256Schema.nullable(),
});
