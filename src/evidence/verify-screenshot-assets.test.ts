import { expect, it } from "vitest";
import { screenshotManifest } from "../../fixtures/screenshot";
import { sha256 } from "./verify-packet";
import { verifyScreenshotAssets } from "./verify-screenshot-assets";
const encode = (value: unknown) =>
  new TextEncoder().encode(JSON.stringify(value));
async function fixture(format: "png" | "jpeg" = "png") {
  const assets = new Map<string, Uint8Array<ArrayBuffer>>();
  const image = new Uint8Array([1, 2, 3]);
  const imageHash = await sha256(image);
  const manifest = screenshotManifest();
  manifest.image.format = format;
  manifest.image.sha256 = imageHash;
  // The portable verifier must never follow an original collection path.
  manifest.image.path = "../../private/never-open";
  const collection = encode(manifest);
  const collectionHash = await sha256(collection);
  assets.set(`assets/${imageHash}.${format}`, image);
  assets.set(`assets/${collectionHash}.json`, collection);
  const packet = {
    schemaVersion: 1,
    kind: "releaseproof-screenshots",
    adapterVersion: 1,
    provenance: "caller_declared_hash_bound",
    evidence: { lighthouse: "unsupported", axe: "unsupported" },
    baseline: { collectionSha256: collectionHash, imageSha256: imageHash },
    candidate: { collectionSha256: collectionHash, imageSha256: imageHash },
    diffSha256: null,
  };
  const calls: string[] = [];
  const read = async (name: string) => {
    calls.push(name);
    const value = assets.get(name);
    if (!value) throw new Error("Missing raw asset");
    return value;
  };
  return { assets, packet, read, calls };
}
it.each(["png", "jpeg"] as const)(
  "verifies %s integrity without claiming valid pixels",
  async (format) => {
    const f = await fixture(format);
    const result = await verifyScreenshotAssets(encode(f.packet), f.read);
    expect(result.pixelVerification).toBe("unverified");
    expect(result).not.toHaveProperty("comparison");
    expect(result.baseline.bytes).toEqual(new Uint8Array([1, 2, 3]));
    expect(f.calls).toHaveLength(2);
    expect(
      f.calls.every((name) =>
        /^assets\/[a-f0-9]{64}\.(json|png|jpeg)$/.test(name),
      ),
    ).toBe(true);
  },
);
it("rejects a packet referencing an image different from its collection", async () => {
  const f = await fixture();
  f.packet.candidate.imageSha256 = "a".repeat(64);
  await expect(
    verifyScreenshotAssets(encode(f.packet), f.read),
  ).rejects.toThrow("reference differs");
});
it("rejects modified and missing bytes", async () => {
  const f = await fixture();
  const name = `assets/${f.packet.baseline.imageSha256}.png`;
  f.assets.set(name, new Uint8Array([4]));
  await expect(
    verifyScreenshotAssets(encode(f.packet), f.read),
  ).rejects.toThrow("SHA-256 mismatch");
  f.assets.delete(name);
  await expect(
    verifyScreenshotAssets(encode(f.packet), f.read),
  ).rejects.toThrow("Missing raw asset");
});
it("verifies diff bytes while withholding trust in their pixel meaning", async () => {
  const f = await fixture();
  const diff = new Uint8Array([9]);
  const packet = { ...f.packet, diffSha256: await sha256(diff) };
  f.assets.set(`assets/${packet.diffSha256}.png`, diff);
  expect((await verifyScreenshotAssets(encode(packet), f.read)).diff).toEqual(
    diff,
  );
  f.assets.set(`assets/${packet.diffSha256}.png`, new Uint8Array([8]));
  await expect(verifyScreenshotAssets(encode(packet), f.read)).rejects.toThrow(
    "SHA-256 mismatch",
  );
});
it("bounds bytes before hashing image payloads", async () => {
  const f = await fixture();
  f.assets.set(
    `assets/${f.packet.baseline.imageSha256}.png`,
    new Uint8Array(20 * 1024 * 1024 + 1),
  );
  await expect(
    verifyScreenshotAssets(encode(f.packet), f.read),
  ).rejects.toThrow("exceed");
});
it("rejects incompatible collection capture versions", async () => {
  const f = await fixture();
  const name = `assets/${f.packet.baseline.collectionSha256}.json`;
  const m = JSON.parse(new TextDecoder().decode(f.assets.get(name)));
  m.context.environment.toolVersion = "0.0.0";
  const bytes = encode(m),
    hash = await sha256(bytes);
  f.assets.set(`assets/${hash}.json`, bytes);
  f.packet.baseline.collectionSha256 = hash;
  await expect(
    verifyScreenshotAssets(encode(f.packet), f.read),
  ).rejects.toThrow("tool version differs");
});
