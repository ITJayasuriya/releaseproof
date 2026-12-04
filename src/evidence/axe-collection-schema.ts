import { z } from "zod";
import { axeContextSchema } from "./compare-axe.ts";
import { sha256Schema } from "./collection-schema.ts";
export const axeCollectionSchema = z.strictObject({
  schemaVersion: z.literal(1),
  kind: z.literal("releaseproof-axe-collection"),
  context: axeContextSchema,
  report: z.strictObject({
    path: z.string().min(1).max(1024),
    sha256: sha256Schema,
  }),
});
