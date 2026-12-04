import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import {
  mkdtemp,
  readdir,
  readFile,
  rm,
  cp,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { execFileSync } from "node:child_process";

let root: string;
let files: string[];
test.beforeAll(async () => {
  root = await mkdtemp(resolve(tmpdir(), "releaseproof-browser-"));
  execFileSync(process.execPath, [
    "src/cli/main.ts",
    "build",
    "--baseline",
    "fixtures/collections/baseline",
    "--candidate",
    "fixtures/collections/candidate",
    "--out",
    resolve(root, "packet"),
  ]);
  files = [
    resolve(root, "packet/packet.json"),
    ...(await readdir(resolve(root, "packet/assets"))).map((name) =>
      resolve(root, "packet/assets", name),
    ),
  ];
});
test.afterAll(async () => {
  await rm(root, { recursive: true, force: true });
});
test("real CLI packet imports, exposes raw evidence and clears without persistence", async ({
  page,
  context,
}, testInfo) => {
  await page.goto("/");
  // shortcut: Firefox1572 crashes on ARIA locators plus axe; restore semantic locators after upstream #43967 ships.
  await expect(page.locator('label[for="packet-files"]')).toHaveText(
    "Packet files (maximum 100 MiB)",
  );
  await page.locator("#packet-files").setInputFiles(files);
  await expect(page.locator("h1")).toBeFocused();
  await expect(page.getByText("Packet verified. Summary ready.")).toBeVisible();
  await page.getByText("Inspect raw samples for LCP", { exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("table:visible")).toBeVisible();
  await expect(page.locator("tr:visible")).toHaveCount(11);
  await page.screenshot({
    path: testInfo.outputPath("summary-desktop.png"),
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: testInfo.outputPath("summary-mobile.png"),
    fullPage: true,
  });
  await context.setOffline(true);
  await page
    .locator("button")
    .filter({ hasText: /^Clear packet$/ })
    .click();
  await expect(page.getByText("No packet loaded.")).toBeVisible();
  await page.locator("#packet-files").setInputFiles(files);
  await expect(page.getByText("Packet verified. Summary ready.")).toBeVisible();
  await page.getByText("Inspect raw samples for LCP", { exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("tr:visible")).toHaveCount(11);
  // Scan last: Firefox1572 also crashes when React updates nodes read by axe.
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
test("rejects malformed or tampered packets and recovers", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Packet files").setInputFiles({
    name: "packet.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"secret":'),
  });
  await expect(page.getByRole("alert")).toContainText("Packet rejected");
  await expect(
    page.getByText("Lab metric comparison", { exact: true }),
  ).toHaveCount(0);
  const packet = JSON.parse(await readFile(files[0]!, "utf8"));
  packet.baseline.run.samples[0].metrics.lcp = 0;
  await page.getByLabel("Packet files").setInputFiles([
    {
      name: "packet.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(packet)),
    },
    ...(await Promise.all(
      files.slice(1).map(async (path) => ({
        name: path.split("/").at(-1)!,
        mimeType: "application/json",
        buffer: await readFile(path),
      })),
    )),
  ]);
  await expect(page.getByRole("alert")).toBeVisible();
  await page.getByLabel("Packet files").setInputFiles(files);
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(page.getByText("Packet verified. Summary ready.")).toBeVisible();
});

test("bundled sample and directory selection use verified imports", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Open synthetic sample" }).click();
  await expect(page.getByText("Packet verified. Summary ready.")).toBeVisible();
  await expect(
    page.getByText("Median delta: 250 ms", { exact: false }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Clear packet" }).click();
  await page
    .getByLabel("Packet directory", { exact: true })
    .setInputFiles(resolve(root, "packet"));
  await expect(page.getByText("Packet verified. Summary ready.")).toBeVisible();
});

for (const variant of ["environment", "insufficient"] as const) {
  test(`${variant} evidence withholds every delta`, async ({ page }) => {
    const input = resolve(root, variant);
    await cp("fixtures/collections/candidate", input, { recursive: true });
    const manifestPath = resolve(input, "collection.json");
    const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
    if (variant === "environment") manifest.environment.viewport.width += 1;
    else manifest.reports = manifest.reports.slice(0, 4);
    await writeFile(manifestPath, JSON.stringify(manifest));
    const out = resolve(root, `${variant}-packet`);
    execFileSync(process.execPath, [
      "src/cli/main.ts",
      "build",
      "--baseline",
      "fixtures/collections/baseline",
      "--candidate",
      input,
      "--out",
      out,
    ]);
    await page.goto("/");
    await page
      .getByLabel("Packet directory", { exact: true })
      .setInputFiles(out);
    await expect(
      page.getByText("Packet verified. Summary ready."),
    ).toBeVisible();
    await expect(
      page.getByText(
        variant === "environment"
          ? "Environment mismatch — delta withheld"
          : "Fewer than five samples per revision — delta withheld",
        { exact: true },
      ),
    ).toHaveCount(3);
    await expect(page.getByText("Median delta:", { exact: false })).toHaveCount(
      0,
    );
    await page
      .getByText("Inspect raw samples for LCP", { exact: true })
      .click();
    await expect(page.getByRole("row")).toHaveCount(
      variant === "environment" ? 11 : 10,
    );
  });
}
