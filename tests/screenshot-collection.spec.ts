import { test, expect } from "@playwright/test";
import { mkdir, writeFile, rm } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";
import jpeg from "jpeg-js";
import { readFileSync } from "node:fs";
import { PNG } from "pngjs";
import { screenshotManifest } from "../fixtures/screenshot";
import {
  buildScreenshotPacket,
  verifyScreenshotPacket,
} from "../src/evidence/screenshot-packet";

test("browser pixels normalized to profile-free JPEG preserve portable masked comparisons", async ({
  page,
  browserName,
}, testInfo) => {
  await page.setViewportSize({ width: 64, height: 64 });
  await page.setContent(
    '<!doctype html><html lang="en"><title>Synthetic visual fixture</title><body style="margin:0;background:white"><main aria-label="Fixture" style="width:32px;height:64px;background:black"></main></body></html>',
  );
  const root = testInfo.outputPath("capture");
  const dirs = [join(root, "baseline"), join(root, "candidate")];
  for (const [index, dir] of dirs.entries()) {
    await mkdir(dir, { recursive: true });
    if (index)
      await page.locator("main").evaluate((node) => {
        node.style.background = "red";
      });
    const pixels = await page.screenshot({
      type: "png",
      animations: "disabled",
      caret: "hide",
      scale: "css",
      fullPage: true,
      path: testInfo.outputPath(`${index ? "candidate" : "baseline"}.png`),
    });
    // Explicit normalization: preserve captured pixels, encode without platform ICC metadata.
    const bytes = jpeg.encode(PNG.sync.read(pixels), 90).data;
    const manifest = screenshotManifest();
    const { version } = JSON.parse(
      readFileSync(
        new URL(
          "../node_modules/@playwright/test/package.json",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    manifest.context.capture.toolVersion = version;
    manifest.context.environment.toolVersion = version;
    manifest.context.revision = String(index + 1).repeat(40);
    manifest.context.environment = {
      ...manifest.context.environment,
      browser: browserName,
      browserVersion: page.context().browser()!.version(),
      runner: process.platform,
      viewport: { width: 64, height: 64, deviceScaleFactor: 1 },
      settingsFingerprint: "synthetic-png-to-jpeg-js-0.4.4-quality90-v1",
    };
    manifest.image = {
      path: "capture.jpg",
      format: "jpeg",
      width: 64,
      height: 64,
      sha256: createHash("sha256").update(bytes).digest("hex"),
    };
    manifest.masks = [
      {
        id: "top",
        reason: "Synthetic exclusion",
        x: 0,
        y: 0,
        width: 64,
        height: 4,
      },
    ];
    await writeFile(join(dir, "capture.jpg"), bytes);
    await writeFile(
      join(dir, "screenshot-collection.json"),
      JSON.stringify(manifest),
    );
  }
  const output = join(root, "packet");
  const built = await buildScreenshotPacket(dirs[0]!, dirs[1]!, output);
  expect(built.comparison).toMatchObject({
    status: "compared",
    width: 64,
    height: 64,
    maskedPixels: 256,
    comparedPixels: 3840,
  });
  if (built.comparison.status !== "compared")
    throw new Error("Expected comparable capture");
  expect(built.comparison.changedPixels).toBeGreaterThan(1000);
  await rm(dirs[0]!, { recursive: true });
  await rm(dirs[1]!, { recursive: true });
  const verified = await verifyScreenshotPacket(output);
  expect(verified.packetId).toBe(built.packetId);
  expect(verified.comparison).toEqual(built.comparison);
});
