import { expect, it } from "vitest";
import { packetFileReader, type PacketFile } from "./packet-files";
const signal = new AbortController().signal;
const bytes = new Uint8Array([1, 2]);
const file = (name: string, size = bytes.length): PacketFile => ({
  name,
  size,
  arrayBuffer: async () => bytes.buffer,
});
it("allows only selected generated extensions, preserving JSON-only lab import", async () => {
  const name = `${"a".repeat(64)}.png`;
  expect(() => packetFileReader([file(name)], signal, ["json"])).toThrow();
  expect(
    await packetFileReader([file(name)], signal, ["json", "png"])(name),
  ).toEqual(bytes);
  for (const name of [
    "image.svg",
    "../packet.json",
    `${"a".repeat(64)}Xpng`,
    "packet.json.png",
    `${"a".repeat(64)}.html`,
  ])
    expect(() =>
      packetFileReader([file(name)], signal, ["json", "png", "jpeg"]),
    ).toThrow();
});
it("rejects duplicate, oversized and excessive selections before reading", () => {
  let reads = 0;
  const f = {
    ...file("packet.json"),
    arrayBuffer: async () => {
      reads++;
      return bytes.buffer;
    },
  };
  for (const files of [
    [f, f],
    Array(204).fill(f),
    [f, file(`${"b".repeat(64)}.png`, 21 * 1024 * 1024)],
  ])
    expect(() => packetFileReader(files, signal, ["json", "png"])).toThrow();
  expect(reads).toBe(0);
});
it("rejects missing, changed and cancelled reads", async () => {
  const reader = packetFileReader([file("packet.json", 3)], signal, ["json"]);
  await expect(reader("missing.json")).rejects.toThrow("Missing");
  await expect(reader("packet.json")).rejects.toThrow("size changed");
  const controller = new AbortController();
  const f = {
    ...file("packet.json"),
    arrayBuffer: async () => {
      controller.abort();
      return bytes.buffer;
    },
  };
  await expect(
    packetFileReader([f], controller.signal, ["json"])("packet.json"),
  ).rejects.toThrow();
});
