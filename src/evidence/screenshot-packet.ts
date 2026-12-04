import { createHash } from "node:crypto";
import { PNG } from "pngjs";
import {
  loadScreenshotCollection,
  decodeScreenshotCollection,
} from "./screenshot-collection.ts";
import { screenshotPacketSchema } from "./screenshot-packet-schema.ts";
import { compareScreenshots } from "./compare-screenshots.ts";
import { packetOutput, writePacket } from "./write-packet.ts";
import { localByteReader } from "./local-files.ts";
import { verifyScreenshotAssets } from "./verify-screenshot-assets.ts";

const hash = (bytes: Uint8Array | string) =>
  createHash("sha256").update(bytes).digest("hex");
function renderedComparison(
  baseline: Awaited<ReturnType<typeof loadScreenshotCollection>>,
  candidate: Awaited<ReturnType<typeof loadScreenshotCollection>>,
) {
  const comparison = compareScreenshots(baseline, candidate);
  if (comparison.status !== "compared") return { comparison, diff: null };
  const { diff, ...summary } = comparison;
  const image = new PNG();
  image.width = comparison.width;
  image.height = comparison.height;
  image.data = diff;
  return { comparison: summary, diff: PNG.sync.write(image) };
}

export async function buildScreenshotPacket(
  baselineDirectory: string,
  candidateDirectory: string,
  outputDirectory: string,
) {
  const output = await packetOutput(
    baselineDirectory,
    candidateDirectory,
    outputDirectory,
  );
  const baseline = await loadScreenshotCollection(baselineDirectory);
  const candidate = await loadScreenshotCollection(candidateDirectory);
  const { comparison, diff } = renderedComparison(baseline, candidate);
  const reference = (collection: typeof baseline) => ({
    collectionSha256: hash(collection.collectionBytes),
    imageSha256: collection.sha256,
  });
  const packet = screenshotPacketSchema.parse({
    schemaVersion: 1,
    kind: "releaseproof-screenshots",
    adapterVersion: 1,
    provenance: "caller_declared_hash_bound",
    evidence: { lighthouse: "unsupported", axe: "unsupported" },
    baseline: reference(baseline),
    candidate: reference(candidate),
    diffSha256: diff ? hash(diff) : null,
  });
  const assets = new Map<string, Uint8Array>();
  for (const collection of [baseline, candidate]) {
    assets.set(
      `${hash(collection.collectionBytes)}.json`,
      collection.collectionBytes,
    );
    assets.set(
      `${collection.sha256}.${collection.manifest.image.format}`,
      collection.bytes,
    );
  }
  if (diff) assets.set(`${hash(diff)}.png`, diff);
  const json = JSON.stringify(packet, null, 2) + "\n";
  await writePacket(output, json, assets);
  return { packetId: hash(json), output, comparison };
}

// Local verification recomputes from portable raw evidence, including exact mask rendering.
export async function verifyScreenshotPacket(directory: string) {
  const read = await localByteReader(directory);
  const bytes = await read("packet.json");
  const verified = await verifyScreenshotAssets(bytes, read);
  const { packet } = verified;
  const decode = (side: typeof verified.baseline) =>
    decodeScreenshotCollection(
      Buffer.from(side.collectionBytes),
      Buffer.from(side.bytes),
    );
  const baseline = decode(verified.baseline);
  const candidate = decode(verified.candidate);
  const { comparison, diff } = renderedComparison(baseline, candidate);
  if ((diff ? hash(diff) : null) !== packet.diffSha256)
    throw new Error("Screenshot packet diff differs from raw comparison");
  return { packet, packetId: hash(bytes), comparison };
}
