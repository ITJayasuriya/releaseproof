import { createHash } from "node:crypto";
import {
  mkdtemp,
  readFile,
  writeFile,
  rm,
  symlink,
  mkdir,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, afterEach, it, expect } from "vitest";
import { loadAxeCollection } from "./axe-collection";
import { compareAxe } from "./compare-axe";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const exec = promisify(execFile);
const cli = new URL("../cli/main.ts", import.meta.url).pathname;

let root: string;
let manifest: Awaited<ReturnType<typeof setup>>;
async function setup() {
  const lab = JSON.parse(
    await readFile(
      new URL(
        "../../fixtures/collections/baseline/collection.json",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  const bytes = await readFile(
    new URL("../../fixtures/axe/synthetic.json", import.meta.url),
  );
  await writeFile(join(root, "report.json"), bytes);
  return {
    schemaVersion: 1,
    kind: "releaseproof-axe-collection",
    context: {
      revision: lab.revision,
      scenario: lab.scenario,
      environment: { ...lab.environment, toolVersion: "4.14.1" },
      scopeFingerprint: "a".repeat(64),
    },
    report: {
      path: "report.json",
      sha256: createHash("sha256").update(bytes).digest("hex"),
    },
  };
}
async function save() {
  await writeFile(join(root, "axe-collection.json"), JSON.stringify(manifest));
}
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "releaseproof-axe-"));
  manifest = await setup();
  await save();
});
afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});
it("loads only declared bytes and keeps raw provenance for revalidation and comparison", async () => {
  await writeFile(join(root, "ignored.json"), "malformed undeclared data");
  const loaded = await loadAxeCollection(root);
  expect(loaded.provenance).toBe("caller_declared_hash_bound");
  expect(loaded.sha256).toBe(manifest.report.sha256);
  expect(loaded.collectionSha256).toBe(
    createHash("sha256").update(loaded.collectionBytes).digest("hex"),
  );
  const result = compareAxe(loaded, loaded);
  expect(result.status).toBe("observations");
  if (result.status === "observations")
    expect(result.findings[0]?.lifecycle).toBe("persistent");
});
it("compares hash-bound collections through the real CLI and withholds mismatched findings", async () => {
  const run = () =>
    exec(process.execPath, [
      cli,
      "compare-axe",
      "--baseline",
      root,
      "--candidate",
      root,
    ]);
  const { stdout, stderr } = await run();
  expect(stderr).toBe("");
  expect(JSON.parse(stdout)).toMatchObject({
    kind: "releaseproof-axe-comparison",
    schemaVersion: 1,
    provenance: "caller_declared_hash_bound",
    comparison: {
      status: "observations",
      findings: [{ lifecycle: "persistent" }],
    },
  });
  const candidate = join(root, "candidate");
  await mkdir(candidate);
  await writeFile(
    join(candidate, "report.json"),
    await readFile(join(root, "report.json")),
  );
  await writeFile(
    join(candidate, "axe-collection.json"),
    JSON.stringify({
      ...manifest,
      context: { ...manifest.context, scopeFingerprint: "b".repeat(64) },
    }),
  );
  const mismatch = JSON.parse(
    (
      await exec(process.execPath, [
        cli,
        "compare-axe",
        "--baseline",
        root,
        "--candidate",
        candidate,
      ])
    ).stdout,
  );
  expect(mismatch.comparison).toMatchObject({
    status: "not_comparable",
    reason: "scopeFingerprint",
  });
  expect(mismatch.comparison).not.toHaveProperty("findings");
  await writeFile(join(root, "axe-collection.json"), '{"SECRET_PAYLOAD":oops}');
  try {
    await run();
    throw new Error("Expected invalid collection");
  } catch (error) {
    expect(error).toMatchObject({ code: 2 });
    expect(String((error as { stderr: string }).stderr)).not.toContain(
      "SECRET_PAYLOAD",
    );
  }
  await expect(
    exec(process.execPath, [
      cli,
      "compare-axe",
      "--baseline",
      root,
      "--candidate",
      root,
      "--out",
      "unused",
    ]),
  ).rejects.toMatchObject({ code: 2 });
});
it("rejects tampered raw bytes, missing files and metadata/version disagreement", async () => {
  await writeFile(join(root, "report.json"), "{}");
  await expect(loadAxeCollection(root)).rejects.toThrow("SHA-256");
  manifest = await setup();
  manifest.context.environment.toolVersion = "4.0.0";
  await save();
  await expect(loadAxeCollection(root)).rejects.toThrow("tool version");
  await rm(join(root, "report.json"));
  await expect(loadAxeCollection(root)).rejects.toThrow();
});
it.each([
  "../report.json",
  "/tmp/report.json",
  "a\\report.json",
  "./report.json",
])("rejects unsafe path %s", async (path) => {
  manifest.report.path = path;
  await save();
  await expect(loadAxeCollection(root)).rejects.toThrow("relative file path");
});
it("rejects symlink reports without following them", async () => {
  await symlink(join(root, "report.json"), join(root, "alias.json"));
  manifest.report.path = "alias.json";
  await save();
  await expect(loadAxeCollection(root)).rejects.toThrow("Symlink");
});
it("rejects unsupported manifest versions, unexpected fields and malformed input with bounded errors", async () => {
  for (const value of [
    { ...manifest, schemaVersion: 2 },
    { ...manifest, SECRET: "payload" },
    { ...manifest, context: {} },
  ]) {
    await writeFile(join(root, "axe-collection.json"), JSON.stringify(value));
    await expect(loadAxeCollection(root)).rejects.toThrow(
      "Unsupported axe collection manifest",
    );
  }
  await writeFile(join(root, "axe-collection.json"), '{"SECRET":oops}');
  await expect(loadAxeCollection(root)).rejects.toThrow("Malformed JSON");
});
