import { test, expect } from "@playwright/test";
import { mkdir, writeFile, readFile, readdir, rm } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { PNG } from "pngjs";
import jpeg from "jpeg-js";
import { screenshotManifest } from "../fixtures/screenshot";
import { buildScreenshotPacket } from "../src/evidence/screenshot-packet";

for (const format of ["png", "jpeg"] as const) {
  test(`${format} CLI assets verify offline through real browser Files without claiming pixels`, async ({
    page,
    context,
  }, testInfo) => {
    const root = testInfo.outputPath(format);
    const inputs = [join(root, "baseline"), join(root, "candidate")];
    for (const [index, dir] of inputs.entries()) {
      await mkdir(dir, { recursive: true });
      const image = new PNG({ width: 4, height: 4 });
      image.data.fill(255);
      if (index) image.data.set([0, 0, 0, 255], 4);
      const bytes =
        format === "png" ? PNG.sync.write(image) : jpeg.encode(image, 90).data;
      const manifest = screenshotManifest();
      manifest.context.revision = String(index + 1).repeat(40);
      manifest.image.format = format;
      manifest.image.path = `image.${format}`;
      manifest.image.sha256 = createHash("sha256").update(bytes).digest("hex");
      await writeFile(join(dir, manifest.image.path), bytes);
      await writeFile(
        join(dir, "screenshot-collection.json"),
        JSON.stringify(manifest),
      );
    }
    const output = join(root, "packet");
    const built = await buildScreenshotPacket(inputs[0]!, inputs[1]!, output);
    await Promise.all(inputs.map((dir) => rm(dir, { recursive: true })));
    const paths = [
      join(output, "packet.json"),
      ...(await readdir(join(output, "assets"))).map((name) =>
        join(output, "assets", name),
      ),
    ];
    const selected = await Promise.all(
      paths.map(async (path) => ({
        name: path.split("/").at(-1)!,
        bytes: [...(await readFile(path))],
      })),
    );
    await page.goto("/");
    await page.evaluate(async () => {
      const path = "/src/viewer/import-screenshot-assets.ts";
      await import(/* @vite-ignore */ path);
    });
    await context.setOffline(true);
    const result = await page.evaluate(async (selected) => {
      const path = "/src/viewer/import-screenshot-assets.ts";
      const { importScreenshotAssets } = await import(/* @vite-ignore */ path);
      const files = selected.map(
        (f) => new File([new Uint8Array(f.bytes)], f.name),
      );
      const loaded = await importScreenshotAssets(
        files,
        new AbortController().signal,
      );
      const corrupt = files.map((f) =>
        f.name.endsWith(".json") ? f : new File([new Uint8Array([1])], f.name),
      );
      let rejected = false;
      try {
        await importScreenshotAssets(corrupt, new AbortController().signal);
      } catch {
        rejected = true;
      }
      const controller = new AbortController();
      controller.abort();
      let cancelled = false;
      try {
        await importScreenshotAssets(files, controller.signal);
      } catch {
        cancelled = true;
      }
      return {
        packetId: loaded.packetId,
        pixelVerification: loaded.pixelVerification,
        hasComparison: "comparison" in loaded,
        baseline: loaded.baseline.manifest.context.revision,
        candidate: loaded.candidate.manifest.context.revision,
        rejected,
        cancelled,
      };
    }, selected);
    expect(result).toEqual({
      packetId: built.packetId,
      pixelVerification: "unverified",
      hasComparison: false,
      baseline: "1".repeat(40),
      candidate: "2".repeat(40),
      rejected: true,
      cancelled: true,
    });
  });
}
