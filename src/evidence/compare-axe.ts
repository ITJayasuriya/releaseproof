import { z } from "zod";
import { readAxe } from "./axe.ts";
import type { AxeEvidence, AxeObservation } from "./axe.ts";
import { labRunSchema } from "./schema.ts";
import { sha256Schema } from "./collection-schema.ts";

export const axeContextSchema = z.strictObject({
  revision: labRunSchema.shape.revision,
  scenario: labRunSchema.shape.scenario,
  environment: labRunSchema.shape.environment,
  scopeFingerprint: sha256Schema,
});
export type AxeContext = z.infer<typeof axeContextSchema>;
type Input = { bytes: Uint8Array; context: unknown };
type Lifecycle =
  "newly_observed" | "resolved_observation" | "persistent" | "unknown";
const identity = (node: AxeObservation) =>
  JSON.stringify([node.ruleId, node.target]);

function ruleCoverage(report: AxeEvidence) {
  const coverage = new Map<string, "rule_incomplete" | null>();
  for (const rule of report.rules) {
    if (!coverage.has(rule.ruleId)) coverage.set(rule.ruleId, null);
    if (rule.outcome === "incomplete")
      coverage.set(rule.ruleId, "rule_incomplete");
  }
  return coverage;
}

export function compareAxe(baselineInput: Input, candidateInput: Input) {
  const baselineContext = axeContextSchema.parse(baselineInput.context);
  const candidateContext = axeContextSchema.parse(candidateInput.context);
  const baseline = readAxe(baselineInput.bytes);
  const candidate = readAxe(candidateInput.bytes);
  for (const [context, report] of [
    [baselineContext, baseline],
    [candidateContext, candidate],
  ] as const) {
    if (context.environment.toolVersion !== report.toolVersion)
      throw new Error("axe tool version does not match declared environment");
  }
  const evidence = { baseline, candidate, baselineContext, candidateContext };
  for (const field of [
    "scenario",
    "environment",
    "scopeFingerprint",
  ] as const) {
    if (
      JSON.stringify(baselineContext[field]) !==
      JSON.stringify(candidateContext[field])
    ) {
      return { ...evidence, status: "not_comparable", reason: field } as const;
    }
  }
  const left = new Map(
    baseline.observations.map((node) => [identity(node), node]),
  );
  const right = new Map(
    candidate.observations.map((node) => [identity(node), node]),
  );
  const keys = [...new Set([...left.keys(), ...right.keys()])].sort();
  const baselineCoverage = ruleCoverage(baseline);
  const candidateCoverage = ruleCoverage(candidate);
  const findings = keys.flatMap((key) => {
    const before = left.get(key) ?? null;
    const after = right.get(key) ?? null;
    if (
      (!before || before.outcome === "passes") &&
      (!after || after.outcome === "passes")
    )
      return [];
    let lifecycle: Lifecycle;
    let reason:
      "incomplete_node" | "rule_not_reported" | "rule_incomplete" | null = null;
    if (before?.outcome === "incomplete" || after?.outcome === "incomplete") {
      lifecycle = "unknown";
      reason = "incomplete_node";
    } else if (
      before?.outcome === "violations" &&
      after?.outcome === "violations"
    ) {
      lifecycle = "persistent";
    } else {
      const otherCoverage =
        before?.outcome === "violations" ? candidateCoverage : baselineCoverage;
      const node = before ?? after!;
      const counterpart = before?.outcome === "violations" ? after : before;
      // Exact passing-node evidence suffices; otherwise incomplete rule coverage prevents inference.
      reason =
        counterpart?.outcome === "passes"
          ? null
          : otherCoverage.has(node.ruleId)
            ? otherCoverage.get(node.ruleId)!
            : "rule_not_reported";
      lifecycle = reason
        ? "unknown"
        : before?.outcome === "violations"
          ? "resolved_observation"
          : "newly_observed";
    }
    return [
      {
        key,
        ruleId: (before ?? after!).ruleId,
        target: (before ?? after!).target,
        lifecycle,
        reason,
        baseline: before,
        candidate: after,
        matching: "exact_rule_and_target" as const,
      },
    ];
  });
  return { ...evidence, status: "observations", findings } as const;
}
