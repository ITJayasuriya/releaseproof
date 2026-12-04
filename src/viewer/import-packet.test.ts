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

test("dispatches axe only after raw collection and report verification", async () => {
  const { mkdtemp, mkdir, readFile, writeFile, readdir, rm } =
    await import("node:fs/promises");
  const { join } = await import("node:path");
  const { tmpdir } = await import("node:os");
  const { createHash } = await import("node:crypto");
  const { buildAxePacket } = await import("../evidence/build-axe-packet");
  const root = await mkdtemp(join(tmpdir(), "releaseproof-import-"));
  try {
    const input = join(root, "input");
    const out = join(root, "out");
    await mkdir(input);
    const lab = JSON.parse(
      await readFile("fixtures/collections/baseline/collection.json", "utf8"),
    );
    const raw = await readFile("fixtures/axe/synthetic.json");
    await writeFile(join(input, "report.json"), raw);
    await writeFile(
      join(input, "axe-collection.json"),
      JSON.stringify({
        schemaVersion: 1,
        kind: "releaseproof-axe-collection",
        context: {
          revision: "a".repeat(40),
          scenario: lab.scenario,
          environment: { ...lab.environment, toolVersion: "4.14.1" },
          scopeFingerprint: "b".repeat(64),
        },
        report: {
          path: "report.json",
          sha256: createHash("sha256").update(raw).digest("hex"),
        },
      }),
    );
    await buildAxePacket(input, input, out);
    const paths = [
      join(out, "packet.json"),
      ...(await readdir(join(out, "assets"))).map((name) =>
        join(out, "assets", name),
      ),
    ];
    const files = await Promise.all(
      paths.map(async (path) => {
        const bytes = new Uint8Array(await readFile(path));
        return {
          name: path.split("/").at(-1)!,
          size: bytes.length,
          arrayBuffer: async () => bytes.buffer,
        };
      }),
    );
    const result = await importPacket(files, signal);
    expect(result.kind).toBe("axe");
    if (result.kind !== "axe") throw new Error("Expected axe");
    expect(result.comparison).toMatchObject({
      status: "observations",
      findings: [{ lifecycle: "persistent" }],
    });
    const corrupt = files.map((f) =>
      f.name === "packet.json"
        ? f
        : {
            ...f,
            size: 2,
            arrayBuffer: async () => new TextEncoder().encode("{}").buffer,
          },
    );
    await expect(importPacket(corrupt, signal)).rejects.toThrow(/SHA-256/);
    for (const kind of ["releaseproof-unknown", "releaseproof-axe"]) {
      const invalid = new TextEncoder().encode(
        JSON.stringify({ kind, schemaVersion: 99 }),
      );
      await expect(
        importPacket(
          [
            {
              name: "packet.json",
              size: invalid.length,
              arrayBuffer: async () => invalid.buffer,
            },
          ],
          signal,
        ),
      ).rejects.toThrow();
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
