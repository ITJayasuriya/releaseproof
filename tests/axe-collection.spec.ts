import { test, expect } from "@playwright/test";
import { collectAxe } from "../examples/playwright/collect-axe";
import { compareAxe } from "../src/evidence/compare-axe";

test("real axe engine collection retains lifecycle evidence and rejects declared version disagreement", async ({
  page,
  browserName,
}) => {
  await page.goto("/");
  const context = {
    revision: "a".repeat(40),
    scenario: { id: "control", routeLabel: "/synthetic", state: "default" },
    environment: {
      browser: browserName,
      browserVersion: page.context().browser()!.version(),
      runner: "local-playwright",
      viewport: { ...page.viewportSize()!, deviceScaleFactor: 1 },
      locale: "en-US",
      theme: "light" as const,
      toolVersion: "4.14.1",
      settingsFingerprint: "synthetic-full-page-v1",
    },
  };
  await page.setContent(
    '<!doctype html><html lang="en"><head><title>Synthetic axe evidence</title></head><body><main><button id="control"></button></main></body></html>',
  );
  const baseline = await collectAxe(page, context);
  await page
    .locator("#control")
    .evaluate((node) => node.setAttribute("aria-label", "Submit"));
  const candidate = await collectAxe(page, {
    ...context,
    revision: "b".repeat(40),
  });
  const result = compareAxe(baseline, candidate);
  expect(result.status).toBe("observations");
  if (result.status !== "observations")
    throw new Error("Expected matching evidence");
  expect(
    result.findings.find((row) => row.ruleId === "button-name"),
  ).toMatchObject({
    lifecycle: "resolved_observation",
    baseline: { target: ["#control"] },
  });
  expect(baseline.sha256).toMatch(/^[a-f0-9]{64}$/);
  expect(candidate.context.scopeFingerprint).toBe(
    baseline.context.scopeFingerprint,
  );
  await expect(
    collectAxe(page, {
      ...context,
      environment: { ...context.environment, toolVersion: "4.0.0" },
    }),
  ).rejects.toThrow("engine differs");
});
