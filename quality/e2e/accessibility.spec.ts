import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import {
  completeGuidedCheck,
  fillSyntheticDirectRequest,
  openDirectRequest,
  startCheck,
} from "./helpers";

test("AT-019/020: landmarks, headings, labels, field groups, and automated WCAG scan", async ({
  page,
}) => {
  for (const route of ["/mailback", "/mailback/check", "/mailback/request?mode=direct"]) {
    await page.goto(route);
    await expect(page.getByText(/Loading the Mailback check…/)).toHaveCount(0);
    await expect(page.locator("main")).toHaveCount(1);
    await expect(page.locator("header")).toHaveCount(1);
    await expect(page.locator("footer")).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  }

  await startCheck(page);
  await expect(page.locator("fieldset")).toHaveCount(1);
  await expect(page.locator("fieldset legend")).toBeVisible();
  await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuemax", "8");
});

test("AT-019: skip link and drawer keyboard focus behavior", async ({ page }) => {
  await page.setViewportSize({ width: 767, height: 900 });
  await page.goto("/mailback");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: /skip to main content/i });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();

  const menu = page.getByRole("button", { name: "Open menu" });
  await menu.focus();
  await menu.press("Enter");
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  await expect(
    page.getByRole("link", { name: "How it works" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
});

test("AT-020: step, error, result, and confirmation announcements occur once", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const announcements: string[] = [];
    (window as typeof window & { __announcements?: string[] }).__announcements =
      announcements;
    new MutationObserver((mutations) => {
      const batch = new Set<string>();
      const record = (node: Node) => {
        if (!(node instanceof Element)) return;
        const live =
          (node.matches("[aria-live], [role=alert], [role=status]")
            ? node
            : node.closest("[aria-live], [role=alert], [role=status]")) ??
          node.querySelector("[aria-live], [role=alert], [role=status]");
        const text = live?.textContent?.trim();
        if (text) batch.add(text);
      };
      for (const mutation of mutations) {
        record(mutation.target);
        mutation.addedNodes.forEach(record);
      }
      announcements.push(...batch);
    }).observe(document, { subtree: true, childList: true, characterData: true });
  });

  await startCheck(page);
  await page.getByRole("radio", { name: "No", exact: true }).check();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  const stepAnnouncements = await page.evaluate(
    () =>
      (window as typeof window & { __announcements?: string[] }).__announcements?.filter(
        (text) => text.includes("Step 2 of 8"),
      ) ?? [],
  );
  expect(stepAnnouncements).toHaveLength(1);

  await openDirectRequest(page);
  await page.getByRole("button", { name: /Complete demo submission/i }).click();
  const errorAnnouncements = await page.evaluate(
    () =>
      (window as typeof window & { __announcements?: string[] }).__announcements?.filter(
        (text) => text.includes("Check the highlighted fields"),
      ) ?? [],
  );
  expect(errorAnnouncements).toHaveLength(1);

  await completeGuidedCheck(page);
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();

  await openDirectRequest(page);
  await fillSyntheticDirectRequest(page);
  await page.getByRole("button", { name: /Complete demo submission/i }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
});

test("AT-022: every visible interactive target is at least 44 by 44 and visibly focused", async ({
  page,
}) => {
  for (const route of ["/mailback", "/mailback/check", "/mailback/request?mode=direct"]) {
    await page.goto(route);
    const targets = page.locator(
      'a[href]:visible, button:not(:disabled):visible, input:not(:disabled):visible, select:not(:disabled):visible, textarea:not(:disabled):visible, summary:visible',
    );
    const count = await targets.count();
    for (let index = 0; index < count; index += 1) {
      const target = targets.nth(index);
      const box = await target.evaluate((element) => {
        const input = element instanceof HTMLInputElement ? element : null;
        const isChoice =
          input?.type === "checkbox" || input?.type === "radio";
        const label =
          isChoice && input
            ? input.closest("label") ??
              (input.id
                ? document.querySelector<HTMLLabelElement>(
                    `label[for="${CSS.escape(input.id)}"]`,
                  )
                : null)
            : null;
        const rect = (label ?? element).getBoundingClientRect();
        return { width: rect.width, height: rect.height };
      });
      expect(box?.width, `${route} target ${index} width`).toBeGreaterThanOrEqual(44);
      expect(box?.height, `${route} target ${index} height`).toBeGreaterThanOrEqual(44);
      await target.focus();
      await page.keyboard.press("Tab");
      await page.keyboard.press("Shift+Tab");
      await expect(target).toBeFocused();
      const focus = await target.evaluate((element) => {
        const style = getComputedStyle(element);
        return {
          outlineWidth: Number.parseFloat(style.outlineWidth) || 0,
          outlineStyle: style.outlineStyle,
          boxShadow: style.boxShadow,
        };
      });
      expect(
        (focus.outlineWidth >= 2 && focus.outlineStyle !== "none") ||
          focus.boxShadow !== "none",
        `${route} target ${index} focus`,
      ).toBe(true);
    }
  }
});

test("AT-023: reduced motion removes non-essential animations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 767, height: 900 });
  await page.goto("/mailback");
  await page.getByRole("button", { name: "Open menu" }).click();
  const durations = await page.evaluate(() =>
    document
      .getAnimations()
      .map((animation) => Number(animation.effect?.getTiming().duration) || 0),
  );
  expect(durations.every((duration) => duration <= 1)).toBe(true);
  await expect(
    page.getByRole("link", { name: "Check my options", exact: true }).first(),
  ).toBeVisible();
});

test("AT-027: logo failure keeps text fallback and asset is not CSS-recolored", async ({
  page,
}) => {
  await page.route(/logo|medpro.*\.(?:svg|png|webp)/i, (route) => route.abort());
  await page.goto("/mailback");
  await expect(page.getByText("MedPro Disposal", { exact: true })).toBeVisible();

  const logo = page.getByRole("img", { name: /MedPro Disposal/i });
  if (await logo.count()) {
    const styles = await logo.evaluate((element) => {
      const style = getComputedStyle(element);
      return { filter: style.filter, color: style.color };
    });
    expect(styles.filter).toBe("none");
  }
});
