import { expect, test } from "@playwright/test";
import { completeGuidedCheck } from "./helpers";

test("AT-002: RULE-210 produces Likely Mailback", async ({ page }) => {
  await completeGuidedCheck(page);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Mailback may be worth exploring",
    }),
  ).toBeVisible();
});

test("AT-003: RULE-200 produces another service path", async ({ page }) => {
  await completeGuidedCheck(page, {
    preference: "Scheduled or on-site pickup",
  });
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Another service path may fit better",
    }),
  ).toBeVisible();
  await expect(
    page.getByText("You selected scheduled or on-site pickup.", {
      exact: true,
    }),
  ).toBeVisible();
});

for (const special of [
  "Controlled substances or DEA-regulated medication",
  "Chemotherapy, pathological, chemical, hazardous, or other special material",
  "Mixed materials",
  "I’m not sure",
] as const) {
  test(`AT-004: special-handling priority for ${special}`, async ({ page }) => {
    await completeGuidedCheck(page, { special });
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "A specialist should review this",
      }),
    ).toBeVisible();
    await expect(
      page.getByText("You selected material that may need special handling."),
    ).toBeVisible();
  });
}

for (const scenario of [
  {
    label: "unknown category",
    override: { waste: "I’m not sure" as const },
    reason: "The waste category is not clear.",
  },
  {
    label: "multi-site",
    override: { locations: "More than one location" as const },
    reason: "More than one location needs service.",
  },
  {
    label: "high throughput",
    override: { pattern: "Large or high-throughput" as const },
    reason: "You selected a large or high-throughput need.",
  },
  {
    label: "urgent",
    override: { urgency: "Urgent or within two business days" as const },
    reason: "You selected an urgent need.",
  },
  {
    label: "uncertain geography",
    override: { state: "UNKNOWN" },
    reason: "The service location needs confirmation.",
  },
]) {
  test(`AT-005: ${scenario.label} routes to matching human-review reason`, async ({
    page,
  }) => {
    await completeGuidedCheck(page, scenario.override);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "A specialist should review this",
      }),
    ).toBeVisible();
    await expect(page.getByText(scenario.reason, { exact: true })).toBeVisible();
  });
}
