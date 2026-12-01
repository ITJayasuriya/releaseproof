import { expect, it } from "vitest";
import { screenshotCollectionSchema } from "./screenshot-schema";
import { readFileSync } from "node:fs";
import { z } from "zod";

export function screenshotManifest() {
  return {
    schemaVersion: 1,
    kind: "releaseproof-screenshot-collection",
    context: {
      revision: "a".repeat(40),
      scenario: { id: "home", routeLabel: "/", state: "ready" },
      environment: {
        browser: "chromium",
        browserVersion: "test",
        runner: "synthetic",
        viewport: { width: 4, height: 4, deviceScaleFactor: 1 },
        locale: "en",
        theme: "light",
        toolVersion: "1.65.1",
        settingsFingerprint: "fixture",
      },
      capture: {
        tool: "playwright",
        toolVersion: "1.65.1",
        fontsFingerprint: "b".repeat(64),
        animations: "disabled",
        caret: "hide",
        scale: "css",
        fullPage: true,
      },
    },
    collectedAt: "2026-12-01T00:00:00.000Z",
    image: {
      path: "image.png",
      sha256: "c".repeat(64),
      format: "png",
      width: 4,
      height: 4,
    },
    masks: [
      { id: "clock", reason: "Dynamic clock", x: 0, y: 0, width: 1, height: 1 },
    ],
  };
}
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
