import { test, expect } from "@playwright/test";

test("architecture explains the call in one tab on desktop and mobile", async ({
  page,
}) => {
  await page.goto("/architecture");
  await expect(
    page.getByRole("heading", { name: "Agentplace Luna" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "1. Voice" }).click();
  await expect(page.locator('[aria-live="polite"]')).toContainText("WebRTC");
  await page.getByRole("button", { name: "2. Decision" }).click();
  await expect(page.locator('[aria-live="polite"]')).toContainText("MCP");
  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByRole("button", { name: "3. Confirmation" }).click();
  await expect(
    page.getByRole("button", { name: "3. Confirmation" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("heading", { name: "Simulated booking" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Browser" })).toBeHidden();
  await page.getByRole("button", { name: "Overview" }).click();
  await expect(page.getByRole("heading", { name: "Browser" })).toBeVisible();
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(375);
  await page.getByRole("link", { name: "Testing & Performance" }).click();
  await expect(page).toHaveURL(/\/performance$/);
  expect(page.context().pages()).toHaveLength(1);
});
