import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { expectNoHorizontalOverflow, startCheck } from "./helpers";

test("check route supports keyboard choice, focus movement, and one step announcement", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const announcements: string[] = [];
    (
      window as typeof window & { __checkAnnouncements?: string[] }
    ).__checkAnnouncements = announcements;
    new MutationObserver((mutations) => {
      const batch = new Set<string>();
      const record = (node: Node) => {
        const element =
          node instanceof Element ? node : node.parentElement;
        if (!element) return;
        const live =
          (element.matches('[aria-live], [role="status"], [role="alert"]')
            ? element
            : element.closest(
                '[aria-live], [role="status"], [role="alert"]',
              )) ??
          element.querySelector(
            '[aria-live], [role="status"], [role="alert"]',
          );
        const text = live?.textContent?.trim();
        if (text) batch.add(text);
      };
      for (const mutation of mutations) {
        record(mutation.target);
        mutation.addedNodes.forEach(record);
      }
      announcements.push(...batch);
    }).observe(document, {
      subtree: true,
      childList: true,
      characterData: true,
    });
  });

  await startCheck(page);
  const no = page.getByRole("radio", { name: "No", exact: true });
  await no.focus();
  await page.keyboard.press("Space");
  await expect(no).toBeChecked();
  await expect(
    page.getByRole("button", { name: "Continue", exact: true }),
  ).toBeEnabled();
  await page
    .getByRole("button", { name: "Continue", exact: true })
    .focus();
  await page.keyboard.press("Enter");

  await expect(
    page.locator('p:not([role="status"])').getByText("Step 2 of 8", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByText("What do you need help disposing of?", { exact: true }),
  ).toBeFocused();
  const announcements = await page.evaluate(
    () =>
      (
        window as typeof window & { __checkAnnouncements?: string[] }
      ).__checkAnnouncements?.filter((text) => text === "Step 2 of 8") ?? [],
  );
  expect(announcements).toHaveLength(1);
});

test("check route exposes validation, native semantics, touch size, and no axe violations", async ({
  page,
}) => {
  await startCheck(page);
  const fieldset = page.locator("fieldset");
  await expect(fieldset).toHaveCount(1);
  await expect(fieldset.locator("legend")).toContainText(
    "Are you already a MedPro Mailback customer?",
  );
  await expect(
    page.getByRole("button", { name: "Continue", exact: true }),
  ).toBeDisabled();

  await page.getByRole("radio", { name: "No", exact: true }).focus();
  await page.getByRole("link", { name: "Prefer to talk to someone?" }).focus();
  await expect(
    page.getByText("Choose an answer before continuing.", { exact: true }),
  ).toBeVisible();

  const radioBox = await page
    .getByRole("radio", { name: "No", exact: true })
    .boundingBox();
  expect(radioBox?.width).toBeGreaterThanOrEqual(44);
  expect(radioBox?.height).toBeGreaterThanOrEqual(44);

  const scan = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(scan.violations).toEqual([]);
});

test("special-handling exclusivity is deterministic in the rendered controls", async ({
  page,
}) => {
  await startCheck(page);
  await page.getByRole("radio", { name: "No", exact: true }).check();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page
    .getByRole("radio", { name: "Used sharps or needles", exact: true })
    .check();
  await page.getByRole("button", { name: "Continue", exact: true }).click();

  const controlled = page.getByRole("checkbox", {
    name: "Controlled substances or DEA-regulated medication",
  });
  const mixed = page.getByRole("checkbox", { name: "Mixed materials" });
  const none = page.getByRole("checkbox", { name: "None of these" });
  const unsure = page.getByRole("checkbox", { name: "I’m not sure" });

  await controlled.check();
  await mixed.check();
  await none.check();
  await expect(none).toBeChecked();
  await expect(controlled).not.toBeChecked();
  await expect(mixed).not.toBeChecked();
  await unsure.check();
  await expect(unsure).toBeChecked();
  await expect(none).not.toBeChecked();
});

test("mobile interruption and invalid saved state recover safely", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await startCheck(page);
  await expectNoHorizontalOverflow(page);
  await page.getByRole("radio", { name: "No", exact: true }).check();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page
    .getByRole("radio", { name: "Used sharps or needles", exact: true })
    .check();
  await page.evaluate(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Continue where you left off?" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Continue", exact: true })
    .click();
  await expect(
    page.locator('p:not([role="status"])').getByText("Step 2 of 8", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("radio", { name: "Used sharps or needles", exact: true }),
  ).toBeChecked();

  await page.evaluate(() => {
    sessionStorage.setItem("medpro.mailback.fit.v1", '{"unknown":"state"}');
  });
  await page.reload();
  await expect(
    page.getByText(
      "We could not restore the saved answers. Start the check again.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(
    page.locator('p:not([role="status"])').getByText("Step 1 of 8", {
      exact: true,
    }),
  ).toBeVisible();
});

test("forced colors and reduced motion preserve focus and operation", async ({
  page,
}) => {
  await page.emulateMedia({
    forcedColors: "active",
    reducedMotion: "reduce",
  });
  await startCheck(page);
  const no = page.getByRole("radio", { name: "No", exact: true });
  await no.focus();
  const outline = await no.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      style: style.outlineStyle,
      width: Number.parseFloat(style.outlineWidth),
    };
  });
  expect(outline.style).not.toBe("none");
  expect(outline.width).toBeGreaterThanOrEqual(2);
  await page.keyboard.press("Space");
  await expect(no).toBeChecked();
  const durations = await page.evaluate(() =>
    document
      .getAnimations()
      .map((animation) => Number(animation.effect?.getTiming().duration) || 0),
  );
  expect(durations.every((duration) => duration <= 1)).toBe(true);
});
