import { expect, test } from "@playwright/test";
import { completeGuidedCheck, startCheck } from "./helpers";

test("AT-001: landing and utility destinations are defined", async ({ page }) => {
  await page.goto("/mailback");

  await expect(
    page.getByRole("link", { name: "Check my options", exact: true }).first(),
  ).toHaveAttribute("href", "/mailback/check");
  await expect(
    page.getByRole("link", { name: "Talk to a specialist", exact: true }),
  ).toHaveAttribute("href", "/mailback/request?mode=direct");
  await expect(
    page.getByRole("link", {
      name: /Learn more about your recommended Mailback system/,
    }),
  ).toHaveAttribute("href", "/mailback/quote");
  await expect(page.getByRole("link", { name: "How it works" })).toHaveAttribute(
    "href",
    "/mailback#how-it-works",
  );

  const links = await page.locator("a[href]").evaluateAll((anchors) =>
    anchors.map((anchor) => ({
      label: (anchor.textContent || "").trim(),
      href: (anchor as HTMLAnchorElement).getAttribute("href") || "",
    })),
  );
  for (const link of links) {
    if (link.href === "#main-content") continue;
    expect(link.href, link.label).not.toMatch(
      /^(?:$|#|javascript:)|(?:todo|tbd|placeholder|example\.(?:com|org|net|test))/i,
    );
  }

  await page
    .getByRole("link", { name: "Check my options", exact: true })
    .first()
    .click();
  await expect(page).toHaveURL(/\/mailback\/check$/);
});

test("AT-006: existing-customer bypass and new-need recovery", async ({
  page,
}) => {
  await startCheck(page);
  await page.getByRole("radio", { name: "Yes", exact: true }).check();
  await page.getByRole("button", { name: "Continue", exact: true }).click();

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Use Existing customer support",
    }),
  ).toBeVisible();
  const support = page.getByRole("link", {
    name: "Open Existing customer support",
  });
  await expect(support).toHaveAttribute("href", /^https:\/\//);

  await page
    .getByRole("button", {
      name: "I’m asking about a new need",
      exact: true,
    })
    .click();
  await expect(
    page.locator('p:not([role="status"])').getByText("Step 2 of 8", {
      exact: true,
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByRole("radio", { name: "No", exact: true })).toBeChecked();
});

test("AT-017: primary, alternative, review, and direct paths have defined exits", async ({
  page,
}) => {
  await completeGuidedCheck(page);
  await expect(
    page.getByRole("link", { name: "Send this to a Mailback specialist" }),
  ).toHaveAttribute("href", "/mailback/request?result=mailback");

  await completeGuidedCheck(page, {
    preference: "Scheduled or on-site pickup",
  });
  await expect(
    page.getByRole("link", { name: "Request a service review" }),
  ).toHaveAttribute("href", "/mailback/request?result=other");

  await completeGuidedCheck(page, {
    urgency: "Urgent or within two business days",
  });
  await expect(
    page.getByRole("link", { name: "Send my answers for review" }),
  ).toHaveAttribute("href", "/mailback/request?result=review");

  await page.goto("/mailback/request?mode=direct");
  await expect(
    page.getByRole("link", { name: "Back to Mailback", exact: true }),
  ).toHaveAttribute("href", "/mailback");
});
