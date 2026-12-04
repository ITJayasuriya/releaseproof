import { expect, it } from "vitest";
import { screenshotCollectionSchema } from "./screenshot-schema";
import { readFileSync } from "node:fs";
import { z } from "zod";

import { screenshotManifest } from "../../fixtures/screenshot";

it("requires explicit version, capture conditions and in-bounds masks", () => {
  expect(
    screenshotCollectionSchema.safeParse(screenshotManifest()).success,
  ).toBe(true);
  for (const mutate of [
    (m: ReturnType<typeof screenshotManifest>) => {
      m.schemaVersion = 2;
    },
    (m: ReturnType<typeof screenshotManifest>) => {
      m.context.capture.toolVersion = "unknown";
    },
    (m: ReturnType<typeof screenshotManifest>) => {
      m.image.format = "svg";
    },
    (m: ReturnType<typeof screenshotManifest>) => {
      m.image.width = 16384;
      m.image.height = 16384;
    },
    (m: ReturnType<typeof screenshotManifest>) => {
      m.masks[0]!.width = 5;
    },
    (m: ReturnType<typeof screenshotManifest>) => {
      m.masks.push(m.masks[0]!);
    },
    (m: ReturnType<typeof screenshotManifest>) => {
      m.masks[0]!.x = -1;
    },
  ]) {
    const m = screenshotManifest();
    mutate(m);
    expect(screenshotCollectionSchema.safeParse(m).success).toBe(false);
  }
  expect(
    screenshotCollectionSchema.safeParse({
      ...screenshotManifest(),
      plugin: "run.js",
    }).success,
  ).toBe(false);
});
it("keeps exported structural schema aligned; runtime enforces bounds and unique masks", () => {
  expect(
    JSON.parse(
      readFileSync(
        new URL("../../schemas/screenshot-collection-v1.json", import.meta.url),
        "utf8",
      ),
    ),
  ).toEqual(z.toJSONSchema(screenshotCollectionSchema));
});
