import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { createHash } from "node:crypto";
import { readAxe } from "../../src/evidence/axe.ts";
import { axeContextSchema } from "../../src/evidence/compare-axe.ts";
import type { AxeContext } from "../../src/evidence/compare-axe.ts";

// Full-page collection only: consumers may not silently exclude rules or targets.
const scope = {
  collectorVersion: 1,
  context: "document",
  options: {
    reporter: "v2",
    selectors: true,
    iframes: true,
    resultTypes: ["violations", "incomplete", "passes", "inapplicable"],
  },
} as const;
export const axeScopeFingerprint = createHash("sha256")
  .update(JSON.stringify(scope))
  .digest("hex");

export async function collectAxe(
  page: Page,
  declared: Omit<AxeContext, "scopeFingerprint">,
) {
  const context = axeContextSchema.parse({
    ...declared,
    scopeFingerprint: axeScopeFingerprint,
  });
  const raw = await new AxeBuilder({ page })
    .options({ ...scope.options, resultTypes: [...scope.options.resultTypes] })
    .analyze();
  const bytes = new TextEncoder().encode(JSON.stringify(raw));
  const normalized = readAxe(bytes);
  if (normalized.toolVersion !== context.environment.toolVersion)
    throw new Error("Collected axe engine differs from declared tool version");
  return {
    bytes,
    context,
    sha256: createHash("sha256").update(bytes).digest("hex"),
  };
}
