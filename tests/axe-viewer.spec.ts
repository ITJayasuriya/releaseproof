import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdtemp, mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";

let root: string;
async function packet(variant: string) {
  const out = resolve(root, variant);
  const lab = JSON.parse(
    await readFile("fixtures/collections/baseline/collection.json", "utf8"),
  );
  const original = JSON.parse(
    await readFile("fixtures/axe/synthetic.json", "utf8"),
  );
  for (const side of ["baseline", "candidate"]) {
    const dir = resolve(root, `${variant}-${side}`);
    await mkdir(dir);
    const report = structuredClone(original);
    const rule = original.violations[0];
    const node = (id: string, target: string) => ({
      ...structuredClone(rule),
      id,
      nodes: [{ target: [target] }],
    });
    report.violations = [
      node("persistent-rule", "#same"),
      node(side === "baseline" ? "resolved-rule" : "new-rule", "#change"),
    ];
    report.inapplicable = [
      {
        ...node(side === "baseline" ? "new-rule" : "resolved-rule", "#change"),
        nodes: [],
      },
    ];
    report.incomplete = [node("unknown-rule", "#manual")];
    report.violations[0].help =
      '<img src=x onerror="window.importExecuted=true">';
    const bytes = JSON.stringify(report);
    await writeFile(resolve(dir, "report.json"), bytes);
    await writeFile(
      resolve(dir, "axe-collection.json"),
      JSON.stringify({
        schemaVersion: 1,
        kind: "releaseproof-axe-collection",
        context: {
          revision: (side === "baseline" ? "a" : "b").repeat(40),
          scenario: lab.scenario,
          environment: { ...lab.environment, toolVersion: "4.14.1" },
          scopeFingerprint: (variant === "mismatch" && side === "candidate"
            ? "d"
            : "c"
          ).repeat(64),
        },
        report: {
          path: "report.json",
          sha256: createHash("sha256").update(bytes).digest("hex"),
        },
      }),
    );
  }
  execFileSync(process.execPath, [
    "src/cli/main.ts",
    "build-axe",
    "--baseline",
    resolve(root, `${variant}-baseline`),
    "--candidate",
    resolve(root, `${variant}-candidate`),
    "--out",
    out,
  ]);
  return out;
}
test.beforeAll(async () => {
  root = await mkdtemp(resolve(tmpdir(), "releaseproof-axe-viewer-"));
});
test.afterAll(async () => {
  await rm(root, { recursive: true, force: true });
});

test("axe CLI observations support keyboard inspection, filters, offline import and safe text", async ({
  page,
  context,
}, info) => {
  const out = await packet("observations");
  await page.goto("/");
  // shortcut: Firefox1572 crashes on ARIA locators plus axe; restore semantic locators after upstream #43967 ships.
  await expect(page.locator('label[for="packet-directory"]')).toHaveText(
    "Packet directory",
  );
  await page.locator("#packet-directory").setInputFiles(out);
  await expect(page.locator("h1")).toBeFocused();
  await expect(page.getByText("4 observations shown")).toBeVisible();
  await expect(page.locator(".finding")).toHaveCount(4);
  await expect(page.locator('label[for="finding-lifecycle"]')).toHaveText(
    "Observation lifecycle",
  );
  await page.locator("#finding-lifecycle").selectOption("unknown");
  await expect(page.locator(".finding")).toHaveCount(1);
  await expect(page.getByText("A node needs manual review.")).toBeVisible();
  await page.locator("#finding-lifecycle").selectOption("persistent");
  const disclosure = page.getByText(
    "Inspect baseline and candidate observation",
    { exact: true },
  );
  await disclosure.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByText('<img src=x onerror="window.importExecuted=true">', {
      exact: true,
    }),
  ).toHaveCount(2);
  await expect(page.locator(".finding img")).toHaveCount(0);
  await page.screenshot({
    path: info.outputPath("axe-desktop.png"),
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: info.outputPath("axe-mobile.png"),
    fullPage: true,
  });
  for (const value of ["newly_observed", "resolved_observation"]) {
    await page.locator("#finding-lifecycle").selectOption(value);
    await expect(page.locator(".finding")).toHaveCount(1);
  }
  await context.setOffline(true);
  await page
    .locator("button")
    .filter({ hasText: /^Clear packet$/ })
    .click();
  await page.locator("#packet-directory").setInputFiles(out);
  await expect(page.getByText("4 observations shown")).toBeVisible();
  await page.locator("#finding-lifecycle").selectOption("persistent");
  await disclosure.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByText('<img src=x onerror="window.importExecuted=true">', {
      exact: true,
    }),
  ).toHaveCount(2);
  // Scan last: Firefox1572 also crashes when React updates nodes read by axe.
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
test("scope mismatch withholds lifecycle claims and a rejected packet can recover", async ({
  page,
}) => {
  const out = await packet("mismatch");
  await page.goto("/");
  await page.getByLabel("Packet directory", { exact: true }).setInputFiles(out);
  await expect(
    page.getByText("Not comparable — scopeFingerprint mismatch"),
  ).toBeVisible();
  await expect(page.getByLabel("Observation lifecycle")).toHaveCount(0);
  await expect(page.locator(".finding-counts")).toHaveCount(0);
  await page.getByText("Inspect candidate nodes", { exact: true }).click();
  await expect(
    page.getByText("Candidate observations", { exact: true }),
  ).toBeVisible();
  const manifest = JSON.parse(
    await readFile(resolve(out, "packet.json"), "utf8"),
  );
  manifest.schemaVersion = 99;
  await page.getByLabel("Packet files").setInputFiles({
    name: "packet.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(manifest)),
  });
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "Accessibility observations",
      exact: true,
    }),
  ).toHaveCount(0);
  await page.getByLabel("Packet directory", { exact: true }).setInputFiles(out);
  await expect(page.getByText("Packet verified. Summary ready.")).toBeVisible();
});

test("bundled synthetic axe sample exposes all four lifecycles and resets filters", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Open synthetic axe sample", exact: true })
    .click();
  await expect(page.getByText("4 observations shown")).toBeVisible();
  await page.getByLabel("Observation lifecycle").selectOption("unknown");
  await expect(
    page.getByText("1 observation shown", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Open synthetic sample", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Lab metric comparison", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Open synthetic axe sample", exact: true })
    .click();
  await expect(page.getByText("4 observations shown")).toBeVisible();
});
