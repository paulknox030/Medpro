import {
  COPY_VERSION,
  FIT_LOGIC_VERSION,
  US_STATES,
  type FitQuestionId,
  type GuidedAnswers,
  type GuidedResult,
  type PartialGuidedAnswers,
  type ResultId,
} from "./contracts";
import { PICKUP_REASON, REVIEW_REASON_COPY } from "./copy";

export type AnswerField = keyof GuidedAnswers;

export type QuestionDefinition = {
  id: FitQuestionId;
  field: AnswerField;
  wording: string;
  helper?: string;
  input: "radio" | "checkbox" | "select";
  options: ReadonlyArray<{ value: string; label: string }>;
};

export const QUESTIONS: readonly QuestionDefinition[] = [
  {
    id: "Q-01",
    field: "relationship_status",
    wording: "Are you already a MedPro Mailback customer?",
    helper: "Choose Yes if you already have a Mailback order or account.",
    input: "radio",
    options: [
      { value: "NEW", label: "No" },
      { value: "EXISTING", label: "Yes" },
      { value: "UNSURE", label: "I’m not sure" },
    ],
  },
  {
    id: "Q-02",
    field: "waste_category",
    wording: "What do you need help disposing of?",
    helper:
      "Choose the closest general category. A specialist will confirm the details.",
    input: "radio",
    options: [
      { value: "SHARPS", label: "Used sharps or needles" },
      { value: "RMW", label: "Other regulated medical waste" },
      { value: "MEDICATION", label: "Unused or expired medication" },
      { value: "UNKNOWN", label: "I’m not sure" },
    ],
  },
  {
    id: "Q-03",
    field: "special_handling_flags",
    wording: "Does the material include anything that may need special handling?",
    helper:
      "This question routes uncertainty to a specialist. It does not classify the material.",
    input: "checkbox",
    options: [
      {
        value: "CONTROLLED",
        label: "Controlled substances or DEA-regulated medication",
      },
      {
        value: "SPECIAL",
        label:
          "Chemotherapy, pathological, chemical, hazardous, or other special material",
      },
      { value: "MIXED", label: "Mixed materials" },
      { value: "NONE", label: "None of these" },
      { value: "UNKNOWN", label: "I’m not sure" },
    ],
  },
  {
    id: "Q-04",
    field: "location_count_band",
    wording: "How many locations need service?",
    input: "radio",
    options: [
      { value: "ONE", label: "One location" },
      { value: "MULTIPLE", label: "More than one location" },
      { value: "UNKNOWN", label: "I’m not sure" },
    ],
  },
  {
    id: "Q-05",
    field: "need_pattern",
    wording: "What best describes the need?",
    helper: "No exact volume threshold is used in this prototype.",
    input: "radio",
    options: [
      { value: "OCCASIONAL", label: "One-time, occasional, or variable" },
      { value: "REGULAR", label: "A similar amount on a regular schedule" },
      { value: "HIGH", label: "Large or high-throughput" },
      { value: "UNKNOWN", label: "I’m not sure" },
    ],
  },
  {
    id: "Q-06",
    field: "service_preference",
    wording: "Which service style are you looking for?",
    helper: "Your choice is a preference, not a final fit determination.",
    input: "radio",
    options: [
      {
        value: "RETURN_SHIPPING",
        label: "A kit I can return for processing",
      },
      { value: "PICKUP", label: "Scheduled or on-site pickup" },
      { value: "COMPARE", label: "Help comparing the two" },
      { value: "UNKNOWN", label: "I’m not sure" },
    ],
  },
  {
    id: "Q-07",
    field: "urgency_band",
    wording: "How soon do you need help?",
    helper: "This is not a service-time promise.",
    input: "radio",
    options: [
      { value: "NO_DEADLINE", label: "No immediate deadline" },
      { value: "TWO_WEEKS", label: "Within two weeks" },
      { value: "URGENT", label: "Urgent or within two business days" },
      { value: "UNKNOWN", label: "I’m not sure" },
    ],
  },
  {
    id: "Q-08",
    field: "service_state",
    wording: "Where is the service location?",
    helper: "Availability may vary by location and must be confirmed.",
    input: "select",
    options: [
      ...US_STATES.map(([value, label]) => ({ value, label })),
      { value: "OUTSIDE_US", label: "Outside the United States" },
      { value: "UNKNOWN", label: "I’m not sure" },
    ],
  },
] as const;

export const QUESTION_INDEX: Readonly<Record<FitQuestionId, number>> =
  Object.freeze(
    Object.fromEntries(
      QUESTIONS.map((question, index) => [question.id, index]),
    ) as Record<FitQuestionId, number>,
  );

const ENUMS = {
  relationship_status: ["NEW", "EXISTING", "UNSURE"],
  waste_category: ["SHARPS", "RMW", "MEDICATION", "UNKNOWN"],
  special_handling_flags: [
    "CONTROLLED",
    "SPECIAL",
    "MIXED",
    "NONE",
    "UNKNOWN",
  ],
  location_count_band: ["ONE", "MULTIPLE", "UNKNOWN"],
  need_pattern: ["OCCASIONAL", "REGULAR", "HIGH", "UNKNOWN"],
  service_preference: ["RETURN_SHIPPING", "PICKUP", "COMPARE", "UNKNOWN"],
  urgency_band: ["NO_DEADLINE", "TWO_WEEKS", "URGENT", "UNKNOWN"],
} as const;

const stateCodes = new Set<string>([
  ...US_STATES.map(([code]) => code),
  "OUTSIDE_US",
  "UNKNOWN",
]);

function enumIncludes(values: readonly string[], value: unknown) {
  return typeof value === "string" && values.includes(value);
}

export function isSpecialHandlingValid(value: unknown): boolean {
  if (!Array.isArray(value) || value.length === 0) return false;
  if (
    value.some(
      (item) =>
        typeof item !== "string" ||
        !ENUMS.special_handling_flags.includes(
          item as (typeof ENUMS.special_handling_flags)[number],
        ),
    ) ||
    new Set(value).size !== value.length
  ) {
    return false;
  }
  return !(
    (value.includes("NONE") || value.includes("UNKNOWN")) &&
    value.length > 1
  );
}

export function isAnswerValid(
  question: QuestionDefinition,
  value: unknown,
): boolean {
  if (question.field === "special_handling_flags") {
    return isSpecialHandlingValid(value);
  }
  if (question.field === "service_state") {
    return typeof value === "string" && stateCodes.has(value);
  }
  return enumIncludes(
    ENUMS[
      question.field as Exclude<
        AnswerField,
        "special_handling_flags" | "service_state"
      >
    ],
    value,
  );
}

export function isPartialAnswers(value: unknown): value is PartialGuidedAnswers {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  const fields = new Set(QUESTIONS.map((question) => question.field));
  if (Object.keys(record).some((key) => !fields.has(key as AnswerField))) {
    return false;
  }
  return QUESTIONS.every(
    (question) =>
      record[question.field] === undefined ||
      isAnswerValid(question, record[question.field]),
  );
}

export function isCompleteAnswers(
  answers: PartialGuidedAnswers,
): answers is GuidedAnswers {
  return QUESTIONS.every((question) =>
    isAnswerValid(question, answers[question.field]),
  );
}

export function firstIncompleteStep(
  answers: PartialGuidedAnswers,
): number | null {
  const index = QUESTIONS.findIndex(
    (question) => !isAnswerValid(question, answers[question.field]),
  );
  return index < 0 ? null : index + 1;
}

type ReasonTrace = GuidedResult["reasonTrace"];

function reason(
  questionId: FitQuestionId,
  answerCode: string,
  reasonCode: keyof typeof REVIEW_REASON_COPY,
): ReasonTrace[number] {
  return {
    questionId,
    answerCode,
    reasonCode,
    customerReason: REVIEW_REASON_COPY[reasonCode],
  };
}

function reviewReasons(answers: GuidedAnswers): ReasonTrace {
  const trace: ReasonTrace = [];
  if (answers.relationship_status === "UNSURE") {
    trace.push(
      reason(
        "Q-01",
        answers.relationship_status,
        "REASON-UNSURE-CUSTOMER",
      ),
    );
  }
  if (answers.waste_category === "UNKNOWN") {
    trace.push(
      reason("Q-02", answers.waste_category, "REASON-WASTE-UNKNOWN"),
    );
  }
  if (answers.special_handling_flags.some((flag) => flag !== "NONE")) {
    trace.push(
      reason(
        "Q-03",
        answers.special_handling_flags.join(","),
        "REASON-SPECIAL-HANDLING",
      ),
    );
  }
  if (answers.location_count_band === "MULTIPLE") {
    trace.push(
      reason("Q-04", answers.location_count_band, "REASON-MULTI-SITE"),
    );
  } else if (answers.location_count_band === "UNKNOWN") {
    trace.push(
      reason(
        "Q-04",
        answers.location_count_band,
        "REASON-NO-APPROVED-RULE",
      ),
    );
  }
  if (answers.need_pattern === "HIGH") {
    trace.push(
      reason("Q-05", answers.need_pattern, "REASON-HIGH-THROUGHPUT"),
    );
  } else if (answers.need_pattern === "UNKNOWN") {
    trace.push(
      reason("Q-05", answers.need_pattern, "REASON-FREQUENCY-UNKNOWN"),
    );
  }
  if (answers.service_preference === "COMPARE") {
    trace.push(
      reason("Q-06", answers.service_preference, "REASON-COMPARE"),
    );
  } else if (answers.service_preference === "UNKNOWN") {
    trace.push(
      reason(
        "Q-06",
        answers.service_preference,
        "REASON-NO-APPROVED-RULE",
      ),
    );
  }
  if (answers.urgency_band === "URGENT") {
    trace.push(reason("Q-07", answers.urgency_band, "REASON-URGENT"));
  } else if (answers.urgency_band === "UNKNOWN") {
    trace.push(
      reason(
        "Q-07",
        answers.urgency_band,
        "REASON-NO-APPROVED-RULE",
      ),
    );
  }
  if (
    answers.service_state === "OUTSIDE_US" ||
    answers.service_state === "UNKNOWN"
  ) {
    trace.push(reason("Q-08", answers.service_state, "REASON-GEOGRAPHY"));
  }
  return trace;
}

function selectedLabel(questionId: FitQuestionId, value: string) {
  const question = QUESTIONS[QUESTION_INDEX[questionId]];
  return question.options.find((option) => option.value === value)?.label ?? value;
}

function mailbackReasons(answers: GuidedAnswers): ReasonTrace {
  // The final specification requires four RULE-210 reasons but does not
  // provide their copy or positive reason codes. Exact selected labels avoid
  // creating a new MedPro claim while preserving a visible answer trace.
  return [
    {
      questionId: "Q-02",
      answerCode: answers.waste_category,
      reasonCode: null,
      customerReason: selectedLabel("Q-02", answers.waste_category),
    },
    {
      questionId: "Q-04",
      answerCode: answers.location_count_band,
      reasonCode: null,
      customerReason: selectedLabel("Q-04", answers.location_count_band),
    },
    {
      questionId: "Q-05",
      answerCode: answers.need_pattern,
      reasonCode: null,
      customerReason: selectedLabel("Q-05", answers.need_pattern),
    },
    {
      questionId: "Q-06",
      answerCode: answers.service_preference,
      reasonCode: null,
      customerReason: selectedLabel("Q-06", answers.service_preference),
    },
  ];
}

export const RESULT_OBJECTS = {
  "RESULT-MAILBACK": {
    resultId: "RESULT-MAILBACK",
    resultCategory: "mailback",
    recommendedCta: "Send this to a Mailback specialist",
    requiredHandoffType: "MAILBACK_REVIEW",
  },
  "RESULT-OTHER": {
    resultId: "RESULT-OTHER",
    resultCategory: "other",
    recommendedCta: "Request a service review",
    requiredHandoffType: "SERVICE_PATH_REVIEW",
  },
  "RESULT-REVIEW": {
    resultId: "RESULT-REVIEW",
    resultCategory: "review",
    recommendedCta: "Send my answers for review",
    requiredHandoffType: "HUMAN_REVIEW",
  },
} as const satisfies Record<
  ResultId,
  Pick<
    GuidedResult,
    "resultId" | "resultCategory" | "recommendedCta" | "requiredHandoffType"
  >
>;

function makeResult(
  resultId: ResultId,
  ruleId: string,
  trace: ReasonTrace,
): GuidedResult {
  return {
    ...RESULT_OBJECTS[resultId],
    ruleId,
    reasonCodes: trace.flatMap((item) =>
      item.reasonCode === null ? [] : [item.reasonCode],
    ),
    customerReasons: trace.map((item) => item.customerReason),
    reasonTrace: trace,
    resultCopyVersion: COPY_VERSION,
    fitLogicVersion: FIT_LOGIC_VERSION,
    validationStatus: "VALID",
  };
}

export type FitDecision =
  | GuidedResult
  | {
      resultId: "EXIT-EXISTING-SUPPORT";
      ruleId: "RULE-001";
      customerReason: "Existing customer support is the right starting point.";
      fitLogicVersion: typeof FIT_LOGIC_VERSION;
    };

function moveFirst(trace: ReasonTrace, code: string): ReasonTrace {
  return [
    ...trace.filter((item) => item.reasonCode === code),
    ...trace.filter((item) => item.reasonCode !== code),
  ];
}

export function evaluateFit(answers: GuidedAnswers): FitDecision {
  if (!isCompleteAnswers(answers)) {
    throw new Error("Fit answers are incomplete or invalid.");
  }
  if (answers.relationship_status === "EXISTING") {
    return {
      resultId: "EXIT-EXISTING-SUPPORT",
      ruleId: "RULE-001",
      customerReason:
        "Existing customer support is the right starting point.",
      fitLogicVersion: FIT_LOGIC_VERSION,
    };
  }

  const trace = reviewReasons(answers);
  if (answers.special_handling_flags.some((flag) => flag !== "NONE")) {
    return makeResult(
      "RESULT-REVIEW",
      "RULE-100",
      moveFirst(trace, "REASON-SPECIAL-HANDLING"),
    );
  }
  if (answers.waste_category === "UNKNOWN") {
    return makeResult(
      "RESULT-REVIEW",
      "RULE-110",
      moveFirst(trace, "REASON-WASTE-UNKNOWN"),
    );
  }
  if (answers.location_count_band !== "ONE") {
    return makeResult(
      "RESULT-REVIEW",
      "RULE-120",
      moveFirst(
        trace,
        answers.location_count_band === "MULTIPLE"
          ? "REASON-MULTI-SITE"
          : "REASON-NO-APPROVED-RULE",
      ),
    );
  }
  if (answers.need_pattern === "HIGH" || answers.need_pattern === "UNKNOWN") {
    return makeResult(
      "RESULT-REVIEW",
      "RULE-130",
      moveFirst(
        trace,
        answers.need_pattern === "HIGH"
          ? "REASON-HIGH-THROUGHPUT"
          : "REASON-FREQUENCY-UNKNOWN",
      ),
    );
  }
  if (answers.urgency_band === "URGENT" || answers.urgency_band === "UNKNOWN") {
    return makeResult(
      "RESULT-REVIEW",
      "RULE-140",
      moveFirst(
        trace,
        answers.urgency_band === "URGENT"
          ? "REASON-URGENT"
          : "REASON-NO-APPROVED-RULE",
      ),
    );
  }
  if (
    answers.service_state === "OUTSIDE_US" ||
    answers.service_state === "UNKNOWN"
  ) {
    return makeResult(
      "RESULT-REVIEW",
      "RULE-150",
      moveFirst(trace, "REASON-GEOGRAPHY"),
    );
  }

  // Q-01 uncertainty has no dedicated terminal rule. Sending it through
  // RULE-220 before the preference rules enforces the specification's global
  // requirement that every uncertainty receives human review.
  if (answers.relationship_status === "UNSURE") {
    return makeResult("RESULT-REVIEW", "RULE-220", trace);
  }
  if (answers.service_preference === "PICKUP") {
    return makeResult("RESULT-OTHER", "RULE-200", [
      {
        questionId: "Q-06",
        answerCode: "PICKUP",
        reasonCode: null,
        customerReason: PICKUP_REASON,
      },
    ]);
  }

  const mailbackPattern =
    answers.service_preference === "RETURN_SHIPPING" &&
    answers.need_pattern === "OCCASIONAL" &&
    answers.location_count_band === "ONE" &&
    answers.special_handling_flags.length === 1 &&
    answers.special_handling_flags[0] === "NONE";
  if (mailbackPattern) {
    return makeResult(
      "RESULT-MAILBACK",
      "RULE-210",
      mailbackReasons(answers),
    );
  }

  const remaining =
    trace.length > 0
      ? trace
      : [
          reason(
            answers.service_preference === "COMPARE" ||
              answers.service_preference === "UNKNOWN"
              ? "Q-06"
              : "Q-05",
            answers.service_preference === "COMPARE" ||
              answers.service_preference === "UNKNOWN"
              ? answers.service_preference
              : answers.need_pattern,
            answers.service_preference === "COMPARE"
              ? "REASON-COMPARE"
              : "REASON-NO-APPROVED-RULE",
          ),
        ];
  return makeResult("RESULT-REVIEW", "RULE-220", remaining);
}
