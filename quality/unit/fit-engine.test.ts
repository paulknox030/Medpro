import { describe, expect, it } from "vitest";
import {
  COPY_VERSION,
  FIT_LOGIC_VERSION,
  FIT_STATE_VERSION,
  type GuidedAnswers,
} from "../../app/mailback/_lib/contracts";
import {
  evaluateFit,
  isCompleteAnswers,
  isSpecialHandlingValid,
  QUESTIONS,
  RESULT_OBJECTS,
} from "../../app/mailback/_lib/fit-engine";
import {
  editStepForResult,
  parseGuidedFitState,
} from "../../app/mailback/_lib/guided-state";

const base: GuidedAnswers = {
  relationship_status: "NEW",
  waste_category: "SHARPS",
  special_handling_flags: ["NONE"],
  location_count_band: "ONE",
  need_pattern: "OCCASIONAL",
  service_preference: "RETURN_SHIPPING",
  urgency_band: "NO_DEADLINE",
  service_state: "IL",
};

function result(answers: GuidedAnswers) {
  const decision = evaluateFit(answers);
  if (decision.resultId === "EXIT-EXISTING-SUPPORT") {
    throw new Error("Expected a fit result.");
  }
  return decision;
}

describe("Q-01 through Q-08 contract", () => {
  it("contains exactly eight required question definitions in order", () => {
    expect(QUESTIONS.map((question) => question.id)).toEqual([
      "Q-01",
      "Q-02",
      "Q-03",
      "Q-04",
      "Q-05",
      "Q-06",
      "Q-07",
      "Q-08",
    ]);
    expect(QUESTIONS.map((question) => question.wording)).toEqual([
      "Are you already a MedPro Mailback customer?",
      "What do you need help disposing of?",
      "Does the material include anything that may need special handling?",
      "How many locations need service?",
      "What best describes the need?",
      "Which service style are you looking for?",
      "How soon do you need help?",
      "Where is the service location?",
    ]);
    expect(QUESTIONS[7].options).toHaveLength(53);
  });

  it("enforces NONE and UNKNOWN checkbox exclusivity", () => {
    expect(isSpecialHandlingValid(["NONE"])).toBe(true);
    expect(isSpecialHandlingValid(["UNKNOWN"])).toBe(true);
    expect(isSpecialHandlingValid(["CONTROLLED", "SPECIAL", "MIXED"])).toBe(
      true,
    );
    expect(isSpecialHandlingValid(["NONE", "SPECIAL"])).toBe(false);
    expect(isSpecialHandlingValid(["UNKNOWN", "CONTROLLED"])).toBe(false);
    expect(isSpecialHandlingValid([])).toBe(false);
    expect(isSpecialHandlingValid(["NONE", "NONE"])).toBe(false);
  });

  it("rejects incomplete answers", () => {
    expect(isCompleteAnswers({ ...base, service_state: undefined })).toBe(false);
  });
});

describe("MB-FIT-001 terminal-rule priority", () => {
  it("RULE-001 exits existing customers before every fit rule", () => {
    const decision = evaluateFit({
      ...base,
      relationship_status: "EXISTING",
      special_handling_flags: ["SPECIAL"],
      location_count_band: "MULTIPLE",
      need_pattern: "HIGH",
      service_preference: "PICKUP",
      urgency_band: "URGENT",
      service_state: "OUTSIDE_US",
    });
    expect(decision).toEqual({
      resultId: "EXIT-EXISTING-SUPPORT",
      ruleId: "RULE-001",
      customerReason:
        "Existing customer support is the right starting point.",
      fitLogicVersion: FIT_LOGIC_VERSION,
    });
  });

  it("RULE-100 wins every overlap and retains every applicable reason", () => {
    const decision = result({
      ...base,
      waste_category: "UNKNOWN",
      special_handling_flags: ["CONTROLLED", "MIXED"],
      location_count_band: "MULTIPLE",
      need_pattern: "HIGH",
      service_preference: "COMPARE",
      urgency_band: "URGENT",
      service_state: "UNKNOWN",
    });
    expect(decision.ruleId).toBe("RULE-100");
    expect(decision.reasonCodes[0]).toBe("REASON-SPECIAL-HANDLING");
    expect(decision.reasonCodes).toEqual(
      expect.arrayContaining([
        "REASON-WASTE-UNKNOWN",
        "REASON-MULTI-SITE",
        "REASON-HIGH-THROUGHPUT",
        "REASON-COMPARE",
        "REASON-URGENT",
        "REASON-GEOGRAPHY",
      ]),
    );
  });

  it.each([
    [
      "RULE-110",
      {
        ...base,
        waste_category: "UNKNOWN",
        location_count_band: "MULTIPLE",
      } as GuidedAnswers,
      "REASON-WASTE-UNKNOWN",
    ],
    [
      "RULE-120",
      {
        ...base,
        location_count_band: "MULTIPLE",
        need_pattern: "HIGH",
      } as GuidedAnswers,
      "REASON-MULTI-SITE",
    ],
    [
      "RULE-130",
      {
        ...base,
        need_pattern: "HIGH",
        urgency_band: "URGENT",
      } as GuidedAnswers,
      "REASON-HIGH-THROUGHPUT",
    ],
    [
      "RULE-140",
      {
        ...base,
        urgency_band: "URGENT",
        service_state: "OUTSIDE_US",
      } as GuidedAnswers,
      "REASON-URGENT",
    ],
    [
      "RULE-150",
      {
        ...base,
        service_preference: "PICKUP",
        service_state: "OUTSIDE_US",
      } as GuidedAnswers,
      "REASON-GEOGRAPHY",
    ],
  ])("%s wins its lower-priority overlap", (ruleId, answers, firstReason) => {
    const decision = result(answers);
    expect(decision.resultId).toBe("RESULT-REVIEW");
    expect(decision.ruleId).toBe(ruleId);
    expect(decision.reasonCodes[0]).toBe(firstReason);
  });

  it("RULE-200 produces only the other-service result after review gates pass", () => {
    const decision = result({ ...base, service_preference: "PICKUP" });
    expect(decision).toMatchObject({
      resultId: "RESULT-OTHER",
      resultCategory: "other",
      ruleId: "RULE-200",
      customerReasons: ["You selected scheduled or on-site pickup."],
      requiredHandoffType: "SERVICE_PATH_REVIEW",
    });
  });

  it("RULE-210 produces the sole Mailback object and four exact answer reasons", () => {
    const decision = result(base);
    expect(decision).toMatchObject({
      resultId: "RESULT-MAILBACK",
      resultCategory: "mailback",
      ruleId: "RULE-210",
      reasonCodes: [],
      customerReasons: [
        "Used sharps or needles",
        "One location",
        "One-time, occasional, or variable",
        "A kit I can return for processing",
      ],
      resultCopyVersion: COPY_VERSION,
      fitLogicVersion: FIT_LOGIC_VERSION,
      requiredHandoffType: "MAILBACK_REVIEW",
      validationStatus: "VALID",
    });
  });

  it.each([
    [
      "unsure customer with pickup",
      {
        ...base,
        relationship_status: "UNSURE",
        service_preference: "PICKUP",
      } as GuidedAnswers,
      "REASON-UNSURE-CUSTOMER",
    ],
    [
      "compare preference",
      { ...base, service_preference: "COMPARE" } as GuidedAnswers,
      "REASON-COMPARE",
    ],
    [
      "unknown preference",
      { ...base, service_preference: "UNKNOWN" } as GuidedAnswers,
      "REASON-NO-APPROVED-RULE",
    ],
    [
      "regular return-shipping pattern",
      { ...base, need_pattern: "REGULAR" } as GuidedAnswers,
      "REASON-NO-APPROVED-RULE",
    ],
  ])("RULE-220 safely reviews %s", (_label, answers, reasonCode) => {
    const decision = result(answers);
    expect(decision).toMatchObject({
      resultId: "RESULT-REVIEW",
      ruleId: "RULE-220",
      requiredHandoffType: "HUMAN_REVIEW",
    });
    expect(decision.reasonCodes).toContain(reasonCode);
  });

  it.each([
    [
      { ...base, location_count_band: "UNKNOWN" } as GuidedAnswers,
      "RULE-120",
      "REASON-NO-APPROVED-RULE",
    ],
    [
      { ...base, need_pattern: "UNKNOWN" } as GuidedAnswers,
      "RULE-130",
      "REASON-FREQUENCY-UNKNOWN",
    ],
    [
      { ...base, urgency_band: "UNKNOWN" } as GuidedAnswers,
      "RULE-140",
      "REASON-NO-APPROVED-RULE",
    ],
    [
      { ...base, service_state: "UNKNOWN" } as GuidedAnswers,
      "RULE-150",
      "REASON-GEOGRAPHY",
    ],
  ])("every explicit uncertainty is automatic review", (answers, rule, reason) => {
    const decision = result(answers);
    expect(decision.resultId).toBe("RESULT-REVIEW");
    expect(decision.ruleId).toBe(rule);
    expect(decision.reasonCodes[0]).toBe(reason);
  });

  it("is deterministic across repeated evaluations", () => {
    const answers: GuidedAnswers = {
      ...base,
      special_handling_flags: ["SPECIAL", "MIXED"],
      location_count_band: "MULTIPLE",
      urgency_band: "URGENT",
    };
    expect(evaluateFit(answers)).toEqual(evaluateFit(structuredClone(answers)));
  });

  it("round-trips multiple special-handling selections through the consumer validator", () => {
    const answers: GuidedAnswers = {
      ...base,
      special_handling_flags: ["CONTROLLED", "MIXED"],
    };
    const traced = result(answers);
    expect(
      parseGuidedFitState({
        version: FIT_STATE_VERSION,
        status: "COMPLETE",
        currentStep: 8,
        answers,
        result: traced,
      }),
    ).not.toBeNull();
  });

  it("defines exactly the three allowed result objects", () => {
    expect(Object.keys(RESULT_OBJECTS)).toEqual([
      "RESULT-MAILBACK",
      "RESULT-OTHER",
      "RESULT-REVIEW",
    ]);
  });

  it("returns Edit my answers to the first traced reason, including no-approved-rule cases", () => {
    const review = result({
      ...base,
      location_count_band: "UNKNOWN",
      urgency_band: "UNKNOWN",
    });
    expect(
      editStepForResult({
        version: FIT_STATE_VERSION,
        status: "COMPLETE",
        currentStep: 8,
        answers: {
          ...base,
          location_count_band: "UNKNOWN",
          urgency_band: "UNKNOWN",
        },
        result: review,
      }),
    ).toBe(4);
  });
});
