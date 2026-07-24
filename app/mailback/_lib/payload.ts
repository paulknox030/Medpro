import {
  COPY_VERSION,
  FIT_LOGIC_VERSION,
  SPEC_VERSION,
  US_STATES,
  type GuidedAnswers,
  type IntakePayload,
  type IntakeValues,
  type RequestContext,
  type SourceCode,
  type SubmissionMode,
} from "./contracts";
import { evaluateFit, isCompleteAnswers, isPartialAnswers } from "./fit-engine";
import { phoneDigits } from "./validation";

export function buildIntakePayload(input: {
  context: RequestContext;
  values: IntakeValues;
  submissionId: string;
  mode: SubmissionMode;
  now: string;
  locale: string;
  sourceCode?: SourceCode;
}): IntakePayload {
  const { context, values } = input;
  const phone = phoneDigits(values.phone);
  const fitCheck =
    context.kind === "guided"
      ? {
          completed: true as const,
          answers: context.fitState.answers,
          result_id: context.fitState.result.resultId,
          rule_id: context.fitState.result.ruleId,
          reason_codes: [...context.fitState.result.reasonCodes],
        }
      : {
          completed: false as const,
          answers: null,
          result_id: "DIRECT-REVIEW" as const,
          rule_id: null,
          reason_codes: [] as [],
        };

  return {
    meta: {
      submission_id: input.submissionId,
      submission_mode: input.mode,
      created_at: input.now,
      spec_version: SPEC_VERSION,
      fit_logic_version: FIT_LOGIC_VERSION,
      copy_version: COPY_VERSION,
      source_code: input.sourceCode ?? "UNKNOWN",
      locale: input.locale,
    },
    fitCheck,
    customer: {
      first_name: values.first_name.trim(),
      last_name: values.last_name.trim(),
      email: values.email.trim().toLowerCase(),
      phone: phone ? `+1${phone}` : null,
      business_name: values.business_name.trim(),
      business_type: values.business_type as Exclude<
        IntakeValues["business_type"],
        ""
      >,
      service_state: values.service_state as Exclude<
        IntakeValues["service_state"],
        ""
      >,
      service_zip: values.service_zip.trim(),
    },
    request: {
      handoff_type: context.handoffType,
      note: values.request_note.trim() || null,
      preferred_contact: values.contact_preference as Exclude<
        IntakeValues["contact_preference"],
        ""
      >,
    },
    consent: {
      contact_consent: true,
      consent_copy_version: COPY_VERSION,
      consented_at: input.now,
    },
  };
}

const topLevelKeys = ["meta", "fitCheck", "customer", "request", "consent"];
const metaKeys = [
  "submission_id",
  "submission_mode",
  "created_at",
  "spec_version",
  "fit_logic_version",
  "copy_version",
  "source_code",
  "locale",
];
const guidedFitKeys = [
  "completed",
  "answers",
  "result_id",
  "rule_id",
  "reason_codes",
];
const customerKeys = [
  "first_name",
  "last_name",
  "email",
  "phone",
  "business_name",
  "business_type",
  "service_state",
  "service_zip",
];
const requestKeys = [
  "handoff_type",
  "note",
  "preferred_contact",
];
const consentKeys = [
  "contact_consent",
  "consent_copy_version",
  "consented_at",
];

const sourceCodes = new Set([
  "DIRECT",
  "CORPORATE_SITE",
  "CAMPAIGN",
  "REP_LINK",
  "POST_QUOTE_READY",
  "UNKNOWN",
]);
const businessTypes = new Set([
  "DENTAL",
  "TATTOO_PIERCING",
  "MEDICAL_CLINIC",
  "MED_SPA",
  "PHARMACY_MEDICATION",
  "OTHER",
  "UNKNOWN",
]);
const stateCodes = new Set<string>(US_STATES.map(([code]) => code));
const handoffTypes = new Set([
  "MAILBACK_REVIEW",
  "SERVICE_PATH_REVIEW",
  "HUMAN_REVIEW",
]);
const contactPreferences = new Set(["EMAIL", "PHONE"]);
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function hasExactKeys(value: unknown, keys: string[]) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const actual = Object.keys(value).sort();
  const expected = [...keys].sort();
  return actual.length === expected.length &&
    actual.every((key, index) => key === expected[index]);
}

function validIsoDate(value: unknown) {
  return typeof value === "string" && !Number.isNaN(Date.parse(value));
}

function validTrimmedString(
  value: unknown,
  minimum: number,
  maximum: number,
) {
  return typeof value === "string" &&
    value === value.trim() &&
    value.length >= minimum &&
    value.length <= maximum;
}

function stringArraysEqual(left: unknown, right: readonly string[]) {
  return Array.isArray(left) &&
    left.length === right.length &&
    left.every((item, index) => item === right[index]);
}

export function isExactPayloadShape(value: unknown): value is IntakePayload {
  if (!hasExactKeys(value, topLevelKeys)) return false;
  const payload = value as Record<string, unknown>;
  const meta = payload.meta as Record<string, unknown> | undefined;
  const fit = payload.fitCheck as Record<string, unknown> | undefined;
  const customer = payload.customer as Record<string, unknown> | undefined;
  const request = payload.request as Record<string, unknown> | undefined;
  const consent = payload.consent as Record<string, unknown> | undefined;

  if (
    !hasExactKeys(meta, metaKeys) ||
    !uuidPattern.test(meta!.submission_id as string) ||
    !["DEMO", "PILOT"].includes(meta!.submission_mode as string) ||
    !validIsoDate(meta!.created_at) ||
    meta!.spec_version !== SPEC_VERSION ||
    meta!.fit_logic_version !== FIT_LOGIC_VERSION ||
    meta!.copy_version !== COPY_VERSION ||
    !sourceCodes.has(meta!.source_code as string) ||
    !validTrimmedString(meta!.locale, 2, 35)
  ) {
    return false;
  }

  if (!hasExactKeys(fit, guidedFitKeys)) return false;
  if (fit!.completed === false) {
    if (
      fit!.answers !== null ||
      fit!.result_id !== "DIRECT-REVIEW" ||
      fit!.rule_id !== null ||
      !stringArraysEqual(fit!.reason_codes, [])
    ) {
      return false;
    }
  } else if (fit!.completed === true) {
    if (
      !isPartialAnswers(fit!.answers) ||
      !isCompleteAnswers(fit!.answers)
    ) {
      return false;
    }
    const decision = evaluateFit(fit!.answers);
    if (
      decision.resultId === "EXIT-EXISTING-SUPPORT" ||
      fit!.result_id !== decision.resultId ||
      fit!.rule_id !== decision.ruleId ||
      !stringArraysEqual(fit!.reason_codes, decision.reasonCodes)
    ) {
      return false;
    }
  } else {
    return false;
  }

  const phone = customer?.phone;
  if (
    !hasExactKeys(customer, customerKeys) ||
    !validTrimmedString(customer!.first_name, 1, 50) ||
    !validTrimmedString(customer!.last_name, 1, 50) ||
    typeof customer!.email !== "string" ||
    customer!.email !== customer!.email.trim().toLowerCase() ||
    customer!.email.length > 254 ||
    !emailPattern.test(customer!.email) ||
    (phone !== null &&
      (typeof phone !== "string" || !/^\+1\d{10}$/.test(phone))) ||
    !validTrimmedString(customer!.business_name, 1, 120) ||
    !businessTypes.has(customer!.business_type as string) ||
    !stateCodes.has(customer!.service_state as string) ||
    typeof customer!.service_zip !== "string" ||
    !/^\d{5}$/.test(customer!.service_zip)
  ) {
    return false;
  }

  if (
    !hasExactKeys(request, requestKeys) ||
    !handoffTypes.has(request!.handoff_type as string) ||
    !contactPreferences.has(request!.preferred_contact as string) ||
    (request!.preferred_contact === "PHONE" && phone === null) ||
    (request!.note !== null &&
      !validTrimmedString(request!.note, 1, 500))
  ) {
    return false;
  }

  if (fit!.completed === false && request!.handoff_type !== "HUMAN_REVIEW") {
    return false;
  }
  if (fit!.completed === true) {
    const decision = evaluateFit(fit!.answers as GuidedAnswers);
    if (
      decision.resultId === "EXIT-EXISTING-SUPPORT" ||
      request!.handoff_type !== decision.requiredHandoffType
    ) {
      return false;
    }
  }

  return Boolean(
    hasExactKeys(consent, consentKeys) &&
      consent!.contact_consent === true &&
      consent!.consent_copy_version === COPY_VERSION &&
      validIsoDate(consent!.consented_at),
  );
}
