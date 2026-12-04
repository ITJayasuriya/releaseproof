import { test, expect } from "@playwright/test";

// Upstream microsoft/playwright#43967: Firefox1572 crashes across script worlds.
test("ARIA label reflection and accessible-name lookup work across script worlds", async ({
  page,
}) => {
  await page.setContent(
    '<span id="label">Save</span><button aria-labelledby="label">Continue</button>',
  );
  await page.evaluate(
    () => document.querySelector("button")!.ariaLabelledByElements,
  );
  await expect(
    page.getByRole("button", { name: "Save", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Save", exact: true }).click();
});
