"use client";

import {
  CONFIRMATION_STATE_VERSION,
  EMPTY_INTAKE_VALUES,
  INTAKE_STATE_VERSION,
  STORAGE_KEYS,
  US_STATES,
  type ConfirmationState,
  type GuidedFitState,
  type IntakeState,
  type IntakeValues,
} from "./contracts";
import { parseGuidedFitState } from "./guided-state";

function parseStoredJson(key: string): unknown {
  const raw = sessionStorage.getItem(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

export function readGuidedFitState(): {
  state: GuidedFitState | null;
  invalid: boolean;
} {
  const raw = parseStoredJson(STORAGE_KEYS.fit);
  if (raw === null) return { state: null, invalid: false };
  const state = parseGuidedFitState(raw);
  return { state, invalid: !state };
}

export function writeFitEditState(state: GuidedFitState, step: number) {
  sessionStorage.removeItem(STORAGE_KEYS.intake);
  sessionStorage.removeItem(STORAGE_KEYS.confirmation);
  sessionStorage.removeItem(STORAGE_KEYS.notice);
  sessionStorage.setItem(
    STORAGE_KEYS.fit,
    JSON.stringify({
      ...state,
      status: "IN_PROGRESS",
      currentStep: step,
      result: null,
      editMode: true,
    }),
  );
}

export function writeNotice(message: string) {
  sessionStorage.setItem(STORAGE_KEYS.notice, message);
}

export function clearJourneyState(options?: { keepConfirmation?: boolean }) {
  sessionStorage.removeItem(STORAGE_KEYS.fit);
  sessionStorage.removeItem(STORAGE_KEYS.intake);
  sessionStorage.removeItem(STORAGE_KEYS.notice);
  if (!options?.keepConfirmation) {
    sessionStorage.removeItem(STORAGE_KEYS.confirmation);
  }
}

function isIntakeValues(value: unknown): value is IntakeValues {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  const stringKeys = [
    "first_name",
    "last_name",
    "email",
    "phone",
    "contact_preference",
    "business_name",
    "business_type",
    "service_state",
    "service_zip",
    "request_note",
  ];
  return (
    stringKeys.every((key) => typeof item[key] === "string") &&
    typeof item.contact_consent === "boolean"
  );
}

export function newSubmissionId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex
    .slice(6, 8)
    .join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10).join("")}`;
}

export function readOrCreateIntakeState(
  signature: string,
  prefilledState?: string,
): { state: IntakeState; restored: boolean; invalid: boolean } {
  const raw = parseStoredJson(STORAGE_KEYS.intake);
  if (raw && typeof raw === "object") {
    const item = raw as Record<string, unknown>;
    if (
      item.version === INTAKE_STATE_VERSION &&
      item.contextSignature === signature &&
      typeof item.submissionId === "string" &&
      item.submissionId.length >= 16 &&
      isIntakeValues(item.values) &&
      typeof item.failureCount === "number"
    ) {
      return {
        state: item as unknown as IntakeState,
        restored: true,
        invalid: false,
      };
    }
  }

  const invalid = raw !== null;
  if (invalid) sessionStorage.removeItem(STORAGE_KEYS.intake);
  const validPrefill = US_STATES.some(([code]) => code === prefilledState);
  const state: IntakeState = {
    version: INTAKE_STATE_VERSION,
    contextSignature: signature,
    submissionId: newSubmissionId(),
    values: {
      ...EMPTY_INTAKE_VALUES,
      service_state: validPrefill
        ? (prefilledState as IntakeValues["service_state"])
        : "",
    },
    failureCount: 0,
  };
  writeIntakeState(state);
  return { state, restored: false, invalid };
}

export function writeIntakeState(state: IntakeState) {
  sessionStorage.setItem(STORAGE_KEYS.intake, JSON.stringify(state));
}

export function writeConfirmationState(state: ConfirmationState) {
  sessionStorage.setItem(STORAGE_KEYS.confirmation, JSON.stringify(state));
}

export function readConfirmationState(): ConfirmationState | null {
  const raw = parseStoredJson(STORAGE_KEYS.confirmation);
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const demoReference =
    item.mode === "DEMO" &&
    typeof item.referenceId === "string" &&
    /^DEMO-[A-Z0-9]{6}$/.test(item.referenceId);
  const pilotReference =
    item.mode === "PILOT" &&
    typeof item.referenceId === "string" &&
    /^[A-Z0-9][A-Z0-9-]{5,63}$/i.test(item.referenceId);
  if (
    item.version !== CONFIRMATION_STATE_VERSION ||
    !["DEMO", "PILOT"].includes(item.mode as string) ||
    !["RECEIVED", "DUPLICATE"].includes(item.status as string) ||
    (!demoReference && !pilotReference) ||
    typeof item.receivedAt !== "string" ||
    Number.isNaN(Date.parse(item.receivedAt as string)) ||
    ![
      "RESULT-MAILBACK",
      "RESULT-OTHER",
      "RESULT-REVIEW",
      "DIRECT-REVIEW",
    ].includes(item.resultId as string)
  ) {
    return null;
  }
  return item as unknown as ConfirmationState;
}

export function completeSubmission(confirmation: ConfirmationState) {
  writeConfirmationState(confirmation);
  clearJourneyState({ keepConfirmation: true });
}
