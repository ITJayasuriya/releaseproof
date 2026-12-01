import { createHash } from "node:crypto";
import { loadAxeCollection } from "./axe-collection.ts";
import { axePacketSchema } from "./axe-packet.ts";
import { compareAxe } from "./compare-axe.ts";
import { packetOutput, writePacket } from "./write-packet.ts";

export async function buildAxePacket(
  baselineDirectory: string,
  candidateDirectory: string,
  outputDirectory: string,
) {
  const output = await packetOutput(
    baselineDirectory,
    candidateDirectory,
    outputDirectory,
  );
  const baseline = await loadAxeCollection(baselineDirectory);
  const candidate = await loadAxeCollection(candidateDirectory);
  function reference(collection: typeof baseline) {
    return {
      context: collection.context,
      collectionSha256: collection.collectionSha256,
      reportSha256: collection.sha256,
      provenance: collection.provenance,
    };
  }
  const packet = axePacketSchema.parse({
    schemaVersion: 1,
    kind: "releaseproof-axe",
    adapterVersion: 1,
    evidence: { lighthouse: "unsupported", screenshots: "unsupported" },
    baseline: reference(baseline),
    candidate: reference(candidate),
  });
  const json = JSON.stringify(packet, null, 2) + "\n";
  const assets = new Map<string, Uint8Array>();
  for (const collection of [baseline, candidate]) {
    assets.set(
      `${collection.collectionSha256}.json`,
      collection.collectionBytes,
    );
    assets.set(`${collection.sha256}.json`, collection.bytes);
  }
  await writePacket(output, json, assets);
  return {
    packetId: createHash("sha256").update(json).digest("hex"),
    output,
    comparison: compareAxe(baseline, candidate),
  };
}
