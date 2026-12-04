import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { readAxe } from "./axe";

const fixture = JSON.parse(
  readFileSync(
    new URL("../../fixtures/axe/synthetic.json", import.meta.url),
    "utf8",
  ),
);
const encode = (input: unknown) =>
  new TextEncoder().encode(JSON.stringify(input));
it("normalizes the supported subset without retaining HTML, URLs or check data", () => {
  const report = structuredClone(fixture);
  report.violations[0].nodes[0].html = "<script>SECRET</script>";
  const result = readAxe(encode(report));
  expect(result.observations).toEqual([
    {
      ruleId: "button-name",
      target: ["#submit"],
      outcome: "violations",
      impact: "critical",
      description: "Buttons need accessible names",
      help: "Name the button",
    },
  ]);
  expect(JSON.stringify(result)).not.toContain("SECRET");
});
it("preserves iframe and shadow selector boundaries and unknown impact", () => {
  const report = structuredClone(fixture);
  report.violations[0].nodes[0] = { target: ["iframe", ["widget", "button"]] };
  delete report.violations[0].impact;
  expect(readAxe(encode(report)).observations[0]).toMatchObject({
    target: ["iframe", ["widget", "button"]],
    impact: null,
  });
});
it.each(["4.14.0", "4.15.0", "5.0.0"])(
  "rejects untested engine %s",
  (version) => {
    expect(() =>
      readAxe(
        encode({ ...fixture, testEngine: { name: "axe-core", version } }),
      ),
    ).toThrow("Unsupported");
  },
);
it.each(["violations", "incomplete", "passes", "inapplicable"])(
  "requires the %s outcome group",
  (group) => {
    const report = structuredClone(fixture);
    delete report[group];
    expect(() => readAxe(encode(report))).toThrow();
  },
);
it("keeps incomplete nodes distinct from violations", () => {
  const report = { ...fixture, violations: [], incomplete: fixture.violations };
  expect(readAxe(encode(report)).observations[0]?.outcome).toBe("incomplete");
});
it("preserves explicitly unknown node impact even when the rule has an impact", () => {
  const report = structuredClone(fixture);
  report.violations[0].nodes[0].impact = null;
  expect(readAxe(encode(report)).observations[0]?.impact).toBe(null);
});
it("rejects rule errors, missing targets, empty applicable rules and duplicate/conflicting observations", () => {
  const rule = fixture.violations[0];
  for (const report of [
    { ...fixture, violations: [{ ...rule, error: { message: "SECRET" } }] },
    { ...fixture, violations: [{ ...rule, nodes: [{}] }] },
    { ...fixture, violations: [{ ...rule, nodes: [] }] },
    { ...fixture, violations: [rule, rule] },
    {
      ...fixture,
      violations: [{ ...rule, nodes: [rule.nodes[0], rule.nodes[0]] }],
    },
    { ...fixture, passes: [rule] },
    { ...fixture, inapplicable: [{ ...rule, nodes: [] }] },
  ])
    expect(() => readAxe(encode(report))).toThrow();
});
it("bounds aggregate nodes, selectors, text, bytes, nesting and malformed UTF-8/JSON", () => {
  const rule = fixture.violations[0];
  const nodes = Array.from({ length: 5001 }, (_, i) => ({
    target: [`#n${i}`],
  }));
  for (const report of [
    {
      ...fixture,
      violations: [
        { ...rule, nodes },
        { ...rule, id: "other", nodes },
      ],
    },
    { ...fixture, violations: [{ ...rule, help: "x".repeat(4097) }] },
    { ...fixture, violations: [{ ...rule, nodes: [{ target: [] }] }] },
    {
      ...fixture,
      violations: [{ ...rule, nodes: [{ target: ["x".repeat(4097)] }] }],
    },
  ])
    expect(() => readAxe(encode(report))).toThrow();
  expect(() => readAxe(new Uint8Array(20 * 1024 * 1024 + 1))).toThrow("20 MiB");
  expect(() => readAxe(new Uint8Array([0xff]))).toThrow();
  expect(() => readAxe(new TextEncoder().encode("[".repeat(65)))).toThrow(
    "nesting",
  );
  expect(() => readAxe(new TextEncoder().encode('{"SECRET":oops}'))).toThrow(
    "Malformed JSON",
  );
});
