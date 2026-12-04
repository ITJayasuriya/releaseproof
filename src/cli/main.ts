import { buildScreenshotPacket } from "../evidence/screenshot-packet.ts";
import { buildAxePacket } from "../evidence/build-axe-packet.ts";
import { parseArgs } from "node:util";
import { buildLabPacket } from "../evidence/packet.ts";
import { loadAxeCollection } from "../evidence/axe-collection.ts";
import { compareAxe } from "../evidence/compare-axe.ts";

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      baseline: { type: "string" },
      candidate: { type: "string" },
      out: { type: "string" },
    },
  });
  if (
    positionals.length !== 1 ||
    !["build", "build-axe", "build-screenshots", "compare-axe"].includes(
      positionals[0]!,
    ) ||
    !values.baseline ||
    !values.candidate ||
    (positionals[0] === "compare-axe" ? values.out !== undefined : !values.out)
  ) {
    throw new Error(
      "Usage: npm run cli -- build --baseline <dir> --candidate <dir> --out <new-dir>; or build-axe --baseline <dir> --candidate <dir> --out <new-dir>; or build-screenshots --baseline <dir> --candidate <dir> --out <new-dir>; or compare-axe --baseline <dir> --candidate <dir>",
    );
  }
  let result;
  if (positionals[0] === "build") {
    result = await buildLabPacket(
      values.baseline,
      values.candidate,
      values.out!,
    );
  } else if (positionals[0] === "build-axe") {
    result = await buildAxePacket(
      values.baseline,
      values.candidate,
      values.out!,
    );
  } else if (positionals[0] === "build-screenshots") {
    result = await buildScreenshotPacket(
      values.baseline,
      values.candidate,
      values.out!,
    );
  } else {
    const baseline = await loadAxeCollection(values.baseline);
    const candidate = await loadAxeCollection(values.candidate);
    result = {
      kind: "releaseproof-axe-comparison",
      schemaVersion: 1,
      provenance: "caller_declared_hash_bound",
      baselineCollectionSha256: baseline.collectionSha256,
      candidateCollectionSha256: candidate.collectionSha256,
      comparison: compareAxe(baseline, candidate),
    };
  }
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
} catch (error) {
  // Never log report payloads or Zod issue values from imported files.
  const messages = [];
  let cause: unknown = error;
  for (let depth = 0; depth < 4 && cause instanceof Error; depth++) {
    messages.push(
      cause instanceof SyntaxError
        ? "Malformed JSON evidence"
        : cause.name === "ZodError"
          ? "Evidence does not match the supported schema"
          : cause.message,
    );
    cause = cause.cause;
  }
  process.stderr.write(`ReleaseProof: ${messages.join(": ")}\n`);
  process.exitCode = 2;
}
