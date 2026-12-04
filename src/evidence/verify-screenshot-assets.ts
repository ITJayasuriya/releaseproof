import { COLLECTION_LIMIT, JSON_LIMIT, parseJson } from "./json.ts";
import { parseScreenshotCollection } from "./screenshot-manifest.ts";
import { screenshotPacketSchema } from "./screenshot-packet-schema.ts";
import { sha256 } from "./verify-packet.ts";

// Integrity is not pixel verification. No image is decoded and no ratio is trusted here.
export async function verifyScreenshotAssets(
  packetBytes: Uint8Array<ArrayBuffer>,
  readAsset: (name: string) => Promise<Uint8Array<ArrayBuffer>>,
) {
  const packet = screenshotPacketSchema.parse(parseJson(packetBytes));
  let total = packetBytes.byteLength;
  const cache = new Map<string, Uint8Array<ArrayBuffer>>();
  async function asset(hash: string, extension: "json" | "png" | "jpeg") {
    const name = `assets/${hash}.${extension}`;
    const cached = cache.get(name);
    if (cached) return cached;
    const bytes = await readAsset(name);
    total += bytes.byteLength;
    if (bytes.byteLength > JSON_LIMIT || total > COLLECTION_LIMIT)
      throw new Error(
        "Screenshot assets exceed 20 MiB per file or 100 MiB total",
      );
    if ((await sha256(bytes)) !== hash)
      throw new Error("Screenshot packet asset SHA-256 mismatch");
    cache.set(name, bytes);
    return bytes;
  }
  async function side(reference: typeof packet.baseline) {
    const collectionBytes = await asset(reference.collectionSha256, "json");
    const manifest = parseScreenshotCollection(collectionBytes);
    if (manifest.image.sha256 !== reference.imageSha256)
      throw new Error(
        "Screenshot packet image reference differs from collection",
      );
    const bytes = await asset(reference.imageSha256, manifest.image.format);
    return { manifest, collectionBytes, bytes };
  }
  const baseline = await side(packet.baseline);
  const candidate = await side(packet.candidate);
  const diff = packet.diffSha256 ? await asset(packet.diffSha256, "png") : null;
  return {
    packet,
    packetId: await sha256(packetBytes),
    baseline,
    candidate,
    diff,
    pixelVerification: "unverified" as const,
  };
}
