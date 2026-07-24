import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  CONFIRMATION_STATE_VERSION,
  COPY_VERSION,
  FIT_LOGIC_VERSION,
  FIT_STATE_VERSION,
  INTAKE_STATE_VERSION,
  SPEC_VERSION,
  type GuidedAnswers,
  type GuidedFitState,
  type IntakeValues,
  type RequestContext,
} from "../../app/mailback/_lib/contracts";
import { evaluateSubmissionConfig } from "../../app/mailback/_lib/config";
import { evaluateFit } from "../../app/mailback/_lib/fit-engine";
import { parseGuidedFitState } from "../../app/mailback/_lib/guided-state";
import {
  buildIntakePayload,
  isExactPayloadShape,
} from "../../app/mailback/_lib/payload";
import {
  createDemoAdapter,
  SubmissionFailure,
} from "../../app/mailback/_lib/submission-adapters";
import { validateIntake } from "../../app/mailback/_lib/validation";

const baseAnswers: GuidedAnswers = {
  relationship_status: "NEW",
  waste_category: "SHARPS",
  special_handling_flags: ["NONE"],
  location_count_band: "ONE",
  need_pattern: "OCCASIONAL",
  service_preference: "RETURN_SHIPPING",
  urgency_band: "NO_DEADLINE",
  service_state: "IL",
};

function completedState(answers: GuidedAnswers): GuidedFitState {
  const result = evaluateFit(answers);
  if (result.resultId === "EXIT-EXISTING-SUPPORT") {
    throw new Error("Fixture unexpectedly exited to support.");
  }
  return {
    version: FIT_STATE_VERSION,
    status: "COMPLETE",
    currentStep: 8,
    answers,
    result,
  };
}

const validValues: IntakeValues = {
  first_name: "Avery",
  last_name: "Example",
  email: "avery@example.test",
  phone: "312-555-0100",
  contact_preference: "EMAIL",
  business_name: "Example Clinic",
  business_type: "MEDICAL_CLINIC",
  service_state: "IL",
  service_zip: "60601",
  request_note: "Synthetic demonstration request.",
  contact_consent: true,
};

describe("guided-result integration contract", () => {
  it.each([
    ["RESULT-MAILBACK", baseAnswers],
    [
      "RESULT-OTHER",
      { ...baseAnswers, service_preference: "PICKUP" } as GuidedAnswers,
    ],
    [
      "RESULT-REVIEW",
      {
        ...baseAnswers,
        special_handling_flags: ["SPECIAL"],
      } as GuidedAnswers,
    ],
  ])("accepts a complete, traced %s state", (resultId, answers) => {
    const state = completedState(answers);
    expect(state.result.resultId).toBe(resultId);
    expect(parseGuidedFitState(state)).toEqual(state);
    expect(state.result.customerReasons).toEqual(
      state.result.reasonTrace.map((reason) => reason.customerReason),
    );
  });

  it("rejects a fabricated customer reason or stale result", () => {
    const state = completedState(baseAnswers);
    const fabricated = structuredClone(state);
    fabricated.result.customerReasons[0] = "Fabricated fit claim";
    expect(parseGuidedFitState(fabricated)).toBeNull();

    const stale = structuredClone(state);
    stale.result.reasonTrace[0].answerCode = "RMW";
    expect(parseGuidedFitState(stale)).toBeNull();
  });
});

describe("structured intake validation", () => {
  it("requires phone only when phone is preferred", () => {
    expect(
      validateIntake({ ...validValues, phone: "" }, { demoMode: true }).phone,
    ).toBeUndefined();
    expect(
      validateIntake(
        {
          ...validValues,
          phone: "",
          contact_preference: "PHONE",
        },
        { demoMode: true },
      ).phone,
    ).toBe(
      "Enter a phone number or choose email as your preferred contact method.",
    );
  });

  it("rejects real-looking demo contact data", () => {
    const errors = validateIntake(
      {
        ...validValues,
        email: "person@company.com",
        phone: "312-444-0100",
      },
      { demoMode: true },
    );
    expect(errors.email).toBe(
      "Use the provided example.test address in demo mode.",
    );
    expect(errors.phone).toBe(
      "Use the provided 555 demo number in demo mode.",
    );
  });
});

describe("context-preserving payload", () => {
  const now = "2026-07-23T12:00:00.000Z";
  const submissionId = "c1a2f122-61f3-42ec-8437-004caa9f8312";

  it("carries the complete guided result and exact version fields", () => {
    const fitState = completedState(baseAnswers);
    const context: RequestContext = {
      kind: "guided",
      fitState,
      resultId: fitState.result.resultId,
      resultCategory: fitState.result.resultCategory,
      handoffType: fitState.result.requiredHandoffType,
    };
    const payload = buildIntakePayload({
      context,
      values: validValues,
      submissionId,
      mode: "DEMO",
      now,
      locale: "en-US",
    });
    expect(isExactPayloadShape(payload)).toBe(true);
    expect(payload.meta).toMatchObject({
      submission_id: submissionId,
      submission_mode: "DEMO",
      spec_version: SPEC_VERSION,
      fit_logic_version: FIT_LOGIC_VERSION,
      copy_version: COPY_VERSION,
    });
    expect(payload.fitCheck).toMatchObject({
      completed: true,
      answers: baseAnswers,
      result_id: "RESULT-MAILBACK",
      rule_id: "RULE-210",
    });
  });

  it("direct review contains no fake fit answers", () => {
    const payload = buildIntakePayload({
      context: {
        kind: "direct",
        resultId: "DIRECT-REVIEW",
        resultCategory: "review",
        handoffType: "HUMAN_REVIEW",
      },
      values: validValues,
      submissionId,
      mode: "DEMO",
      now,
      locale: "en-US",
      sourceCode: "DIRECT",
    });
    expect(payload.fitCheck).toEqual({
      completed: false,
      answers: null,
      result_id: "DIRECT-REVIEW",
      rule_id: null,
      reason_codes: [],
    });
  });

  it("preserves post-quote ready intent without fabricating assessment answers", () => {
    const payload = buildIntakePayload({
      context: {
        kind: "direct",
        resultId: "DIRECT-REVIEW",
        resultCategory: "review",
        handoffType: "HUMAN_REVIEW",
      },
      values: validValues,
      submissionId,
      mode: "PILOT",
      now,
      locale: "en-US",
      sourceCode: "POST_QUOTE_READY",
    });

    expect(isExactPayloadShape(payload)).toBe(true);
    expect(payload.meta.source_code).toBe("POST_QUOTE_READY");
    expect(payload.fitCheck).toMatchObject({
      completed: false,
      answers: null,
      result_id: "DIRECT-REVIEW",
    });
  });

  it("rejects extra fields, fake direct answers, and tampered guided results", () => {
    const direct = buildIntakePayload({
      context: {
        kind: "direct",
        resultId: "DIRECT-REVIEW",
        resultCategory: "review",
        handoffType: "HUMAN_REVIEW",
      },
      values: validValues,
      submissionId,
      mode: "PILOT",
      now,
      locale: "en-US",
    });
    const extra = structuredClone(direct) as typeof direct & {
      unexpected?: string;
    };
    extra.unexpected = "not allowed";
    expect(isExactPayloadShape(extra)).toBe(false);

    const fakeDirect = structuredClone(direct);
    fakeDirect.fitCheck = {
      completed: false,
      answers: baseAnswers,
      result_id: "DIRECT-REVIEW",
      rule_id: null,
      reason_codes: [],
    } as never;
    expect(isExactPayloadShape(fakeDirect)).toBe(false);

    const fitState = completedState(baseAnswers);
    const guided = buildIntakePayload({
      context: {
        kind: "guided",
        fitState,
        resultId: fitState.result.resultId,
        resultCategory: fitState.result.resultCategory,
        handoffType: fitState.result.requiredHandoffType,
      },
      values: validValues,
      submissionId,
      mode: "PILOT",
      now,
      locale: "en-US",
    });
    guided.fitCheck.rule_id = "RULE-TAMPERED";
    expect(isExactPayloadShape(guided)).toBe(false);
  });
});

describe("demo submission and recovery", () => {
  const payload = buildIntakePayload({
    context: {
      kind: "direct",
      resultId: "DIRECT-REVIEW",
      resultCategory: "review",
      handoffType: "HUMAN_REVIEW",
    },
    values: validValues,
    submissionId: "c1a2f122-61f3-42ec-8437-004caa9f8312",
    mode: "DEMO",
    now: "2026-07-23T12:00:00.000Z",
    locale: "en-US",
  });

  beforeEach(() => {
    vi.stubGlobal("navigator", { onLine: true });
  });

  it("makes no network request and creates a deterministic demo reference", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const response = await createDemoAdapter("success", 0).submit(payload);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(response).toEqual({
      status: "RECEIVED",
      referenceId: expect.stringMatching(/^DEMO-[A-Z0-9]{6}$/),
      receivedAt: payload.meta.created_at,
    });
  });

  it("fails once, then retries with the same idempotency identity", async () => {
    await expect(
      createDemoAdapter("fail-once", 0).submit(payload),
    ).rejects.toBeInstanceOf(SubmissionFailure);
    const retried = await createDemoAdapter("fail-once", 1).submit(payload);
    const original = await createDemoAdapter("success", 0).submit(payload);
    expect(retried.referenceId).toBe(original.referenceId);
  });

  it("returns the original deterministic reference for a duplicate", async () => {
    const duplicate = await createDemoAdapter("duplicate", 0).submit(payload);
    const original = await createDemoAdapter("success", 0).submit(payload);
    expect(duplicate.status).toBe("DUPLICATE");
    expect(duplicate.referenceId).toBe(original.referenceId);
  });
});

describe("pilot adapter gate", () => {
  it("defaults to local demo and fails closed when live mode lacks approvals", () => {
    expect(evaluateSubmissionConfig({}).publicConfig.mode).toBe("demo");
    const disabled = evaluateSubmissionConfig({ DEMO_MODE: "false" });
    expect(disabled.publicConfig.mode).toBe("disabled");
    expect(disabled.pilotConfig).toBeNull();
  });

  it("requires the complete approved HTTPS configuration", () => {
    const evaluated = evaluateSubmissionConfig({
      DEMO_MODE: "false",
      PILOT_ADAPTER_ENABLED: "true",
      PILOT_APPROVED: "true",
      OPERATIONS_APPROVED: "true",
      COMPLIANCE_APPROVED: "true",
      INTAKE_ENDPOINT: "https://intake.example.test/mailback",
      INTAKE_OWNER: "approved-owner-id",
      INTAKE_BACKUP: "approved-backup-id",
      RETENTION_POLICY_ID: "approved-policy-id",
      SUPPORT_URL: "https://support.example.test/",
      CONTACT_URL: "https://contact.example.test/",
      CORPORATE_URL: "https://corporate.example.test/",
    });
    expect(evaluated.publicConfig.mode).toBe("pilot");
    expect(evaluated.pilotConfig?.endpoint).toBe(
      "https://intake.example.test/mailback",
    );
  });
});

void CONFIRMATION_STATE_VERSION;
void INTAKE_STATE_VERSION;
