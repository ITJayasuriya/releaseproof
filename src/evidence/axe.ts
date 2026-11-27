import { z } from "zod";
import { parseJson } from "./json.ts";

const text = z.string().min(1).max(4096);
const impact = z.enum(["minor", "moderate", "serious", "critical"]).nullable();
// Keep frame/shadow boundaries: flattening selectors can merge distinct nodes.
export const axeTargetSchema = z
  .array(z.union([text, z.array(text).min(1).max(32)]))
  .min(1)
  .max(32);
const nodeSchema = z.object({
  target: axeTargetSchema,
  impact: impact.optional(),
});
const ruleSchema = z.object({
  id: z.string().min(1).max(200),
  impact: impact.optional(),
  description: text,
  help: text,
  nodes: z.array(nodeSchema).max(10000),
  error: z.unknown().optional(),
});
const reportSchema = z.object({
  testEngine: z.object({
    name: z.literal("axe-core"),
    version: z.literal("4.14.1"),
  }),
  timestamp: z.iso.datetime(),
  violations: z.array(ruleSchema).max(1000),
  incomplete: z.array(ruleSchema).max(1000),
  passes: z.array(ruleSchema).max(1000),
  inapplicable: z.array(ruleSchema).max(1000),
});
export type AxeOutcome =
  "violations" | "incomplete" | "passes" | "inapplicable";
export type AxeTarget = z.infer<typeof axeTargetSchema>;
export type AxeObservation = {
  ruleId: string;
  target: AxeTarget;
  outcome: Exclude<AxeOutcome, "inapplicable">;
  impact: z.infer<typeof impact>;
  description: string;
  help: string;
};

export function readAxe(bytes: Uint8Array) {
  const parsed = reportSchema.safeParse(parseJson(bytes));
  // Validator diagnostics can include imported text: keep public errors bounded.
  if (!parsed.success)
    throw new Error("Unsupported or malformed axe-core 4.14.1 report");
  const report = parsed.data;
  const rules: { ruleId: string; outcome: AxeOutcome }[] = [];
  const observations: AxeObservation[] = [];
  const seen = new Set<string>();
  const groups = [
    "violations",
    "incomplete",
    "passes",
    "inapplicable",
  ] as const;
  for (const outcome of groups) {
    for (const rule of report[outcome]) {
      if (rule.error !== undefined)
        throw new Error(
          "axe rule execution failed; collect a successful report",
        );
      // A rule can have both passing and failing nodes; duplicate group entries cannot.
      const key = JSON.stringify([outcome, rule.id]);
      if (seen.has(key)) throw new Error("Duplicate axe rule result");
      seen.add(key);
      if ((outcome === "inapplicable") !== (rule.nodes.length === 0)) {
        throw new Error("axe result has incompatible node coverage");
      }
      rules.push({ ruleId: rule.id, outcome });
      const targets = new Set<string>();
      for (const node of rule.nodes) {
        const targetKey = JSON.stringify(node.target);
        if (targets.has(targetKey))
          throw new Error("Duplicate axe node target");
        targets.add(targetKey);
        if (outcome !== "inapplicable")
          observations.push({
            ruleId: rule.id,
            target: node.target,
            outcome,
            impact:
              node.impact === undefined ? (rule.impact ?? null) : node.impact,
            description: rule.description,
            help: rule.help,
          });
        if (observations.length > 10000)
          throw new Error("axe report exceeds 10000 nodes");
      }
    }
  }
  // Conflicting outcomes for the same rule/target are ambiguous, never a pass.
  const identities = observations.map(({ ruleId, target }) =>
    JSON.stringify([ruleId, target]),
  );
  if (new Set(identities).size !== identities.length)
    throw new Error("Conflicting axe node outcomes");
  const applicable = new Set(
    rules.filter((r) => r.outcome !== "inapplicable").map((r) => r.ruleId),
  );
  if (
    rules.some((r) => r.outcome === "inapplicable" && applicable.has(r.ruleId))
  )
    throw new Error("Conflicting axe rule coverage");
  return {
    toolVersion: report.testEngine.version,
    collectedAt: report.timestamp,
    rules,
    observations,
  };
}

export type AxeEvidence = ReturnType<typeof readAxe>;
