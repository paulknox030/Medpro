import { expect, test } from "@playwright/test";
import {
  completeGuidedCheck,
  expectNoHorizontalOverflow,
  openDirectRequest,
} from "./helpers";

const exactWidths = [320, 479, 480, 767, 768, 979, 980, 1440] as const;

for (const width of exactWidths) {
  test(`AT-021: required landing reflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/mailback");
    await expectNoHorizontalOverflow(page);

    const bodySize = await page.locator("body").evaluate((body) =>
      Number.parseFloat(getComputedStyle(body).fontSize),
    );
    expect(bodySize).toBeGreaterThanOrEqual(16);

    const menuButton = page.getByRole("button", { name: /Open menu|Close menu/ });
    if (width < 980) {
      await expect(menuButton).toBeVisible();
    } else {
      await expect(menuButton).toHaveCount(0);
      await expect(
        page.getByRole("navigation", { name: "Primary" }),
      ).toBeVisible();
    }

    const primary = page.getByRole("link", {
      name: "Check my options",
      exact: true,
    }).first();
    const secondary = page.getByRole("link", {
      name: "Talk to a specialist",
      exact: true,
    });
    const primaryBox = await primary.boundingBox();
    const secondaryBox = await secondary.boundingBox();
    expect(primaryBox).not.toBeNull();
    expect(secondaryBox).not.toBeNull();
    if (width < 480) {
      expect(secondaryBox!.y).toBeGreaterThanOrEqual(
        primaryBox!.y + primaryBox!.height,
      );
    }
  });
}

test("AT-021: check, result, request, and confirmation do not overflow at 320px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 1000 });
  await page.goto("/mailback/check");
  await expectNoHorizontalOverflow(page);

  await completeGuidedCheck(page);
  await expectNoHorizontalOverflow(page);

  await openDirectRequest(page);
  await expectNoHorizontalOverflow(page);
});

test("AT-021: 400% zoom equivalent reflows without overflow", async ({ page }) => {
  // Playwright cannot change browser UI zoom. WCAG 400% reflow from a
  // 1280px desktop viewport is automated at its 320 CSS px equivalent here;
  // the real browser-zoom action remains in the manual protocol.
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto("/mailback");
  await expectNoHorizontalOverflow(page);
});
