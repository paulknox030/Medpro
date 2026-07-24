/**
 * Privacy-safe analytics contract for MedPro Mailback V1 (MB-BUILD-001).
 *
 * The contract is intentionally strict:
 * - every event name is allowlisted;
 * - every property key is allowlisted per event;
 * - values are enumerated or tightly formatted;
 * - unknown keys and nested objects are rejected;
 * - raw URLs and likely PII are rejected before a transport can see them.
 */

export const SPEC_VERSION = "MB-BUILD-001" as const;

export const RESULT_IDS = [
  "RESULT-MAILBACK",
  "RESULT-OTHER",
  "RESULT-REVIEW",
  "DIRECT-REVIEW",
] as const;

export const RULE_IDS = [
  "RULE-001",
  "RULE-100",
  "RULE-110",
  "RULE-120",
  "RULE-130",
  "RULE-140",
  "RULE-150",
  "RULE-200",
  "RULE-210",
  "RULE-220",
  "DIRECT",
] as const;

export const REASON_CODES = [
  "REASON-UNSURE-CUSTOMER",
  "REASON-WASTE-UNKNOWN",
  "REASON-SPECIAL-HANDLING",
  "REASON-MULTI-SITE",
  "REASON-FREQUENCY-UNKNOWN",
  "REASON-HIGH-THROUGHPUT",
  "REASON-COMPARE",
  "REASON-URGENT",
  "REASON-GEOGRAPHY",
  "REASON-NO-APPROVED-RULE",
] as const;

export const QUESTION_IDS = [
  "Q-01",
  "Q-02",
  "Q-03",
  "Q-04",
  "Q-05",
  "Q-06",
  "Q-07",
  "Q-08",
] as const;

export const OPTION_IDS = [
  "NEW",
  "EXISTING",
  "UNSURE",
  "SHARPS",
  "RMW",
  "MEDICATION",
  "UNKNOWN",
  "CONTROLLED",
  "SPECIAL",
  "MIXED",
  "NONE",
  "ONE",
  "MULTIPLE",
  "OCCASIONAL",
  "REGULAR",
  "HIGH",
  "RETURN_SHIPPING",
  "PICKUP",
  "COMPARE",
  "NO_DEADLINE",
  "TWO_WEEKS",
  "URGENT",
  "OUTSIDE_US",
  "AL",
  "AK",
  "AZ",
  "AR",
  "CA",
  "CO",
  "CT",
  "DE",
  "DC",
  "FL",
  "GA",
  "HI",
  "ID",
  "IL",
  "IN",
  "IA",
  "KS",
  "KY",
  "LA",
  "ME",
  "MD",
  "MA",
  "MI",
  "MN",
  "MS",
  "MO",
  "MT",
  "NE",
  "NV",
  "NH",
  "NJ",
  "NM",
  "NY",
  "NC",
  "ND",
  "OH",
  "OK",
  "OR",
  "PA",
  "RI",
  "SC",
  "SD",
  "TN",
  "TX",
  "UT",
  "VT",
  "VA",
  "WA",
  "WV",
  "WI",
  "WY",
] as const;

export const PAGE_IDS = ["P-01", "P-02", "P-03", "P-04", "P-05"] as const;

export const ANALYTICS_EVENT_NAMES = [
  "mb_landing_viewed",
  "mb_primary_cta_clicked",
  "mb_direct_help_clicked",
  "mb_fit_started",
  "mb_fit_question_viewed",
  "mb_fit_answer_selected",
  "mb_fit_answer_changed",
  "mb_fit_back_used",
  "mb_fit_resumed",
  "mb_fit_started_over",
  "mb_fit_abandoned",
  "mb_fit_result_viewed",
  "mb_result_edit_answers",
  "mb_existing_support_clicked",
  "mb_intake_started",
  "mb_intake_validation_failed",
  "mb_intake_submission_attempted",
  "mb_intake_submission_failed",
  "mb_intake_duplicate_detected",
  "mb_intake_submission_succeeded",
  "mb_demo_completed",
  "mb_confirmation_viewed",
  "mb_faq_expanded",
] as const;

export type AnalyticsEventName = (typeof ANALYTICS_EVENT_NAMES)[number];

type Primitive = string | number | boolean;
export type AnalyticsPropertyValue = Primitive | readonly Primitive[];

type PropertyRule =
  | { readonly kind: "enum"; readonly values: readonly Primitive[] }
  | {
      readonly kind: "enum-array";
      readonly values: readonly Primitive[];
      readonly minItems?: number;
      readonly maxItems?: number;
    }
  | {
      readonly kind: "integer";
      readonly minimum: number;
      readonly maximum: number;
    }
  | {
      readonly kind: "code";
      readonly pattern: RegExp;
      readonly maximumLength: number;
    };

type EventDefinition = {
  readonly trigger: string;
  readonly required: readonly string[];
  readonly properties: Readonly<Record<string, PropertyRule>>;
};

const enumRule = (values: readonly Primitive[]): PropertyRule => ({
  kind: "enum",
  values,
});

const enumArrayRule = (
  values: readonly Primitive[],
  maxItems = 8,
): PropertyRule => ({
  kind: "enum-array",
  values,
  minItems: 1,
  maxItems,
});

const stepRule: PropertyRule = {
  kind: "integer",
  minimum: 1,
  maximum: 8,
};

const safeAttributionRule: PropertyRule = {
  kind: "code",
  pattern: /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/,
  maximumLength: 100,
};

const fieldIds = [
  "F-101",
  "F-102",
  "F-103",
  "F-104",
  "F-105",
  "F-106",
  "F-107",
  "F-108",
  "F-109",
  "F-110",
  "F-111",
] as const;

export const ANALYTICS_EVENT_DEFINITIONS = {
  mb_landing_viewed: {
    trigger: "P-01 load",
    required: ["source_code", "device_class", "spec_version"],
    properties: {
      source_code: enumRule([
        "DIRECT",
        "CORPORATE_SITE",
        "CAMPAIGN",
        "REP_LINK",
        "POST_QUOTE_READY",
        "UNKNOWN",
      ]),
      device_class: enumRule(["small_mobile", "large_mobile", "tablet", "desktop"]),
      spec_version: enumRule([SPEC_VERSION]),
      referrer_class: enumRule([
        "direct",
        "medpro_owned",
        "search",
        "campaign",
        "other",
        "unknown",
      ]),
      utm_source: safeAttributionRule,
      utm_medium: safeAttributionRule,
      utm_campaign: safeAttributionRule,
      utm_content: safeAttributionRule,
    },
  },
  mb_primary_cta_clicked: {
    trigger: "Check CTA activation",
    required: ["location"],
    properties: {
      location: enumRule(["hero", "header", "result", "confirmation"]),
    },
  },
  mb_direct_help_clicked: {
    trigger: "Direct help activation",
    required: ["page_id"],
    properties: { page_id: enumRule(PAGE_IDS) },
  },
  mb_fit_started: {
    trigger: "First Q-01 view in a new tab session",
    required: [],
    properties: {},
  },
  mb_fit_question_viewed: {
    trigger: "Each guided step view",
    required: ["question_id", "step_number"],
    properties: {
      question_id: enumRule(QUESTION_IDS),
      step_number: stepRule,
    },
  },
  mb_fit_answer_selected: {
    trigger: "First valid answer for a question",
    required: ["question_id", "option_ids"],
    properties: {
      question_id: enumRule(QUESTION_IDS),
      option_ids: enumArrayRule(OPTION_IDS),
    },
  },
  mb_fit_answer_changed: {
    trigger: "A saved answer changes",
    required: ["question_id", "old_option_ids", "new_option_ids"],
    properties: {
      question_id: enumRule(QUESTION_IDS),
      old_option_ids: enumArrayRule(OPTION_IDS),
      new_option_ids: enumArrayRule(OPTION_IDS),
    },
  },
  mb_fit_back_used: {
    trigger: "Back action",
    required: ["from_question_id", "to_question_id"],
    properties: {
      from_question_id: enumRule(QUESTION_IDS),
      to_question_id: enumRule(QUESTION_IDS),
    },
  },
  mb_fit_resumed: {
    trigger: "Saved session continued",
    required: ["last_step"],
    properties: { last_step: stepRule },
  },
  mb_fit_started_over: {
    trigger: "Confirmed state clear",
    required: [],
    properties: {},
  },
  mb_fit_abandoned: {
    trigger: "Measurable tab-session end before a result",
    required: ["last_step"],
    properties: { last_step: stepRule },
  },
  mb_fit_result_viewed: {
    trigger: "Valid P-03 load",
    required: ["result_id", "rule_id", "reason_codes"],
    properties: {
      result_id: enumRule(RESULT_IDS.slice(0, 3)),
      rule_id: enumRule(RULE_IDS.filter((value) => value !== "DIRECT")),
      reason_codes: enumArrayRule(REASON_CODES, 10),
    },
  },
  mb_result_edit_answers: {
    trigger: "Edit answers action",
    required: ["target_question_id"],
    properties: { target_question_id: enumRule(QUESTION_IDS) },
  },
  mb_existing_support_clicked: {
    trigger: "Existing-customer support activation",
    required: ["source_page"],
    properties: { source_page: enumRule(PAGE_IDS) },
  },
  mb_intake_started: {
    trigger: "First P-04 field interaction",
    required: ["result_id", "direct_entry"],
    properties: {
      result_id: enumRule(RESULT_IDS),
      direct_entry: enumRule([true, false]),
    },
  },
  mb_intake_validation_failed: {
    trigger: "Submit blocked by validation",
    required: ["invalid_field_ids"],
    properties: { invalid_field_ids: enumArrayRule(fieldIds, fieldIds.length) },
  },
  mb_intake_submission_attempted: {
    trigger: "Valid submit activation",
    required: ["result_id", "demo_mode"],
    properties: {
      result_id: enumRule(RESULT_IDS),
      demo_mode: enumRule([true, false]),
    },
  },
  mb_intake_submission_failed: {
    trigger: "Network or server failure",
    required: ["error_category", "attempt_number"],
    properties: {
      error_category: enumRule([
        "offline",
        "network",
        "validation",
        "rate_limit",
        "server",
        "unknown",
      ]),
      attempt_number: {
        kind: "integer",
        minimum: 1,
        maximum: 10,
      },
    },
  },
  mb_intake_duplicate_detected: {
    trigger: "Duplicate response",
    required: ["result_id"],
    properties: { result_id: enumRule(RESULT_IDS) },
  },
  mb_intake_submission_succeeded: {
    trigger: "Pilot success response only",
    required: ["result_id", "handoff_type"],
    properties: {
      result_id: enumRule(RESULT_IDS),
      handoff_type: enumRule([
        "MAILBACK_REVIEW",
        "SERVICE_PATH_REVIEW",
        "HUMAN_REVIEW",
      ]),
    },
  },
  mb_demo_completed: {
    trigger: "Demo simulation success",
    required: ["result_id"],
    properties: { result_id: enumRule(RESULT_IDS) },
  },
  mb_confirmation_viewed: {
    trigger: "Valid P-05 load",
    required: ["mode", "result_id"],
    properties: {
      mode: enumRule(["DEMO", "PILOT", "DUPLICATE"]),
      result_id: enumRule(RESULT_IDS),
    },
  },
  mb_faq_expanded: {
    trigger: "FAQ disclosure opens",
    required: ["faq_id"],
    properties: {
      faq_id: enumRule(["FAQ-01", "FAQ-02", "FAQ-03", "FAQ-04", "FAQ-05"]),
    },
  },
} as const satisfies Record<AnalyticsEventName, EventDefinition>;

export type AnalyticsEvent = {
  readonly name: AnalyticsEventName;
  readonly properties: Readonly<Record<string, AnalyticsPropertyValue>>;
};

export type AnalyticsValidationResult =
  | { readonly ok: true; readonly event: AnalyticsEvent }
  | { readonly ok: false; readonly errors: readonly string[] };

const prohibitedKeyFragments = [
  "first_name",
  "last_name",
  "full_name",
  "email",
  "phone",
  "business_name",
  "organization",
  "zip",
  "postal",
  "request_note",
  "free_text",
  "consent",
  "patient",
  "medical_record",
  "prescription",
  "payment",
  "card",
  "raw_ip",
  "ip_address",
  "url",
  "href",
] as const;

const rawUrlPattern = /(?:https?:\/\/|www\.|mailto:|tel:)/i;
const likelyEmailPattern =
  /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
const likelyPhonePattern =
  /(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}/;

function validateRule(value: unknown, rule: PropertyRule): boolean {
  if (rule.kind === "enum") {
    return rule.values.some((candidate) => Object.is(candidate, value));
  }

  if (rule.kind === "enum-array") {
    if (!Array.isArray(value)) {
      return false;
    }
    const min = rule.minItems ?? 0;
    const max = rule.maxItems ?? Number.POSITIVE_INFINITY;
    return (
      value.length >= min &&
      value.length <= max &&
      new Set(value).size === value.length &&
      value.every((item) =>
        rule.values.some((candidate) => Object.is(candidate, item)),
      )
    );
  }

  if (rule.kind === "integer") {
    return (
      Number.isInteger(value) &&
      (value as number) >= rule.minimum &&
      (value as number) <= rule.maximum
    );
  }

  return (
    typeof value === "string" &&
    value.length <= rule.maximumLength &&
    rule.pattern.test(value)
  );
}

function hasProhibitedValue(value: unknown): boolean {
  const values = Array.isArray(value) ? value : [value];
  return values.some(
    (item) =>
      typeof item === "string" &&
      (rawUrlPattern.test(item) ||
        likelyEmailPattern.test(item) ||
        likelyPhonePattern.test(item)),
  );
}

export function validateAnalyticsEvent(input: unknown): AnalyticsValidationResult {
  const errors: string[] = [];

  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, errors: ["Analytics event must be an object."] };
  }

  const envelope = input as Record<string, unknown>;
  const unknownEnvelopeKeys = Object.keys(envelope).filter(
    (key) => key !== "name" && key !== "properties",
  );
  if (unknownEnvelopeKeys.length > 0) {
    errors.push(
      `Unknown analytics envelope fields: ${unknownEnvelopeKeys.join(", ")}.`,
    );
  }

  if (
    typeof envelope.name !== "string" ||
    !ANALYTICS_EVENT_NAMES.includes(envelope.name as AnalyticsEventName)
  ) {
    errors.push("Analytics event name is not allowlisted.");
    return { ok: false, errors };
  }

  const name = envelope.name as AnalyticsEventName;
  const definition = ANALYTICS_EVENT_DEFINITIONS[name];

  if (
    !envelope.properties ||
    typeof envelope.properties !== "object" ||
    Array.isArray(envelope.properties)
  ) {
    errors.push("Analytics properties must be a flat object.");
    return { ok: false, errors };
  }

  const properties = envelope.properties as Record<string, unknown>;

  for (const key of Object.keys(properties)) {
    const normalizedKey = key.toLowerCase();
    if (
      prohibitedKeyFragments.some((fragment) =>
        normalizedKey.includes(fragment),
      )
    ) {
      errors.push(`Prohibited analytics property: ${key}.`);
      continue;
    }
    if (!(key in definition.properties)) {
      errors.push(`Analytics property is not allowlisted for ${name}: ${key}.`);
      continue;
    }
    if (hasProhibitedValue(properties[key])) {
      errors.push(`Analytics property contains prohibited data: ${key}.`);
      continue;
    }
    const rule = definition.properties[key as keyof typeof definition.properties];
    if (!validateRule(properties[key], rule)) {
      errors.push(`Analytics property has an invalid value: ${key}.`);
    }
  }

  for (const requiredKey of definition.required) {
    if (!(requiredKey in properties)) {
      errors.push(`Missing required analytics property: ${requiredKey}.`);
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    event: {
      name,
      properties: properties as Record<string, AnalyticsPropertyValue>,
    },
  };
}

export function assertAnalyticsEvent(input: unknown): AnalyticsEvent {
  const result = validateAnalyticsEvent(input);
  if (!result.ok) {
    throw new AnalyticsContractError(result.errors);
  }
  return result.event;
}

export class AnalyticsContractError extends Error {
  readonly issues: readonly string[];

  constructor(issues: readonly string[]) {
    super(`Analytics event rejected (${issues.length} contract issue(s)).`);
    this.name = "AnalyticsContractError";
    this.issues = issues;
  }
}
