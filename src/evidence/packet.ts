import { createHash } from "node:crypto";
import { packetOutput, writePacket } from "./write-packet.ts";
import { loadCollection } from "./collection.ts";
import { compareMetric } from "./compare.ts";
import { metricKeySchema } from "./schema.ts";

import { labPacketSchema } from "./packet-schema.ts";

// A complete staging tree is renamed only after every input and write succeeds.
export async function buildLabPacket(
  baselineDirectory: string,
  candidateDirectory: string,
  outputDirectory: string,
) {
  const output = await packetOutput(
    baselineDirectory,
    candidateDirectory,
    outputDirectory,
  );
  // Serial collections bound combined peak input memory; output enforces one packet budget.
  const baseline = await loadCollection(baselineDirectory);
  const candidate = await loadCollection(candidateDirectory);
  function normalize(collection: typeof baseline) {
    return {
      run: collection.run,
      collectionSha256: collection.collectionSha256,
      provenance: "caller_declared_hash_bound" as const,
      reports: collection.reports.map(({ sourceId, sha256, unavailable }) => ({
        sourceId,
        sha256,
        unavailable,
      })),
    };
  }
  const packet = labPacketSchema.parse({
    schemaVersion: 1,
    kind: "releaseproof-lab",
    adapterVersion: 1,
    evidence: { axe: "unsupported", screenshots: "unsupported" },
    baseline: normalize(baseline),
    candidate: normalize(candidate),
  });
  const json = JSON.stringify(packet, null, 2) + "\n";
  const packetId = createHash("sha256").update(json).digest("hex");
  const assets = new Map<string, Buffer>();
  for (const collection of [baseline, candidate]) {
    assets.set(
      `${collection.collectionSha256}.json`,
      collection.collectionBytes,
    );
    for (const report of collection.reports)
      assets.set(`${report.sha256}.json`, report.bytes);
  }
  await writePacket(output, json, assets);
  return {
    packetId,
    output,
    comparisons: metricKeySchema.options.map((key) =>
      compareMetric(packet.baseline.run, packet.candidate.run, key),
    ),
  };
}

export { labPacketSchema } from "./packet-schema.ts";
