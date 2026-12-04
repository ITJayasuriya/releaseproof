import { afterEach, beforeEach, expect, it } from "vitest";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writePacket } from "./write-packet";
let root: string;
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "releaseproof-writer-"));
});
afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});
it("preserves binary asset bytes alongside JSON assets", async () => {
  const name = `${"a".repeat(64)}.png`;
  const bytes = new Uint8Array([0, 255, 128, 10]);
  await writePacket(
    join(root, "out"),
    "{}\n",
    new Map([
      [name, bytes],
      [`${"b".repeat(64)}.json`, new TextEncoder().encode("{}")],
    ]),
  );
  expect(
    new Uint8Array(await readFile(join(root, "out/assets", name))),
  ).toEqual(bytes);
  expect(await readFile(join(root, "out/packet.json"), "utf8")).toBe("{}\n");
});
it.each([
  "../escape.png",
  `${"a".repeat(64)}.svg`,
  "x.json",
  `${"a".repeat(64)}.png/../x`,
])("rejects unsafe asset name %s before creating files", async (name) => {
  await expect(
    writePacket(join(root, "out"), "{}", new Map([[name, new Uint8Array()]])),
  ).rejects.toThrow("Asset name");
  expect(await readdir(root)).toEqual([]);
});
it("rejects oversized binary output before acquiring a lock", async () => {
  await expect(
    writePacket(
      join(root, "out"),
      "{}",
      new Map([
        [`${"a".repeat(64)}.png`, new Uint8Array(20 * 1024 * 1024 + 1)],
      ]),
    ),
  ).rejects.toThrow("20 MiB");
  expect(await readdir(root)).toEqual([]);
});
