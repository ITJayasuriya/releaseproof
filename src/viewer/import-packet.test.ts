import { expect, test } from "vitest";
import { importPacket } from "./import-packet";
import type { PacketFile } from "./import-packet";
const signal = new AbortController().signal;
function file(name: string, size = 2): PacketFile {
  return {
    name,
    size,
    arrayBuffer: async () => new TextEncoder().encode("{}").buffer,
  };
}
test("rejects selection budgets before reading any file", async () => {
  for (const files of [
    [],
    Array(204).fill(file("packet.json")),
    [file("packet.json", 21 * 1024 * 1024)],
    [file("packet.json"), file("packet.json")],
    [file("../packet.json")],
    [file("report.html")],
  ])
    await expect(importPacket(files, signal)).rejects.toThrow();
  const files = Array.from({ length: 6 }, (_, index) =>
    file(index.toString().padStart(64, "0") + ".json", 20 * 1024 * 1024),
  );
  await expect(importPacket(files, signal)).rejects.toThrow(/100 MiB/);
});
test("missing manifest and cancellation fail explicitly", async () => {
  await expect(
    importPacket([file("a".repeat(64) + ".json")], signal),
  ).rejects.toThrow(/Missing/);
  const controller = new AbortController();
  controller.abort();
  await expect(
    importPacket([file("packet.json")], controller.signal),
  ).rejects.toThrow();
});
