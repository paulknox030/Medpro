import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { expectNoHorizontalOverflow } from "./helpers";

const readyHref =
  "/mailback/request?mode=direct&source=POST_QUOTE_READY";

test("post-quote page has complete, defined conversion paths", async ({
  page,
}) => {
  await page.goto("/mailback/quote");

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: /The simpler way to handle medical waste/,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Move forward with my quote/ }),
  ).toHaveAttribute("href", readyHref);
  await expect(
    page.getByRole("link", { name: "See how Mailback works" }),
  ).toHaveAttribute("href", "#how-mailback-works");
  await expect(
    page.getByRole("link", { name: /Yes, I’m ready to move forward/ }),
  ).toHaveAttribute("href", readyHref);
  await expect(
    page.getByRole("link", { name: "I still have a question" }),
  ).toHaveAttribute("href", /^https:\/\//);

  const links = await page.locator("a[href]").evaluateAll((anchors) =>
    anchors.map((anchor) => ({
      label: (anchor.textContent || "").trim(),
      href: (anchor as HTMLAnchorElement).getAttribute("href") || "",
    })),
  );
  for (const link of links) {
    if (link.href === "#main-content") continue;
    expect(link.href, link.label).not.toMatch(
      /^(?:$|#(?!how-mailback-works$)|javascript:)|(?:todo|tbd|placeholder|example\.(?:com|org|net|test))/i,
    );
  }
});

test("quoted-ready visitors bypass the guided assessment and keep context", async ({
  page,
}) => {
  await page.goto("/mailback/quote");
  await page
    .getByRole("link", { name: /Move forward with my quote/ })
    .click();

  await expect(page).toHaveURL(
    /\/mailback\/request\?mode=direct&source=POST_QUOTE_READY$/,
  );
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Move forward with your Mailback quote",
    }),
  ).toBeVisible();
  await expect(page.getByText("Quote follow-up", { exact: true })).toBeVisible();
  await expect(
    page.getByText(/you do not need to repeat the guided assessment/i),
  ).toBeVisible();
  await expect(page.getByText(/Step 1 of 8/i)).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Back to my quote" }),
  ).toHaveAttribute("href", "/mailback/quote");
  await expect(
    page.getByRole("button", {
      name: "Confirm I’m ready to move forward",
    }),
  ).toBeVisible();
});

for (const width of [320, 768, 1440] as const) {
  test(`post-quote page reflows and passes automated accessibility checks at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/mailback/quote");
    await expectNoHorizontalOverflow(page);

    await expect(page.locator("main")).toHaveCount(1);
    await expect(page.locator("header")).toHaveCount(1);
    await expect(page.locator("footer")).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
}

test("post-quote keyboard targets have visible focus and usable size", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto("/mailback/quote");

  const skip = page.getByRole("link", { name: /skip to main content/i });
  await page.keyboard.press("Tab");
  await expect(skip).toBeFocused();
  await skip.press("Enter");
  await expect(page.locator("main")).toBeFocused();

  const primary = page.getByRole("link", {
    name: /Move forward with my quote/,
  });
  const summary = page
    .locator("details")
    .filter({ hasText: "What does my quoted price include?" })
    .locator("summary");

  for (const target of [primary, summary]) {
    await target.focus();
    await expect(target).toBeFocused();
    const visual = await target.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return {
        width: rect.width,
        height: rect.height,
        outlineWidth: Number.parseFloat(style.outlineWidth) || 0,
        outlineStyle: style.outlineStyle,
        boxShadow: style.boxShadow,
      };
    });
    expect(visual.width).toBeGreaterThanOrEqual(44);
    expect(visual.height).toBeGreaterThanOrEqual(44);
    expect(
      (visual.outlineWidth >= 2 && visual.outlineStyle !== "none") ||
        visual.boxShadow !== "none",
    ).toBe(true);
  }

  await summary.press("Enter");
  await expect(
    page.getByText(/Your specialist-provided quote is authoritative/i),
  ).toBeVisible();
});
