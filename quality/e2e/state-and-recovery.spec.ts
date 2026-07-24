import { expect, test } from "@playwright/test";
import { completeGuidedCheck, startCheck } from "./helpers";

test("AT-007: invalid result state redirects with exact alert", async ({ page }) => {
  await page.goto("/mailback/result");
  await expect(page).toHaveURL(/\/mailback\/check$/);
  await expect(
    page.getByText("We need your answers before we can show a result.", {
      exact: true,
    }),
  ).toBeVisible();
});

test("AT-008: edit invalidates and recomputes without stale result", async ({ page }) => {
  await completeGuidedCheck(page);
  await expect(page.getByText("Mailback may be worth exploring")).toBeVisible();

  await page
    .getByRole("button", { name: "Edit service preference", exact: true })
    .click();
  await expect(
    page.getByRole("radio", { name: "A kit I can return for processing" }),
  ).toBeChecked();
  await page
    .getByRole("radio", { name: "Scheduled or on-site pickup", exact: true })
    .check();
  await page.getByRole("button", { name: "Continue", exact: true }).click();

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Another service path may fit better",
    }),
  ).toBeVisible();
  await expect(page.getByText("Mailback may be worth exploring")).toHaveCount(0);
});

test("AT-009: same-tab refresh restores exact step and answers", async ({ page }) => {
  await startCheck(page);
  await page.getByRole("radio", { name: "No", exact: true }).check();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("radio", { name: "Used sharps or needles" }).check();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("checkbox", { name: "None of these" }).check();
  await page.reload();

  await expect(
    page.getByRole("heading", { name: "Continue where you left off?" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(
    page.locator('p:not([role="status"])').getByText("Step 3 of 8", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "None of these" })).toBeChecked();
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByRole("radio", { name: "Used sharps or needles" })).toBeChecked();
});

test("AT-010: start-over cancel preserves and confirmation clears journey state", async ({
  page,
}) => {
  await completeGuidedCheck(page);
  await page.getByRole("button", { name: "Start over", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Start over?", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Keep my answers", exact: true }).click();
  await expect(page.getByText("Mailback may be worth exploring")).toBeVisible();

  await page.getByRole("button", { name: "Start over", exact: true }).click();
  await page.getByRole("button", { name: "Clear and restart", exact: true }).click();
  await expect(page).toHaveURL(/\/mailback\/check$/);
  await expect(
    page.locator('p:not([role="status"])').getByText("Step 1 of 8", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByRole("radio", { name: "No", exact: true })).not.toBeChecked();

  const stored = await page.evaluate(() =>
    Object.values(sessionStorage).join("\n"),
  );
  expect(stored).not.toMatch(
    /RESULT-|RULE-|DEMO-|example\.test|submission|idempotency/i,
  );
});
