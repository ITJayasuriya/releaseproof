import { collectionSchema } from "./collection-schema.ts";
import { labPacketSchema } from "./packet-schema.ts";
import { readLighthouse } from "./lighthouse.ts";
import { parseJson, COLLECTION_LIMIT } from "./json.ts";

export async function sha256(bytes: Uint8Array<ArrayBuffer>) {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

// Only generated content-addressed assets are read; manifest paths are never opened.
export async function verifyLabPacket(
  packetBytes: Uint8Array<ArrayBuffer>,
  readAsset: (name: string) => Promise<Uint8Array<ArrayBuffer>>,
) {
  const packet = labPacketSchema.parse(parseJson(packetBytes));
  let total = packetBytes.byteLength;
  const cache = new Map<string, unknown>();
  async function asset(hash: string) {
    if (cache.has(hash)) return cache.get(hash);
    const bytes = await readAsset(`assets/${hash}.json`);
    total += bytes.byteLength;
    if (total > COLLECTION_LIMIT)
      throw new Error("Packet exceeds 100 MiB limit");
    if ((await sha256(bytes)) !== hash)
      throw new Error("Asset SHA-256 mismatch");
    const value = parseJson(bytes);
    cache.set(hash, value);
    return value;
  }
  for (const side of [packet.baseline, packet.candidate]) {
    const manifest = collectionSchema.parse(await asset(side.collectionSha256));
    const samples = [];
    const reports = [];
    for (const reference of manifest.reports) {
      const report = readLighthouse(
        JSON.stringify(await asset(reference.sha256)),
      );
      if (report.toolVersion !== manifest.environment.toolVersion)
        throw new Error("Declared tool version differs from report");
      samples.push({
        sourceId: reference.sourceId,
        collectedAt: report.collectedAt,
        metrics: report.metrics,
      });
      reports.push({
        sourceId: reference.sourceId,
        sha256: reference.sha256,
        unavailable: report.unavailable,
      });
    }
    const expected = labPacketSchema.shape.baseline.parse({
      run: {
        schemaVersion: manifest.schemaVersion,
        revision: manifest.revision,
        scenario: manifest.scenario,
        environment: manifest.environment,
        samples,
      },
      collectionSha256: side.collectionSha256,
      provenance: "caller_declared_hash_bound",
      reports,
    });
    if (JSON.stringify(side) !== JSON.stringify(expected))
      throw new Error("Packet normalization differs from raw evidence");
  }
  return { packet, packetId: await sha256(packetBytes) };
}
