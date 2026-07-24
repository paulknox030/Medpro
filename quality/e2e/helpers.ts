import { expect, type Page } from "@playwright/test";

export type ScenarioAnswers = {
  relationship?: "No" | "I’m not sure";
  waste?:
    | "Used sharps or needles"
    | "Other regulated medical waste"
    | "Unused or expired medication"
    | "I’m not sure";
  special?:
    | "None of these"
    | "Controlled substances or DEA-regulated medication"
    | "Chemotherapy, pathological, chemical, hazardous, or other special material"
    | "Mixed materials"
    | "I’m not sure";
  locations?: "One location" | "More than one location" | "I’m not sure";
  pattern?:
    | "One-time, occasional, or variable"
    | "A similar amount on a regular schedule"
    | "Large or high-throughput"
    | "I’m not sure";
  preference?:
    | "A kit I can return for processing"
    | "Scheduled or on-site pickup"
    | "Help comparing the two"
    | "I’m not sure";
  urgency?:
    | "No immediate deadline"
    | "Within two weeks"
    | "Urgent or within two business days"
    | "I’m not sure";
  state?: string;
};

export const mailbackScenario: Required<ScenarioAnswers> = {
  relationship: "No",
  waste: "Used sharps or needles",
  special: "None of these",
  locations: "One location",
  pattern: "One-time, occasional, or variable",
  preference: "A kit I can return for processing",
  urgency: "No immediate deadline",
  state: "IL",
};

async function continueStep(page: Page): Promise<void> {
  const button = page.getByRole("button", { name: "Continue", exact: true });
  await expect(button).toBeEnabled();
  await button.click();
}

export async function startCheck(page: Page): Promise<void> {
  await page.goto("/mailback/check");
  await expect(
    page.getByText("Loading the Mailback check…", { exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Check the likely service path",
    }),
  ).toBeVisible();
}

export async function completeGuidedCheck(
  page: Page,
  overrides: ScenarioAnswers = {},
): Promise<void> {
  const answers = { ...mailbackScenario, ...overrides };
  await page.goto("/mailback/check");
  await page.evaluate(() => sessionStorage.clear());
  await page.reload();
  await startCheck(page);

  await page
    .getByRole("radio", { name: answers.relationship, exact: true })
    .check();
  await continueStep(page);
  await page
    .getByRole("radio", { name: answers.waste, exact: true })
    .check();
  await continueStep(page);
  await page
    .getByRole("checkbox", { name: answers.special, exact: true })
    .check();
  await continueStep(page);
  await page
    .getByRole("radio", { name: answers.locations, exact: true })
    .check();
  await continueStep(page);
  await page
    .getByRole("radio", { name: answers.pattern, exact: true })
    .check();
  await continueStep(page);
  await page
    .getByRole("radio", { name: answers.preference, exact: true })
    .check();
  await continueStep(page);
  await page
    .getByRole("radio", { name: answers.urgency, exact: true })
    .check();
  await continueStep(page);
  await page.getByRole("combobox").selectOption(answers.state);
  await continueStep(page);
  await expect(page).toHaveURL(/\/mailback\/result/);
}

export async function openDirectRequest(page: Page): Promise<void> {
  await page.goto("/mailback/request?mode=direct");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Tell us what you need help with",
    }),
  ).toBeVisible();
}

export async function fillSyntheticDirectRequest(page: Page): Promise<void> {
  await page.getByLabel("First name", { exact: true }).fill("Demo");
  await page.getByLabel("Last name", { exact: true }).fill("User");
  await page
    .getByLabel("Work email", { exact: true })
    .fill("demo.user@example.test");
  await page
    .getByLabel("Preferred contact method", { exact: true })
    .selectOption("EMAIL");
  await page
    .getByLabel("Business name", { exact: true })
    .fill("Demo Business");
  await page.getByLabel("Business type", { exact: true }).selectOption("DENTAL");
  await page.getByLabel("Service state", { exact: true }).selectOption("IL");
  await page.getByLabel("ZIP code", { exact: true }).fill("60601");
  await page
    .getByLabel("Anything else we should know?", { exact: true })
    .fill("Synthetic demo request.");
  await page
    .getByRole("checkbox", {
      name: /I agree that MedPro may contact me about this request/i,
    })
    .check();
}

export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => ({
    document:
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
    body: document.body.scrollWidth - document.body.clientWidth,
  }));
  expect(overflow.document).toBeLessThanOrEqual(1);
  expect(overflow.body).toBeLessThanOrEqual(1);
}
