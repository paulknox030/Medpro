import type { GuidedAnswers, ResultCategory } from "./contracts";
import { US_STATES } from "./contracts";

export const RESULT_COPY = {
  mailback: {
    heading: "Mailback may be worth exploring",
    body: "Your answers match the safest Mailback-oriented pattern supported in this prototype.",
    primary: "Send this to a Mailback specialist",
  },
  other: {
    heading: "Another service path may fit better",
    body: "You selected scheduled or on-site pickup. A MedPro specialist can confirm the right service model.",
    primary: "Request a service review",
  },
  review: {
    heading: "A specialist should review this",
    body: "One or more answers need human review before we can suggest a service path.",
    primary: "Send my answers for review",
  },
} as const satisfies Record<
  ResultCategory,
  { heading: string; body: string; primary: string }
>;

export const RESULT_LIMIT =
  "This result is general guidance based on your answers. A MedPro specialist must confirm availability, handling requirements, pricing, product details, and final service fit.";

export const REVIEW_REASON_COPY: Record<string, string> = {
  "REASON-UNSURE-CUSTOMER":
    "You are not sure whether you already have a Mailback account.",
  "REASON-WASTE-UNKNOWN": "The waste category is not clear.",
  "REASON-SPECIAL-HANDLING":
    "You selected material that may need special handling.",
  "REASON-MULTI-SITE": "More than one location needs service.",
  "REASON-FREQUENCY-UNKNOWN": "The service frequency is not clear.",
  "REASON-HIGH-THROUGHPUT":
    "You selected a large or high-throughput need.",
  "REASON-COMPARE": "You want help comparing Mailback with pickup.",
  "REASON-URGENT": "You selected an urgent need.",
  "REASON-GEOGRAPHY": "The service location needs confirmation.",
  "REASON-NO-APPROVED-RULE":
    "Your answers do not match an approved prototype rule.",
};

export const PICKUP_REASON =
  "You selected scheduled or on-site pickup.";

const stateLabels = Object.fromEntries(US_STATES) as Record<string, string>;

export const ANSWER_ROWS: Array<{
  key: keyof GuidedAnswers;
  label: string;
  step: number;
  format: (value: GuidedAnswers[keyof GuidedAnswers]) => string;
}> = [
  {
    key: "relationship_status",
    label: "Existing customer",
    step: 1,
    format: (value) =>
      ({ NEW: "No", EXISTING: "Yes", UNSURE: "I’m not sure" })[
        value as string
      ] ?? "",
  },
  {
    key: "waste_category",
    label: "Waste category",
    step: 2,
    format: (value) =>
      ({
        SHARPS: "Used sharps or needles",
        RMW: "Other regulated medical waste",
        MEDICATION: "Unused or expired medication",
        UNKNOWN: "I’m not sure",
      })[value as string] ?? "",
  },
  {
    key: "special_handling_flags",
    label: "Special handling",
    step: 3,
    format: (value) =>
      (value as string[])
        .map(
          (item) =>
            ({
              CONTROLLED: "Controlled substances or DEA-regulated medication",
              SPECIAL:
                "Chemotherapy, pathological, chemical, hazardous, or other special material",
              MIXED: "Mixed materials",
              NONE: "None of these",
              UNKNOWN: "I’m not sure",
            })[item] ?? "",
        )
        .join(", "),
  },
  {
    key: "location_count_band",
    label: "Locations",
    step: 4,
    format: (value) =>
      ({
        ONE: "One location",
        MULTIPLE: "More than one location",
        UNKNOWN: "I’m not sure",
      })[value as string] ?? "",
  },
  {
    key: "need_pattern",
    label: "Frequency and volume",
    step: 5,
    format: (value) =>
      ({
        OCCASIONAL: "One-time, occasional, or variable",
        REGULAR: "A similar amount on a regular schedule",
        HIGH: "Large or high-throughput",
        UNKNOWN: "I’m not sure",
      })[value as string] ?? "",
  },
  {
    key: "service_preference",
    label: "Service preference",
    step: 6,
    format: (value) =>
      ({
        RETURN_SHIPPING: "A kit I can return for processing",
        PICKUP: "Scheduled or on-site pickup",
        COMPARE: "Help comparing the two",
        UNKNOWN: "I’m not sure",
      })[value as string] ?? "",
  },
  {
    key: "urgency_band",
    label: "Urgency",
    step: 7,
    format: (value) =>
      ({
        NO_DEADLINE: "No immediate deadline",
        TWO_WEEKS: "Within two weeks",
        URGENT: "Urgent or within two business days",
        UNKNOWN: "I’m not sure",
      })[value as string] ?? "",
  },
  {
    key: "service_state",
    label: "Service location",
    step: 8,
    format: (value) =>
      stateLabels[value as string] ??
      ({ OUTSIDE_US: "Outside the United States", UNKNOWN: "I’m not sure" })[
        value as string
      ] ??
      "",
  },
];

export function requestHeading(category: ResultCategory | "direct") {
  return {
    mailback: "Send your Mailback request for review",
    other: "Request a service-path review",
    review: "Send your answers to a specialist",
    direct: "Tell us what you need help with",
  }[category];
}
