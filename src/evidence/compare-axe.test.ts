import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { compareAxe } from "./compare-axe";

const fixture = JSON.parse(
  readFileSync(
    new URL("../../fixtures/axe/synthetic.json", import.meta.url),
    "utf8",
  ),
);
const lab = JSON.parse(
  readFileSync(
    new URL(
      "../../fixtures/collections/baseline/collection.json",
      import.meta.url,
    ),
    "utf8",
  ),
);
const context = {
  revision: lab.revision,
  scenario: lab.scenario,
  environment: { ...lab.environment, toolVersion: "4.14.1" },
  scopeFingerprint: "a".repeat(64),
};
const input = (report = fixture, declaration = context) => ({
  bytes: new TextEncoder().encode(JSON.stringify(report)),
  context: declaration,
});
const passing = { ...fixture, violations: [], passes: fixture.violations };
const empty = { ...fixture, violations: [] };
function findings(before = fixture, after = fixture) {
  const result = compareAxe(input(before), input(after));
  if (result.status !== "observations")
    throw new Error("Expected comparable evidence");
  return result.findings;
}
it("matches exact rule/target and retains impact/description changes for human review", () => {
  const candidate = structuredClone(fixture);
  candidate.violations[0].nodes[0].impact = "serious";
  expect(findings(fixture, candidate)[0]).toMatchObject({
    lifecycle: "persistent",
    matching: "exact_rule_and_target",
    baseline: { impact: "critical" },
    candidate: { impact: "serious" },
  });
});
it("reports newly observed and resolved observations using explicit rule coverage", () => {
  expect(findings(passing, fixture)[0]?.lifecycle).toBe("newly_observed");
  expect(findings(fixture, passing)[0]?.lifecycle).toBe("resolved_observation");
  const notApplicable = {
    ...empty,
    inapplicable: [{ ...fixture.violations[0], nodes: [] }],
  };
  expect(findings(fixture, notApplicable)[0]?.lifecycle).toBe(
    "resolved_observation",
  );
});
it("never turns missing rules, an empty report or incomplete coverage into resolved/new", () => {
  expect(findings(fixture, empty)[0]).toMatchObject({
    lifecycle: "unknown",
    reason: "rule_not_reported",
  });
  expect(findings(empty, fixture)[0]).toMatchObject({
    lifecycle: "unknown",
    reason: "rule_not_reported",
  });
  const incomplete = {
    ...empty,
    incomplete: [{ ...fixture.violations[0], nodes: [{ target: ["#other"] }] }],
  };
  expect(
    findings(fixture, incomplete).find((row) => row.target[0] === "#submit"),
  ).toMatchObject({ lifecycle: "unknown", reason: "rule_incomplete" });
  expect(
    findings(fixture, { ...empty, incomplete: fixture.violations })[0],
  ).toMatchObject({ lifecycle: "unknown", reason: "incomplete_node" });
});
it("does not use fuzzy selectors, flatten frame paths or conflate rule IDs", () => {
  const candidate = structuredClone(fixture);
  candidate.violations[0].nodes[0].target = ["#renamed"];
  expect(
    findings(fixture, candidate)
      .map((row) => row.lifecycle)
      .sort(),
  ).toEqual(["newly_observed", "resolved_observation"]);
  candidate.violations[0].id = "other-rule";
  expect(findings(fixture, candidate).map((row) => row.lifecycle)).toEqual([
    "unknown",
    "unknown",
  ]);
  candidate.violations[0].id = "button-name";
  candidate.violations[0].nodes[0].target = [["#submit"]];
  expect(findings(fixture, candidate)).toHaveLength(2);
});
it.each(["scenario", "environment", "scopeFingerprint"] as const)(
  "withholds all lifecycle results for mismatched %s",
  (field) => {
    const changed = structuredClone(context);
    if (field === "scenario") changed.scenario.state = "other-state";
    if (field === "environment") changed.environment.viewport.width += 1;
    if (field === "scopeFingerprint") changed.scopeFingerprint = "b".repeat(64);
    const result = compareAxe(input(), input(fixture, changed));
    expect(result).toMatchObject({ status: "not_comparable", reason: field });
    expect(result).not.toHaveProperty("findings");
    expect(result.baseline.observations).toHaveLength(1);
  },
);
it("rejects malformed provenance and forged tool version instead of assuming a match", () => {
  expect(() => compareAxe(input(), { ...input(), context: {} })).toThrow();
  expect(() =>
    compareAxe(
      input(),
      input(fixture, {
        ...context,
        environment: { ...context.environment, toolVersion: "4.0.0" },
      }),
    ),
  ).toThrow();
});
it("emits deterministic rows, includes incomplete-only nodes, and excludes pass-only nodes", () => {
  expect(findings(passing, passing)).toEqual([]);
  const incomplete = { ...empty, incomplete: fixture.violations };
  expect(findings(empty, incomplete)[0]).toMatchObject({
    lifecycle: "unknown",
    reason: "incomplete_node",
  });
  expect(findings()).toEqual(findings());
});
