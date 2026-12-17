import { expect, test } from "@playwright/test";

test("saved performance report, evidence and audio work without a voice session", async ({
  page,
}) => {
  test.setTimeout(90000);
  const sockets: string[] = [];
  page.on("websocket", (socket) => {
    if (socket.url().includes("/voice")) sockets.push(socket.url());
  });
  await page.goto("/");
  await page.getByRole("link", { name: "Testing & Performance" }).click();
  await expect(
    page.getByRole("heading", { name: "Testing & Performance" }),
  ).toBeVisible({ timeout: 45000 });
  await expect(
    page.getByRole("row", { name: /Clear approvals accepted/ }),
  ).toContainText("10/10");
  await expect(
    page.getByRole("row", { name: /First audible reply/ }),
  ).toContainText("1.695 s");
  await page.getByText("Inspect caller replies").click();
  await expect(
    page.getByRole("row", { name: /Yeah, it looks good/ }),
  ).toContainText("HeldBooked");
  await page.getByText("Inspect caller replies").click();
  const audio = page.locator("audio");
  expect(
    await audio.evaluate((a: HTMLAudioElement) => a.networkState),
  ).toBeLessThan(3);
  await audio.evaluate((a: HTMLAudioElement) => a.play());
  await expect
    .poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime))
    .toBeGreaterThan(0);
  await page.getByRole("combobox").selectOption({ label: "4. Interruption" });
  await expect(audio).toHaveAttribute(
    "src",
    "/test-calls/interrupt-before.flac",
  );
  expect(await audio.evaluate((a: HTMLAudioElement) => a.paused)).toBe(true);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByLabel("Use dark theme").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(375);
  await page.getByRole("link", { name: "Voice booking" }).click();
  await expect(page.getByText("Start conversation")).toBeVisible();
  expect(sockets).toEqual([]);
});
