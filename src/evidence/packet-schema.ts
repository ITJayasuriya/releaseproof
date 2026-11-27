import { z } from "zod";
import { sha256Schema } from "./collection-schema.ts";
import { labRunSchema, metricKeySchema } from "./schema.ts";

const normalizedCollectionSchema = z.strictObject({
  run: labRunSchema,
  collectionSha256: sha256Schema,
  provenance: z.literal("caller_declared_hash_bound"),
  reports: z
    .array(
      z.strictObject({
        sourceId: z.string().min(1).max(200),
        sha256: sha256Schema,
        unavailable: z.partialRecord(
          metricKeySchema,
          z.enum(["absent", "error", "notApplicable", "manual"]),
        ),
      }),
    )
    .max(100),
});
export const labPacketSchema = z.strictObject({
  schemaVersion: z.literal(1),
  kind: z.literal("releaseproof-lab"),
  adapterVersion: z.literal(1),
  evidence: z.strictObject({
    axe: z.literal("unsupported"),
    screenshots: z.literal("unsupported"),
  }),
  baseline: normalizedCollectionSchema,
  candidate: normalizedCollectionSchema,
});

export type LabPacket = z.infer<typeof labPacketSchema>;
