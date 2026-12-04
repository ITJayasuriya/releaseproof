import { z } from "zod";
import { labRunSchema } from "./schema.ts";

export const sha256Schema = z.string().regex(/^[a-f0-9]{64}$/);
export const collectionSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    revision: labRunSchema.shape.revision,
    scenario: labRunSchema.shape.scenario,
    environment: labRunSchema.shape.environment,
    reports: z
      .array(
        z.strictObject({
          sourceId: z.string().trim().min(1).max(200),
          path: z.string().min(1).max(1024),
          sha256: sha256Schema,
        }),
      )
      .max(100),
  })
  .superRefine((collection, ctx) => {
    for (const key of ["sourceId", "path", "sha256"] as const) {
      if (
        new Set(collection.reports.map((report) => report[key])).size !==
        collection.reports.length
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["reports"],
          message: `Duplicate report ${key}`,
        });
      }
    }
  });
