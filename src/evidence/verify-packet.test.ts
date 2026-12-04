import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";
import { buildLabPacket } from "./packet";
import { verifyLabPacket } from "./verify-packet";
import { parseJson } from "./json";

let root: string;
let bytes: Uint8Array<ArrayBuffer>;
let read: (name: string) => Promise<Uint8Array<ArrayBuffer>>;
beforeAll(async () => {
  root = await mkdtemp(resolve(tmpdir(), "releaseproof-verify-"));
  await buildLabPacket(
    "fixtures/collections/baseline",
    "fixtures/collections/candidate",
    resolve(root, "packet"),
  );
  bytes = new Uint8Array(await readFile(resolve(root, "packet/packet.json")));
  read = async (name) =>
    new Uint8Array(await readFile(resolve(root, "packet", name)));
});
afterAll(async () => {
  await rm(root, { recursive: true, force: true });
});
test("accepts CLI output with all raw evidence verified", async () => {
  const result = await verifyLabPacket(bytes, read);
  expect(result.packet.baseline.run.samples).toHaveLength(5);
  expect(result.packetId).toMatch(/^[a-f0-9]{64}$/);
});
test("rejects altered and missing raw assets", async () => {
  await expect(
    verifyLabPacket(bytes, async () => new TextEncoder().encode("{}")),
  ).rejects.toThrow(/SHA-256/);
  await expect(
    verifyLabPacket(bytes, async () => {
      throw new Error("Missing asset");
    }),
  ).rejects.toThrow(/Missing/);
});
test.each(["metric", "revision", "reason", "report", "duplicate"])(
  "rejects forged normalized %s",
  async (field) => {
    const packet = JSON.parse(new TextDecoder().decode(bytes));
    if (field === "metric") packet.candidate.run.samples[0].metrics.lcp = 0;
    if (field === "revision") packet.baseline.run.revision = "f".repeat(40);
    if (field === "reason")
      packet.candidate.reports[0].unavailable = { lcp: "absent" };
    if (field === "report") packet.baseline.reports.pop();
    if (field === "duplicate")
      packet.candidate.reports.push(packet.candidate.reports[0]);
    await expect(
      verifyLabPacket(new TextEncoder().encode(JSON.stringify(packet)), read),
    ).rejects.toThrow(/normalization/);
  },
);
test("rejects unsupported versions before reading assets", async () => {
  const packet = JSON.parse(new TextDecoder().decode(bytes));
  packet.schemaVersion = 2;
  await expect(
    verifyLabPacket(
      new TextEncoder().encode(JSON.stringify(packet)),
      async () => {
        throw new Error("Should not read");
      },
    ),
  ).rejects.toThrow();
});
test("bounded JSON rejects depth, encoding and malformed content without echo", () => {
  for (const value of ["[".repeat(65), '{"secret":"private-value",'])
    expect(() => parseJson(new TextEncoder().encode(value))).toThrow();
  expect(() => parseJson(new Uint8Array([255]))).toThrow();
});
