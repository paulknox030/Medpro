import {
  COPY_VERSION,
  FIT_LOGIC_VERSION,
  FIT_STATE_VERSION,
  US_STATES,
  type GuidedAnswers,
  type GuidedFitState,
  type GuidedResult,
  type ResultCategory,
  type ResultId,
} from "./contracts";
import { PICKUP_REASON, REVIEW_REASON_COPY } from "./copy";
import { evaluateFit } from "./fit-engine";

const stateCodes = new Set<string>([
  ...US_STATES.map(([code]) => code),
  "OUTSIDE_US",
  "UNKNOWN",
]);

const enumValue = <T extends string>(
  value: unknown,
  allowed: readonly T[],
): value is T => typeof value === "string" && allowed.includes(value as T);

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((item) => typeof item === "string" && item.length > 0)
  );
}

function isReasonTrace(value: unknown): value is GuidedResult["reasonTrace"] {
  return (
    Array.isArray(value) &&
    value.every((entry) => {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
        return false;
      }
      const item = entry as Record<string, unknown>;
      return (
        typeof item.questionId === "string" &&
        /^Q-0[1-8]$/.test(item.questionId) &&
        typeof item.answerCode === "string" &&
        (item.reasonCode === null || typeof item.reasonCode === "string") &&
        typeof item.customerReason === "string" &&
        item.customerReason.length > 0
      );
    })
  );
}

function parseAnswers(value: unknown): GuidedAnswers | null {
  if (!value || typeof value !== "object") return null;
  const answer = value as Record<string, unknown>;
  if (
    !enumValue(answer.relationship_status, ["NEW", "EXISTING", "UNSURE"]) ||
    !enumValue(answer.waste_category, [
      "SHARPS",
      "RMW",
      "MEDICATION",
      "UNKNOWN",
    ]) ||
    !Array.isArray(answer.special_handling_flags) ||
    answer.special_handling_flags.length === 0 ||
    !answer.special_handling_flags.every((item) =>
      enumValue(item, ["CONTROLLED", "SPECIAL", "MIXED", "NONE", "UNKNOWN"]),
    ) ||
    !enumValue(answer.location_count_band, ["ONE", "MULTIPLE", "UNKNOWN"]) ||
    !enumValue(answer.need_pattern, [
      "OCCASIONAL",
      "REGULAR",
      "HIGH",
      "UNKNOWN",
    ]) ||
    !enumValue(answer.service_preference, [
      "RETURN_SHIPPING",
      "PICKUP",
      "COMPARE",
      "UNKNOWN",
    ]) ||
    !enumValue(answer.urgency_band, [
      "NO_DEADLINE",
      "TWO_WEEKS",
      "URGENT",
      "UNKNOWN",
    ]) ||
    typeof answer.service_state !== "string" ||
    !stateCodes.has(answer.service_state)
  ) {
    return null;
  }

  const flags = answer.special_handling_flags as string[];
  if (
    new Set(flags).size !== flags.length ||
    ((flags.includes("NONE") || flags.includes("UNKNOWN")) && flags.length > 1)
  ) {
    return null;
  }

  return answer as GuidedAnswers;
}

const expectedResult: Record<
  ResultId,
  {
    category: ResultCategory;
    handoff: GuidedResult["requiredHandoffType"];
    rules: readonly string[];
  }
> = {
  "RESULT-MAILBACK": {
    category: "mailback",
    handoff: "MAILBACK_REVIEW",
    rules: ["RULE-210"],
  },
  "RESULT-OTHER": {
    category: "other",
    handoff: "SERVICE_PATH_REVIEW",
    rules: ["RULE-200"],
  },
  "RESULT-REVIEW": {
    category: "review",
    handoff: "HUMAN_REVIEW",
    rules: [
      "RULE-100",
      "RULE-110",
      "RULE-120",
      "RULE-130",
      "RULE-140",
      "RULE-150",
      "RULE-220",
    ],
  },
};

function parseResult(
  value: unknown,
  answers: GuidedAnswers,
): GuidedResult | null {
  if (!value || typeof value !== "object") return null;
  const result = value as Record<string, unknown>;
  if (
    !enumValue(result.resultId, [
      "RESULT-MAILBACK",
      "RESULT-OTHER",
      "RESULT-REVIEW",
    ]) ||
    !enumValue(result.resultCategory, ["mailback", "other", "review"]) ||
    typeof result.ruleId !== "string" ||
    !isStringArray(result.reasonCodes) ||
    !isStringArray(result.customerReasons) ||
    !Array.isArray(result.reasonTrace) ||
    !isReasonTrace(result.reasonTrace) ||
    result.resultCopyVersion !== COPY_VERSION ||
    result.fitLogicVersion !== FIT_LOGIC_VERSION ||
    typeof result.recommendedCta !== "string" ||
    !enumValue(result.requiredHandoffType, [
      "MAILBACK_REVIEW",
      "SERVICE_PATH_REVIEW",
      "HUMAN_REVIEW",
    ]) ||
    result.validationStatus !== "VALID"
  ) {
    return null;
  }
  const reasonCodes = result.reasonCodes as string[];
  const customerReasons = result.customerReasons as string[];
  const reasonTrace = result.reasonTrace as Array<Record<string, unknown>>;
  const answerCodeMatches = (questionId: string, answerCode: string) => {
    const values: Record<string, string | string[]> = {
      "Q-01": answers.relationship_status,
      "Q-02": answers.waste_category,
      "Q-03": answers.special_handling_flags,
      "Q-04": answers.location_count_band,
      "Q-05": answers.need_pattern,
      "Q-06": answers.service_preference,
      "Q-07": answers.urgency_band,
      "Q-08": answers.service_state,
    };
    const answer = values[questionId];
    return Array.isArray(answer)
      ? answer.join(",") === answerCode
      : answer === answerCode;
  };
  if (
    reasonTrace.length !== customerReasons.length ||
    reasonTrace.some(
      (item, index) =>
        typeof item.questionId !== "string" ||
        typeof item.answerCode !== "string" ||
        !answerCodeMatches(item.questionId, item.answerCode) ||
        (item.reasonCode !== null && typeof item.reasonCode !== "string") ||
        typeof item.customerReason !== "string" ||
        item.customerReason !== customerReasons[index],
    ) ||
    JSON.stringify(
      reasonTrace.flatMap((item) =>
        typeof item.reasonCode === "string" ? [item.reasonCode] : [],
      ),
    ) !== JSON.stringify(reasonCodes)
  ) {
    return null;
  }

  const expected = expectedResult[result.resultId];
  if (
    result.resultCategory !== expected.category ||
    result.requiredHandoffType !== expected.handoff ||
    !expected.rules.includes(result.ruleId)
  ) {
    return null;
  }

  if (result.resultId === "RESULT-OTHER") {
    if (
      customerReasons.length !== 1 ||
      customerReasons[0] !== PICKUP_REASON
    ) {
      return null;
    }
  } else if (result.resultId === "RESULT-REVIEW") {
    if (
      reasonCodes.length === 0 ||
      reasonCodes.length !== customerReasons.length ||
      reasonCodes.some(
        (code, index) =>
          REVIEW_REASON_COPY[code] !== customerReasons[index],
      )
    ) {
      return null;
    }
  } else if (
    customerReasons.length !== 4 ||
    customerReasons.some((reason) => reason.length > 200)
  ) {
    // The governing specification requires four RULE-210 reasons but omits
    // their exact strings. The guided-check integration owns those strings.
    return null;
  }

  return result as unknown as GuidedResult;
}

export function parseGuidedFitState(value: unknown): GuidedFitState | null {
  if (!value || typeof value !== "object") return null;
  const state = value as Record<string, unknown>;
  const answers = parseAnswers(state.answers);
  const result = answers ? parseResult(state.result, answers) : null;
  if (
    state.version !== FIT_STATE_VERSION ||
    state.status !== "COMPLETE" ||
    typeof state.currentStep !== "number" ||
    state.currentStep < 1 ||
    state.currentStep > 8 ||
    !answers ||
    !result ||
    answers.relationship_status === "EXISTING"
  ) {
    return null;
  }
  const calculated = evaluateFit(answers);
  if (
    calculated.resultId === "EXIT-EXISTING-SUPPORT" ||
    JSON.stringify(calculated) !== JSON.stringify(result)
  ) {
    return null;
  }
  return { ...state, answers, result } as GuidedFitState;
}

export function contextSignature(
  state: GuidedFitState | "direct",
): string {
  if (state === "direct") return "DIRECT-REVIEW";
  return `${state.result.resultId}:${state.result.ruleId}:${JSON.stringify(
    state.answers,
  )}`;
}

export function editStepForResult(state: GuidedFitState): number {
  const firstReason = state.result.reasonTrace[0];
  if (!firstReason) return 2;
  const step = Number(firstReason.questionId.slice(-1));
  return Number.isInteger(step) && step >= 1 && step <= 8 ? step : 2;
}
