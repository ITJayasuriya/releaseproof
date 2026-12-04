import { z } from "zod";
import { labRunSchema } from "./schema.ts";
import { sha256Schema } from "./collection-schema.ts";

export const IMAGE_PIXEL_LIMIT = 16_000_000;
const label = z.string().trim().min(1).max(200);
const coordinate = z.number().int().nonnegative().max(16384);
export const screenshotCollectionSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    kind: z.literal("releaseproof-screenshot-collection"),
    context: z.strictObject({
      revision: labRunSchema.shape.revision,
      scenario: labRunSchema.shape.scenario,
      environment: labRunSchema.shape.environment,
      capture: z.strictObject({
        tool: z.literal("playwright"),
        toolVersion: z.enum(["1.65.1", "1.64.1"]),
        fontsFingerprint: sha256Schema,
        animations: z.literal("disabled"),
        caret: z.literal("hide"),
        scale: z.literal("css"),
        fullPage: z.boolean(),
      }),
    }),
    collectedAt: z.iso.datetime(),
    image: z.strictObject({
      path: z.string().min(1).max(1024),
      sha256: sha256Schema,
      format: z.enum(["png", "jpeg"]),
      width: z.number().int().positive().max(16384),
      height: z.number().int().positive().max(16384),
    }),
    // Coordinates refer to decoded image pixels, not the browser viewport.
    masks: z
      .array(
        z.strictObject({
          id: label,
          reason: label,
          x: coordinate,
          y: coordinate,
          width: z.number().int().positive().max(16384),
          height: z.number().int().positive().max(16384),
        }),
      )
      .max(100),
  })
  .superRefine(({ image, masks }, ctx) => {
    if (image.width * image.height > IMAGE_PIXEL_LIMIT)
      ctx.addIssue({
        code: "custom",
        path: ["image"],
        message: "Image exceeds 16 megapixels",
      });
    if (new Set(masks.map((mask) => mask.id)).size !== masks.length)
      ctx.addIssue({
        code: "custom",
        path: ["masks"],
        message: "Mask IDs must be unique",
      });
    for (const mask of masks) {
      if (
        mask.x + mask.width > image.width ||
        mask.y + mask.height > image.height
      )
        ctx.addIssue({
          code: "custom",
          path: ["masks"],
          message: "Mask exceeds image bounds",
        });
    }
  });
export type ScreenshotCollection = z.infer<typeof screenshotCollectionSchema>;
