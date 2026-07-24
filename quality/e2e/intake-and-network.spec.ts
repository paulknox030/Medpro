import { expect, test, type Page } from "@playwright/test";
import { fillSyntheticDirectRequest, openDirectRequest } from "./helpers";

type QualityTestHook = {
  setSubmissionOutcome(outcome: "success" | "failure" | "duplicate"): Promise<void>;
  readLastPilotPayload(): Promise<unknown>;
  readAnalyticsEvents(): Promise<Array<{ name: string; properties: unknown }>>;
  readIdempotencyKey(): Promise<string | null>;
};

declare global {
  interface Window {
    __MEDPRO_MAILBACK_QUALITY__?: QualityTestHook;
  }
}

async function requireIntegrationHook(page: Page): Promise<QualityTestHook> {
  const available = await page.evaluate(() =>
    Boolean(window.__MEDPRO_MAILBACK_QUALITY__),
  );
  expect(
    available,
    [
      "BLOCKED UNTIL INTEGRATION: expose the synthetic-only quality hook",
      "described in quality/README.md for AT-014 through AT-016.",
      "Do not connect this hook to a live endpoint.",
    ].join(" "),
  ).toBe(true);

  return {
    setSubmissionOutcome: async (outcome) => {
      await page.evaluate(
        (value) => window.__MEDPRO_MAILBACK_QUALITY__!.setSubmissionOutcome(value),
        outcome,
      );
    },
    readLastPilotPayload: () =>
      page.evaluate(() =>
        window.__MEDPRO_MAILBACK_QUALITY__!.readLastPilotPayload(),
      ),
    readAnalyticsEvents: () =>
      page.evaluate(() =>
        window.__MEDPRO_MAILBACK_QUALITY__!.readAnalyticsEvents(),
      ),
    readIdempotencyKey: () =>
      page.evaluate(() =>
        window.__MEDPRO_MAILBACK_QUALITY__!.readIdempotencyKey(),
      ),
  };
}

test("AT-011: invalid submit focuses linked error summary and preserves input", async ({
  page,
}) => {
  await openDirectRequest(page);
  await page.getByLabel("First name", { exact: true }).fill("Preserved");
  await page.getByRole("button", { name: /Complete demo submission/i }).click();

  const summary = page.getByRole("heading", {
    name: "Check the highlighted fields",
  });
  await expect(summary).toBeFocused();
  await expect(page.getByLabel("First name", { exact: true })).toHaveValue(
    "Preserved",
  );

  const emailError = page.getByRole("link", {
    name: "Enter your work email.",
  });
  await emailError.click();
  await expect(page.getByLabel("Work email", { exact: true })).toBeFocused();
});

test("AT-012: phone is conditionally required", async ({ page }) => {
  await openDirectRequest(page);
  await fillSyntheticDirectRequest(page);

  await page.getByLabel("Preferred contact method").selectOption("PHONE");
  await page.getByRole("button", { name: /Complete demo submission/i }).click();
  await expect(
    page.getByText(
      "Enter a phone number or choose email as your preferred contact method.",
      { exact: true },
    ),
  ).toBeVisible();

  await page.getByLabel("Preferred contact method").selectOption("EMAIL");
  await page.getByRole("button", { name: /Complete demo submission/i }).click();
  await expect(
    page.getByText(
      "Enter a phone number or choose email as your preferred contact method.",
      { exact: true },
    ),
  ).toHaveCount(0);
});

test("AT-013: demo rejects real-looking contact values and makes no submission request", async ({
  page,
}) => {
  await openDirectRequest(page);
  await fillSyntheticDirectRequest(page);
  await page.getByLabel("Work email").fill("person@company.com");
  await page.getByLabel("Preferred contact method").selectOption("PHONE");
  await page.getByLabel("Phone number").fill("312-222-0100");
  await page.getByRole("button", { name: /Complete demo submission/i }).click();
  await expect(
    page.getByText("Use the provided example.test address in demo mode."),
  ).toBeVisible();
  await expect(
    page.getByText("Use the provided 555 demo number in demo mode."),
  ).toBeVisible();

  await page.getByLabel("Work email").fill("demo.user@example.test");
  await page.getByLabel("Phone number").fill("312-555-0100");
  const mutationRequests: string[] = [];
  page.on("request", (request) => {
    if (!["GET", "HEAD", "OPTIONS"].includes(request.method())) {
      mutationRequests.push(`${request.method()} ${request.url()}`);
    }
  });
  await page.getByRole("button", { name: /Complete demo submission/i }).click();

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Demo complete—nothing was submitted",
    }),
  ).toBeVisible();
  expect(mutationRequests).toEqual([]);
});

test("AT-014: synthetic pilot seam exposes the exact payload and success-only PII clearing", async ({
  page,
}) => {
  await openDirectRequest(page);
  const hook = await requireIntegrationHook(page);
  await hook.setSubmissionOutcome("success");
  await fillSyntheticDirectRequest(page);
  await page.getByRole("button", { name: /Send request for review/i }).click();

  const payload = await hook.readLastPilotPayload();
  expect(payload).toMatchObject({
    meta: {
      spec_version: "MB-BUILD-001",
      fit_logic_version: "MB-FIT-001",
      copy_version: "MB-COPY-001",
    },
    fitCheck: {
      completed: false,
      result_id: "DIRECT-REVIEW",
    },
    customer: {
      first_name: "Demo",
      last_name: "User",
      email: "demo.user@example.test",
      business_name: "Demo Business",
      service_zip: "60601",
    },
    request: {
      handoff_type: "HUMAN_REVIEW",
      preferred_contact: "EMAIL",
    },
    consent: {
      contact_consent: true,
    },
  });
  const events = await hook.readAnalyticsEvents();
  expect(JSON.stringify(events)).not.toMatch(
    /demo\.user|example\.test|60601|Demo Business|Synthetic demo request|contact_consent/i,
  );
});

test("AT-015: failure preserves fields and idempotency across retry", async ({ page }) => {
  await openDirectRequest(page);
  const hook = await requireIntegrationHook(page);
  await hook.setSubmissionOutcome("failure");
  await fillSyntheticDirectRequest(page);
  const firstKey = await hook.readIdempotencyKey();
  await page.getByRole("button", { name: /Send request for review/i }).click();
  await expect(
    page.getByRole("heading", { name: "Your request was not sent" }),
  ).toBeVisible();
  await expect(page.getByLabel("Work email")).toHaveValue(
    "demo.user@example.test",
  );

  await hook.setSubmissionOutcome("success");
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  expect(await hook.readIdempotencyKey()).toBe(firstKey);
});

test("AT-016: duplicate preserves original reference and emits no second success", async ({
  page,
}) => {
  await openDirectRequest(page);
  const hook = await requireIntegrationHook(page);
  await hook.setSubmissionOutcome("duplicate");
  await fillSyntheticDirectRequest(page);
  await page.getByRole("button", { name: /Send request for review/i }).click();
  await expect(
    page.getByRole("heading", { name: "We already received this request" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "View confirmation" }).click();
  await expect(page.getByText(/Request reference:/)).toBeVisible();

  const names = (await hook.readAnalyticsEvents()).map((event) => event.name);
  expect(names.filter((name) => name === "mb_intake_duplicate_detected")).toHaveLength(1);
  expect(names.filter((name) => name === "mb_intake_submission_succeeded")).toHaveLength(0);
});

test("AT-025: direct entry has no fabricated fit answer and uses shared intake", async ({
  page,
}) => {
  await openDirectRequest(page);
  await expect(
    page.getByText(
      "No guided check was completed. This request will be treated as Needs human review.",
      { exact: true },
    ),
  ).toBeVisible();
  const storedBefore = await page.evaluate(() => Object.values(sessionStorage).join("\n"));
  expect(storedBefore).not.toMatch(
    /\b(?:SHARPS|RMW|MEDICATION|RETURN_SHIPPING|PICKUP|RULE-\d+)\b/,
  );

  await fillSyntheticDirectRequest(page);
  await page.getByRole("button", { name: /Complete demo submission/i }).click();
  await expect(page).toHaveURL(/\/mailback\/confirmation/);
});

test("AT-026: offline submit cannot claim success and online retry preserves state", async ({
  page,
  context,
}) => {
  await openDirectRequest(page);
  await fillSyntheticDirectRequest(page);
  await context.setOffline(true);
  await page.getByRole("button", { name: /Complete demo submission/i }).click();
  await expect(
    page.getByText(
      "You appear to be offline. Your answers remain in this browser tab, but submission is unavailable.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(page.getByText(/Demo complete—nothing was submitted/)).toHaveCount(0);
  await expect(page.getByLabel("Work email")).toHaveValue(
    "demo.user@example.test",
  );

  await context.setOffline(false);
  await expect(
    page.getByText("You’re back online. You can try submitting again.", {
      exact: true,
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Complete demo submission|Try again/i }).click();
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Demo complete—nothing was submitted",
    }),
  ).toBeVisible();
});
