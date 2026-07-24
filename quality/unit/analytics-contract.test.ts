import { describe, expect, it, vi } from "vitest";
import {
  ANALYTICS_EVENT_DEFINITIONS,
  ANALYTICS_EVENT_NAMES,
  SPEC_VERSION,
  validateAnalyticsEvent,
  type AnalyticsEventName,
  type AnalyticsPropertyValue,
} from "../../lib/analytics/contract";
import { AnalyticsDispatcher } from "../../lib/analytics/dispatcher";
import { MAILBACK_FUNNEL } from "../../lib/analytics/funnel";

const validProperties: Record<
  AnalyticsEventName,
  Record<string, AnalyticsPropertyValue>
> = {
  mb_landing_viewed: {
    source_code: "DIRECT",
    device_class: "desktop",
    spec_version: SPEC_VERSION,
  },
  mb_primary_cta_clicked: { location: "hero" },
  mb_direct_help_clicked: { page_id: "P-01" },
  mb_fit_started: {},
  mb_fit_question_viewed: { question_id: "Q-01", step_number: 1 },
  mb_fit_answer_selected: { question_id: "Q-01", option_ids: ["NEW"] },
  mb_fit_answer_changed: {
    question_id: "Q-01",
    old_option_ids: ["UNSURE"],
    new_option_ids: ["NEW"],
  },
  mb_fit_back_used: {
    from_question_id: "Q-02",
    to_question_id: "Q-01",
  },
  mb_fit_resumed: { last_step: 4 },
  mb_fit_started_over: {},
  mb_fit_abandoned: { last_step: 5 },
  mb_fit_result_viewed: {
    result_id: "RESULT-MAILBACK",
    rule_id: "RULE-210",
    reason_codes: ["REASON-NO-APPROVED-RULE"],
  },
  mb_result_edit_answers: { target_question_id: "Q-06" },
  mb_existing_support_clicked: { source_page: "P-02" },
  mb_intake_started: { result_id: "DIRECT-REVIEW", direct_entry: true },
  mb_intake_validation_failed: { invalid_field_ids: ["F-101", "F-111"] },
  mb_intake_submission_attempted: {
    result_id: "RESULT-REVIEW",
    demo_mode: true,
  },
  mb_intake_submission_failed: {
    error_category: "network",
    attempt_number: 1,
  },
  mb_intake_duplicate_detected: { result_id: "RESULT-OTHER" },
  mb_intake_submission_succeeded: {
    result_id: "RESULT-MAILBACK",
    handoff_type: "MAILBACK_REVIEW",
  },
  mb_demo_completed: { result_id: "RESULT-REVIEW" },
  mb_confirmation_viewed: { mode: "DEMO", result_id: "DIRECT-REVIEW" },
  mb_faq_expanded: { faq_id: "FAQ-01" },
};

describe("analytics allowlist", () => {
  it("defines and accepts all 23 Section 14 events", () => {
    expect(ANALYTICS_EVENT_NAMES).toHaveLength(23);
    expect(Object.keys(ANALYTICS_EVENT_DEFINITIONS).sort()).toEqual(
      [...ANALYTICS_EVENT_NAMES].sort(),
    );

    for (const name of ANALYTICS_EVENT_NAMES) {
      expect(
        validateAnalyticsEvent({ name, properties: validProperties[name] }),
        name,
      ).toMatchObject({ ok: true });
    }
  });

  it.each([
    "first_name",
    "last_name",
    "email",
    "phone",
    "business_name",
    "service_zip",
    "request_note",
    "free_text",
    "consent_text",
    "contact_consent",
    "patient_name",
    "medical_record_number",
    "raw_ip",
    "page_url",
    "href",
  ])("rejects prohibited property %s", (property) => {
    const secretValue = "do-not-echo-this-value";
    const result = validateAnalyticsEvent({
      name: "mb_fit_started",
      properties: { [property]: secretValue },
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.join(" ")).not.toContain(secretValue);
    }
  });

  it.each([
    "https://medpro.test/mailback?email=person@example.test",
    "www.medpro.test/path",
    "mailto:person@example.test",
    "tel:312-555-0100",
    "person@example.test",
    "312-555-0100",
  ])("rejects URL or likely PII in an otherwise allowed string field", (value) => {
    const result = validateAnalyticsEvent({
      name: "mb_landing_viewed",
      properties: {
        ...validProperties.mb_landing_viewed,
        utm_source: value,
      },
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.join(" ")).not.toContain(value);
    }
  });

  it("rejects unknown envelope context and nested values", () => {
    expect(
      validateAnalyticsEvent({
        name: "mb_fit_started",
        properties: {},
        context: { url: "https://medpro.test" },
      }).ok,
    ).toBe(false);

    expect(
      validateAnalyticsEvent({
        name: "mb_fit_answer_selected",
        properties: {
          question_id: "Q-01",
          option_ids: [{ value: "NEW" }],
        },
      }).ok,
    ).toBe(false);
  });

  it("rejects invalid enum values, duplicates, and missing required fields", () => {
    expect(
      validateAnalyticsEvent({
        name: "mb_fit_answer_selected",
        properties: { question_id: "Q-99", option_ids: ["NEW"] },
      }).ok,
    ).toBe(false);
    expect(
      validateAnalyticsEvent({
        name: "mb_fit_answer_selected",
        properties: { question_id: "Q-01", option_ids: ["NEW", "NEW"] },
      }).ok,
    ).toBe(false);
    expect(
      validateAnalyticsEvent({
        name: "mb_intake_submission_attempted",
        properties: { result_id: "RESULT-REVIEW" },
      }).ok,
    ).toBe(false);
  });
});

describe("analytics dispatcher", () => {
  it("validates while disabled and never calls a transport", async () => {
    const transport = vi.fn();
    const dispatcher = new AnalyticsDispatcher({
      enabled: false,
      transport,
    });
    const result = await dispatcher.dispatch("mb_fit_started", {});
    expect(result.status).toBe("validated-disabled");
    expect(transport).not.toHaveBeenCalled();
  });

  it("rejects enabled analytics without an approved transport", async () => {
    const dispatcher = new AnalyticsDispatcher({ enabled: true });
    const result = await dispatcher.dispatch("mb_fit_started", {});
    expect(result.status).toBe("rejected");
  });

  it("suppresses a repeated occurrence without adding the once key to payload", async () => {
    const transport = vi.fn();
    const dispatcher = new AnalyticsDispatcher({
      enabled: true,
      transport,
    });
    const first = await dispatcher.dispatch(
      "mb_confirmation_viewed",
      validProperties.mb_confirmation_viewed,
      { onceKey: "confirmation-route-load" },
    );
    const second = await dispatcher.dispatch(
      "mb_confirmation_viewed",
      validProperties.mb_confirmation_viewed,
      { onceKey: "confirmation-route-load" },
    );
    expect(first.status).toBe("sent");
    expect(second.status).toBe("duplicate-suppressed");
    expect(transport).toHaveBeenCalledTimes(1);
    expect(transport.mock.calls[0][0].properties).not.toHaveProperty("onceKey");
  });
});

describe("funnel definition", () => {
  it("maps all eight stages without inventing an unapproved client event", () => {
    expect(MAILBACK_FUNNEL).toHaveLength(8);
    expect(MAILBACK_FUNNEL.at(-1)).toMatchObject({
      id: "specialist_disposition",
      event: null,
      outsideProduct: true,
    });
    for (const stage of MAILBACK_FUNNEL) {
      if (stage.event) {
        expect(ANALYTICS_EVENT_NAMES).toContain(stage.event);
      }
    }
  });
});
