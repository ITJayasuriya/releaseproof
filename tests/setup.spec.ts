import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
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
  await page.getByLabel("Packet files").setInputFiles(files);
  await expect(
    page.getByRole("heading", { name: "Review the evidence", exact: true }),
  ).toBeFocused();
  await expect(page.getByText("Packet verified. Summary ready.")).toBeVisible();
  await page.getByText("Inspect raw samples for LCP", { exact: true }).click();
  await expect(page.getByRole("table")).toBeVisible();
  await expect(page.getByRole("row")).toHaveCount(11);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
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
  await page.getByRole("button", { name: "Clear packet" }).click();
  await expect(page.getByText("No packet loaded.")).toBeVisible();
  await page.getByLabel("Packet files").setInputFiles(files);
  await expect(page.getByText("Packet verified. Summary ready.")).toBeVisible();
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
