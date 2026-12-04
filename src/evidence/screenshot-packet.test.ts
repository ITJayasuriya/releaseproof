import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createHash } from "node:crypto";
import {
  mkdtemp,
  mkdir,
  readFile,
  writeFile,
  rm,
  readdir,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import jpeg from "jpeg-js";
import { PNG } from "pngjs";
import { beforeEach, afterEach, it, expect } from "vitest";
import { screenshotManifest } from "../../fixtures/screenshot";
import {
  buildScreenshotPacket,
  verifyScreenshotPacket,
} from "./screenshot-packet";
import { screenshotPacketSchema } from "./screenshot-packet-schema";
import { z } from "zod";
let root: string, baseline: string, candidate: string, output: string;
const hash = (bytes: Uint8Array) =>
  createHash("sha256").update(bytes).digest("hex");
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "releaseproof-visual-packet-"));
  baseline = join(root, "baseline");
  candidate = join(root, "candidate");
  output = join(root, "packet");
  for (const [index, dir] of [baseline, candidate].entries()) {
    await mkdir(dir);
    const image = new PNG({ width: 4, height: 4 });
    image.data.fill(255);
    if (index) {
      image.data.set([0, 0, 0, 255], 0);
      image.data.set([0, 0, 0, 255], 4);
    }
    const bytes = PNG.sync.write(image);
    const manifest = screenshotManifest();
    manifest.context.revision = String(index + 1).repeat(40);
    manifest.image.sha256 = hash(bytes);
    await writeFile(join(dir, "image.png"), bytes);
    await writeFile(
      join(dir, "screenshot-collection.json"),
      JSON.stringify(manifest),
    );
  }
});
afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});
async function changeCandidate(
  update: (manifest: ReturnType<typeof screenshotManifest>) => void,
) {
  const path = join(candidate, "screenshot-collection.json");
  const manifest = JSON.parse(await readFile(path, "utf8"));
  update(manifest);
  await writeFile(path, JSON.stringify(manifest));
}
it("roundtrips independently of inputs with visible masks and deterministic diff bytes", async () => {
  const built = await buildScreenshotPacket(baseline, candidate, output);
  expect(built.comparison).toMatchObject({
    status: "compared",
    changedPixels: 1,
    comparedPixels: 15,
    maskedPixels: 1,
    changedRatio: 1 / 15,
  });
  expect(built.comparison).not.toHaveProperty("diff");
  expect(
    (await buildScreenshotPacket(baseline, candidate, join(root, "second")))
      .packetId,
  ).toBe(built.packetId);
  await rm(baseline, { recursive: true });
  await rm(candidate, { recursive: true });
  const verified = await verifyScreenshotPacket(output);
  expect(verified.packetId).toBe(built.packetId);
  expect(verified.comparison).toEqual(built.comparison);
  const diff = PNG.sync.read(
    await readFile(join(output, `assets/${verified.packet.diffSha256}.png`)),
  );
  expect([...diff.data.subarray(0, 4)]).toEqual([91, 63, 179, 255]);
  for (const name of await readdir(join(output, "assets")))
    expect(name.split(".")[0]).toBe(
      hash(await readFile(join(output, "assets", name))),
    );
});
it.each(["environment", "masks", "fully_masked"])(
  "retains explicit %s states without diff or changed ratio",
  async (reason) => {
    await changeCandidate((m) => {
      if (reason === "environment") m.context.environment.runner = "other";
      else m.masks[0]!.width = 4;
    });
    if (reason === "fully_masked") {
      for (const dir of [baseline, candidate]) {
        const path = join(dir, "screenshot-collection.json");
        const m = JSON.parse(await readFile(path, "utf8"));
        m.masks[0].width = 4;
        m.masks[0].height = 4;
        await writeFile(path, JSON.stringify(m));
      }
    }
    await buildScreenshotPacket(baseline, candidate, output);
    const result = await verifyScreenshotPacket(output);
    expect(result.comparison).toMatchObject({
      status: reason === "fully_masked" ? "incomplete" : "not_comparable",
      reason,
    });
    expect(result.comparison).not.toHaveProperty("changedRatio");
    expect(result.packet.diffSha256).toBeNull();
  },
);
it.each([
  "image",
  "collection",
  "diff",
  "missing",
  "forged_diff",
  "version",
  "unknown_field",
])("rejects %s tampering", async (mode) => {
  await buildScreenshotPacket(baseline, candidate, output);
  const path = join(output, "packet.json");
  const packet = JSON.parse(await readFile(path, "utf8"));
  if (["image", "collection", "diff", "missing"].includes(mode)) {
    const name =
      mode === "collection"
        ? `${packet.baseline.collectionSha256}.json`
        : `${mode === "image" ? packet.baseline.imageSha256 : packet.diffSha256}.png`;
    if (mode === "missing") await rm(join(output, "assets", name));
    else await writeFile(join(output, "assets", name), "altered");
  } else {
    if (mode === "forged_diff") packet.diffSha256 = packet.baseline.imageSha256;
    if (mode === "version") packet.schemaVersion = 2;
    if (mode === "unknown_field") packet.comparison = { status: "safe" };
    await writeFile(path, JSON.stringify(packet));
  }
  await expect(verifyScreenshotPacket(output)).rejects.toThrow();
});
it("rejects manifest/image reference disagreement even with valid asset hashes", async () => {
  await buildScreenshotPacket(baseline, candidate, output);
  const path = join(output, "packet.json");
  const packet = JSON.parse(await readFile(path, "utf8"));
  packet.baseline.imageSha256 = packet.candidate.imageSha256;
  await writeFile(path, JSON.stringify(packet));
  await expect(verifyScreenshotPacket(output)).rejects.toThrow(
    "image reference differs",
  );
});
it("preserves existing output and rejects overlapping output", async () => {
  await mkdir(output);
  await writeFile(join(output, "keep"), "keep");
  await expect(
    buildScreenshotPacket(baseline, candidate, output),
  ).rejects.toThrow("already exists");
  expect(await readFile(join(output, "keep"), "utf8")).toBe("keep");
  await expect(
    buildScreenshotPacket(baseline, candidate, join(baseline, "out")),
  ).rejects.toThrow("overlap");
  expect(await readdir(root)).toEqual(["baseline", "candidate", "packet"]);
});
it("runs the real CLI and rejects malformed input without payload leakage or partial output", async () => {
  const exec = promisify(execFile);
  const args = [
    new URL("../cli/main.ts", import.meta.url).pathname,
    "build-screenshots",
    "--baseline",
    baseline,
    "--candidate",
    candidate,
    "--out",
    output,
  ];
  const result = await exec(process.execPath, args);
  expect(result.stderr).toBe("");
  expect(JSON.parse(result.stdout).packetId).toBe(
    (await verifyScreenshotPacket(output)).packetId,
  );
  await rm(output, { recursive: true });
  await writeFile(
    join(candidate, "screenshot-collection.json"),
    '{"PRIVATE_SECRET":oops}',
  );
  await expect(exec(process.execPath, args)).rejects.toMatchObject({
    code: 2,
    stderr: "ReleaseProof: Malformed JSON\n",
  });
  expect(await readdir(root)).toEqual(["baseline", "candidate"]);
});
it("exports the versioned structural packet contract without drift", async () => {
  expect(
    JSON.parse(await readFile("schemas/screenshot-packet-v1.json", "utf8")),
  ).toEqual(z.toJSONSchema(screenshotPacketSchema));
});

it("roundtrips JPEG originals through the real CLI after source deletion", async () => {
  for (const dir of [baseline, candidate]) {
    const image = PNG.sync.read(await readFile(join(dir, "image.png")));
    const bytes = jpeg.encode(image, 90).data;
    const path = join(dir, "screenshot-collection.json");
    const manifest = JSON.parse(await readFile(path, "utf8"));
    manifest.image = {
      ...manifest.image,
      format: "jpeg",
      path: "capture.jpg",
      sha256: hash(bytes),
    };
    await writeFile(join(dir, "capture.jpg"), bytes);
    await writeFile(path, JSON.stringify(manifest));
  }
  const result = await promisify(execFile)(process.execPath, [
    new URL("../cli/main.ts", import.meta.url).pathname,
    "build-screenshots",
    "--baseline",
    baseline,
    "--candidate",
    candidate,
    "--out",
    output,
  ]);
  await rm(baseline, { recursive: true });
  await rm(candidate, { recursive: true });
  const verified = await verifyScreenshotPacket(output);
  expect(verified.packetId).toBe(JSON.parse(result.stdout).packetId);
  expect(verified.comparison.status).toBe("compared");
  expect(await readdir(join(output, "assets"))).toContain(
    `${verified.packet.baseline.imageSha256}.jpeg`,
  );
  await writeFile(
    join(output, `assets/${verified.packet.baseline.imageSha256}.jpeg`),
    "corrupt",
  );
  await expect(verifyScreenshotPacket(output)).rejects.toThrow(/SHA-256/);
});
it("rejects format lies rather than sniffing a different decoder", async () => {
  await changeCandidate((m) => {
    m.image.format = "jpeg";
  });
  await expect(
    buildScreenshotPacket(baseline, candidate, output),
  ).rejects.toThrow(/JPEG/);
  expect(await readdir(root)).toEqual(["baseline", "candidate"]);
});

it("preserves mixed-encoding evidence but withholds a misleading pixel ratio", async () => {
  const original = PNG.sync.read(await readFile(join(candidate, "image.png")));
  const bytes = jpeg.encode(original, 90).data;
  await writeFile(join(candidate, "image.jpeg"), bytes);
  await changeCandidate((m) => {
    m.image.format = "jpeg";
    m.image.path = "image.jpeg";
    m.image.sha256 = hash(bytes);
  });
  const built = await buildScreenshotPacket(baseline, candidate, output);
  expect(built.comparison).toEqual({
    status: "not_comparable",
    reason: "encoding",
  });
  const verified = await verifyScreenshotPacket(output);
  expect(verified.comparison).toEqual(built.comparison);
  expect(verified.packet.diffSha256).toBeNull();
});
