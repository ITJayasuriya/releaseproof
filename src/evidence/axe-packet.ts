import { z } from "zod";
import { sha256Schema } from "./collection-schema.ts";
import { axeContextSchema, compareAxe } from "./compare-axe.ts";
import { axeCollectionSchema } from "./axe-collection-schema.ts";
import { readAxe } from "./axe.ts";
import { parseJson, COLLECTION_LIMIT } from "./json.ts";
import { sha256 } from "./verify-packet.ts";

const sideSchema = z.strictObject({
  context: axeContextSchema,
  collectionSha256: sha256Schema,
  reportSha256: sha256Schema,
  provenance: z.literal("caller_declared_hash_bound"),
});
export const axePacketSchema = z.strictObject({
  schemaVersion: z.literal(1),
  kind: z.literal("releaseproof-axe"),
  adapterVersion: z.literal(1),
  evidence: z.strictObject({
    lighthouse: z.literal("unsupported"),
    screenshots: z.literal("unsupported"),
  }),
  baseline: sideSchema,
  candidate: sideSchema,
});

// Recompute observations from hash-bound raw reports; never trust serialized findings.
export async function verifyAxePacket(
  packetBytes: Uint8Array<ArrayBuffer>,
  readAsset: (name: string) => Promise<Uint8Array<ArrayBuffer>>,
) {
  const packet = axePacketSchema.parse(parseJson(packetBytes));
  let total = packetBytes.byteLength;
  const cache = new Map<string, Uint8Array<ArrayBuffer>>();
  async function asset(hash: string) {
    const cached = cache.get(hash);
    if (cached) return cached;
    const bytes = await readAsset(`assets/${hash}.json`);
    total += bytes.byteLength;
    if (total > COLLECTION_LIMIT)
      throw new Error("Packet exceeds 100 MiB limit");
    if ((await sha256(bytes)) !== hash)
      throw new Error("Asset SHA-256 mismatch");
    cache.set(hash, bytes);
    return bytes;
  }
  async function side(reference: z.infer<typeof sideSchema>) {
    const collection = axeCollectionSchema.parse(
      parseJson(await asset(reference.collectionSha256)),
    );
    if (
      JSON.stringify(collection.context) !==
        JSON.stringify(reference.context) ||
      collection.report.sha256 !== reference.reportSha256
    )
      throw new Error("axe packet references differ from raw collection");
    const bytes = await asset(reference.reportSha256);
    const evidence = readAxe(bytes);
    if (evidence.toolVersion !== reference.context.environment.toolVersion)
      throw new Error("Declared axe tool version differs from report");
    return { bytes, context: reference.context };
  }
  const baseline = await side(packet.baseline);
  const candidate = await side(packet.candidate);
  return {
    packet,
    packetId: await sha256(packetBytes),
    comparison: compareAxe(baseline, candidate),
  };
}
