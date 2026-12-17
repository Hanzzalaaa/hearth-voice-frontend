import { expect, test, type Page } from "@playwright/test";

function captureHydrationErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (/hydrat|didn't match|did not match/i.test(message.text())) {
      errors.push(message.text());
    }
  });

  return errors;
}

test("voice bars hydrate without style mismatches", async ({ page }) => {
  const errors = captureHydrationErrors(page);
  await page.goto("/");
  await page.waitForFunction(
    () => {
      const bars = document.querySelectorAll(".orb b");
      return (
        bars.length === 15 &&
        Array.from(bars).every((bar) =>
          /^\d+px$/.test((bar as HTMLElement).style.height),
        )
      );
    },
    undefined,
    { timeout: 3000 },
  );
  await page.locator("summary").click();
  await page.getByRole("checkbox").check();
  await expect(page.getByRole("checkbox")).toBeChecked();
  expect(errors).toEqual([]);
});

for (const path of ["/", "/architecture", "/performance"]) {
  test(`Loom body attribute survives hydration on ${path}`, async ({
    page,
  }) => {
    const errors = captureHydrationErrors(page);
    await page.addInitScript(() => {
      // Simulate Loom changing the parsed body before React attaches.
      const observer = new MutationObserver(() => {
        if (!document.body) return;
        document.body.setAttribute("data-loom-blur-type-mv3", "NONE");
        observer.disconnect();
      });
      observer.observe(document, { childList: true, subtree: true });
    });

    await page.goto(path);
    await page.getByRole("button", { name: "Use dark theme" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator("body")).toHaveAttribute(
      "data-loom-blur-type-mv3",
      "NONE",
    );
    await page.getByRole("button", { name: "Use light theme" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    expect(errors).toEqual([]);
  });
}
