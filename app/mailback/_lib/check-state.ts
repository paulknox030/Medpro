"use client";

import {
  FIT_STATE_VERSION,
  STORAGE_KEYS,
  type GuidedCheckState,
  type GuidedFitState,
  type PartialGuidedAnswers,
} from "./contracts";
import {
  evaluateFit,
  firstIncompleteStep,
  isCompleteAnswers,
  isPartialAnswers,
} from "./fit-engine";
import { parseGuidedFitState } from "./guided-state";
import { clearJourneyState } from "./storage";

export const INVALID_SAVED_STATE =
  "We could not restore the saved answers. Start the check again.";
export const RESTORED_STATE =
  "We restored your answers from this browser tab.";

export function initialCheckState(): GuidedCheckState {
  return {
    version: FIT_STATE_VERSION,
    status: "IN_PROGRESS",
    currentStep: 1,
    answers: {},
    result: null,
    editMode: false,
  };
}

function parseProgressState(value: unknown): GuidedCheckState | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const state = value as Record<string, unknown>;
  if (
    state.version !== FIT_STATE_VERSION ||
    state.status !== "IN_PROGRESS" ||
    !Number.isInteger(state.currentStep) ||
    (state.currentStep as number) < 1 ||
    (state.currentStep as number) > 8 ||
    !isPartialAnswers(state.answers) ||
    state.result !== null ||
    typeof state.editMode !== "boolean"
  ) {
    return null;
  }
  return state as unknown as GuidedCheckState;
}

export type CheckRestore =
  | { status: "empty"; state: GuidedCheckState }
  | { status: "restored"; state: GuidedCheckState }
  | { status: "invalid"; state: GuidedCheckState };

export function readCheckState(): CheckRestore {
  const raw = sessionStorage.getItem(STORAGE_KEYS.fit);
  if (!raw) return { status: "empty", state: initialCheckState() };

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    clearJourneyState();
    return { status: "invalid", state: initialCheckState() };
  }

  const progress = parseProgressState(parsed);
  if (progress) return { status: "restored", state: progress };

  const completed = parseGuidedFitState(parsed);
  if (completed) {
    const restored: GuidedCheckState = {
      version: FIT_STATE_VERSION,
      status: "IN_PROGRESS",
      currentStep: completed.currentStep,
      answers: completed.answers,
      result: null,
      editMode: false,
    };
    writeCheckState(restored);
    return { status: "restored", state: restored };
  }

  clearJourneyState();
  return { status: "invalid", state: initialCheckState() };
}

export function writeCheckState(state: GuidedCheckState) {
  sessionStorage.setItem(STORAGE_KEYS.fit, JSON.stringify(state));
}

export function invalidateDownstreamState() {
  sessionStorage.removeItem(STORAGE_KEYS.intake);
  sessionStorage.removeItem(STORAGE_KEYS.confirmation);
  sessionStorage.removeItem(STORAGE_KEYS.notice);
}

export function completeCheck(
  state: GuidedCheckState,
): GuidedFitState {
  if (!isCompleteAnswers(state.answers)) {
    throw new Error("Cannot complete a fit check with invalid answers.");
  }
  const result = evaluateFit(state.answers);
  if (result.resultId === "EXIT-EXISTING-SUPPORT") {
    throw new Error("Existing customers do not receive a fit result.");
  }
  const completed: GuidedFitState = {
    version: FIT_STATE_VERSION,
    status: "COMPLETE",
    currentStep: state.currentStep,
    answers: state.answers,
    result,
  };
  sessionStorage.setItem(STORAGE_KEYS.fit, JSON.stringify(completed));
  return completed;
}

export function earliestRequiredStep(answers: PartialGuidedAnswers) {
  return firstIncompleteStep(answers);
}

