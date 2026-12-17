import { test, expect } from "@playwright/test";

test("service details, transcript and help work on mobile without a call", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await page.getByRole("button", { name: "Plumbing", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("leaking pipe");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "How it works" }).click();
  await expect(page.getByRole("dialog")).toContainText("No real appointment");
  await page.getByLabel("Close help").click();
  await page.getByLabel("Expand transcript").click();
  await expect(page.getByRole("dialog")).toContainText(
    "conversation will appear",
  );
  await page.getByLabel("Close transcript").click();
  await page.getByLabel("Use dark theme").click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(375);
});
