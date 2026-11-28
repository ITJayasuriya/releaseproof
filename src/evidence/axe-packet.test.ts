import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createHash } from "node:crypto";
import {
  mkdtemp,
  mkdir,
  readFile,
  writeFile,
  rm,
  readdir,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, afterEach, it, expect } from "vitest";
import { buildAxePacket } from "./build-axe-packet";
import { verifyAxePacket } from "./axe-packet";
import { verifyLabPacket } from "./verify-packet";

let root: string;
let baseline: string;
let candidate: string;
let output: string;
const encode = (value: unknown) =>
  new TextEncoder().encode(JSON.stringify(value));
const hash = (bytes: Uint8Array) =>
  createHash("sha256").update(bytes).digest("hex");
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "releaseproof-axe-packet-"));
  baseline = join(root, "baseline");
  candidate = join(root, "candidate");
  output = join(root, "packet");
  const lab = JSON.parse(
    await readFile("fixtures/collections/baseline/collection.json", "utf8"),
  );
  const raw = await readFile("fixtures/axe/synthetic.json");
  for (const [index, directory] of [baseline, candidate].entries()) {
    await mkdir(directory);
    await writeFile(join(directory, "report.json"), raw);
    await writeFile(
      join(directory, "axe-collection.json"),
      encode({
        schemaVersion: 1,
        kind: "releaseproof-axe-collection",
        context: {
          revision: String(index + 1).repeat(40),
          scenario: lab.scenario,
          environment: { ...lab.environment, toolVersion: "4.14.1" },
          scopeFingerprint: "a".repeat(64),
        },
        report: { path: "report.json", sha256: hash(raw) },
      }),
    );
  }
});
afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});
async function bytes() {
  return new Uint8Array(await readFile(join(output, "packet.json")));
}
async function asset(name: string) {
  return new Uint8Array(await readFile(join(output, name)));
}
it("roundtrips portable raw assets, recomputes findings and produces deterministic packets", async () => {
  const result = await buildAxePacket(baseline, candidate, output);
  const verified = await verifyAxePacket(await bytes(), asset);
  expect(verified.packetId).toBe(result.packetId);
  expect(verified.comparison).toEqual(result.comparison);
  expect(verified.comparison).toMatchObject({
    status: "observations",
    findings: [{ lifecycle: "persistent" }],
  });
  expect(verified.packet.evidence).toEqual({
    lighthouse: "unsupported",
    screenshots: "unsupported",
  });
  expect(await readdir(join(output, "assets"))).toHaveLength(3);
  await rm(baseline, { recursive: true });
  await rm(candidate, { recursive: true });
  expect((await verifyAxePacket(await bytes(), asset)).packetId).toBe(
    result.packetId,
  );
});
it("deduplicates identical assets and rejects changed or missing bytes", async () => {
  const result = await buildAxePacket(baseline, baseline, output);
  const second = await buildAxePacket(baseline, baseline, join(root, "second"));
  expect(second.packetId).toBe(result.packetId);
  expect(await readdir(join(output, "assets"))).toHaveLength(2);
  await expect(
    verifyAxePacket(await bytes(), async () => encode({})),
  ).rejects.toThrow("SHA-256");
  await expect(
    verifyAxePacket(await bytes(), async () => {
      throw new Error("Missing asset");
    }),
  ).rejects.toThrow("Missing asset");
});
it.each(["revision", "scope", "report", "version", "findings"])(
  "rejects forged %s without trusting supplied findings",
  async (field) => {
    await buildAxePacket(baseline, candidate, output);
    const packet = JSON.parse(new TextDecoder().decode(await bytes()));
    if (field === "revision") packet.baseline.context.revision = "f".repeat(40);
    if (field === "scope")
      packet.candidate.context.scopeFingerprint = "b".repeat(64);
    if (field === "report") packet.baseline.reportSha256 = "f".repeat(64);
    if (field === "version") packet.schemaVersion = 2;
    if (field === "findings") packet.findings = [];
    await expect(verifyAxePacket(encode(packet), asset)).rejects.toThrow();
  },
);
it("retains mismatch as not comparable and lab viewer rejects axe rather than presenting green", async () => {
  const path = join(candidate, "axe-collection.json");
  const manifest = JSON.parse(await readFile(path, "utf8"));
  manifest.context.scopeFingerprint = "b".repeat(64);
  await writeFile(path, encode(manifest));
  await buildAxePacket(baseline, candidate, output);
  const result = await verifyAxePacket(await bytes(), asset);
  expect(result.comparison).toMatchObject({
    status: "not_comparable",
    reason: "scopeFingerprint",
  });
  expect(result.comparison).not.toHaveProperty("findings");
  await expect(verifyLabPacket(await bytes(), asset)).rejects.toThrow();
});
it("preserves existing output, rejects overlap and cleans up locks on failure", async () => {
  await mkdir(output);
  await writeFile(join(output, "keep.txt"), "keep");
  await expect(buildAxePacket(baseline, candidate, output)).rejects.toThrow(
    "already exists",
  );
  expect(await readFile(join(output, "keep.txt"), "utf8")).toBe("keep");
  expect(await readdir(root)).not.toContain("packet.releaseproof-lock");
  await expect(
    buildAxePacket(baseline, candidate, join(baseline, "out")),
  ).rejects.toThrow("overlap");
});

it("builds portable packets through Node CLI and invalid input leaves no output or payload leak", async () => {
  const exec = promisify(execFile);
  const args = [
    new URL("../cli/main.ts", import.meta.url).pathname,
    "build-axe",
    "--baseline",
    baseline,
    "--candidate",
    candidate,
    "--out",
    output,
  ];
  const result = await exec(process.execPath, args);
  expect(result.stderr).toBe("");
  expect(JSON.parse(result.stdout).packetId).toBe(
    (await verifyAxePacket(await bytes(), asset)).packetId,
  );
  await rm(output, { recursive: true });
  await writeFile(
    join(candidate, "axe-collection.json"),
    '{"PRIVATE_TOKEN":oops}',
  );
  try {
    await exec(process.execPath, args);
    throw new Error("Expected invalid input");
  } catch (error) {
    expect(error).toMatchObject({ code: 2 });
    expect(String((error as { stderr: string }).stderr)).not.toContain(
      "PRIVATE_TOKEN",
    );
  }
  expect(await readdir(root)).toEqual(["baseline", "candidate"]);
});
