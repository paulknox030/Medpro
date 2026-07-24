import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  FIT_STATE_VERSION,
  STORAGE_KEYS,
  type GuidedAnswers,
} from "../../app/mailback/_lib/contracts";
import {
  completeCheck,
  initialCheckState,
  readCheckState,
  writeCheckState,
} from "../../app/mailback/_lib/check-state";
import { parseGuidedFitState } from "../../app/mailback/_lib/guided-state";
import {
  clearJourneyState,
  writeFitEditState,
} from "../../app/mailback/_lib/storage";

class MemoryStorage {
  private readonly values = new Map<string, string>();

  get length() {
    return this.values.size;
  }

  clear() {
    this.values.clear();
  }

  getItem(key: string) {
    return this.values.get(key) ?? null;
  }

  key(index: number) {
    return [...this.values.keys()][index] ?? null;
  }

  removeItem(key: string) {
    this.values.delete(key);
  }

  setItem(key: string, value: string) {
    this.values.set(key, String(value));
  }
}

const answers: GuidedAnswers = {
  relationship_status: "NEW",
  waste_category: "SHARPS",
  special_handling_flags: ["NONE"],
  location_count_band: "ONE",
  need_pattern: "OCCASIONAL",
  service_preference: "RETURN_SHIPPING",
  urgency_band: "NO_DEADLINE",
  service_state: "IL",
};

describe("guided same-tab state integrity", () => {
  beforeEach(() => {
    vi.stubGlobal("sessionStorage", new MemoryStorage());
  });

  it("round-trips an exact in-progress step and answer set", () => {
    const state = {
      ...initialCheckState(),
      currentStep: 3,
      answers: {
        relationship_status: "NEW" as const,
        waste_category: "SHARPS" as const,
        special_handling_flags: ["NONE" as const],
      },
    };
    writeCheckState(state);
    expect(readCheckState()).toEqual({ status: "restored", state });
  });

  it("recovers malformed or unknown-enum storage without using it", () => {
    sessionStorage.setItem(
      STORAGE_KEYS.fit,
      JSON.stringify({
        version: FIT_STATE_VERSION,
        status: "IN_PROGRESS",
        currentStep: 2,
        answers: { relationship_status: "FABRICATED" },
        result: null,
        editMode: false,
      }),
    );
    sessionStorage.setItem(STORAGE_KEYS.intake, "sensitive-in-progress");
    const restored = readCheckState();
    expect(restored.status).toBe("invalid");
    expect(restored.state).toEqual(initialCheckState());
    expect(sessionStorage.getItem(STORAGE_KEYS.fit)).toBeNull();
    expect(sessionStorage.getItem(STORAGE_KEYS.intake)).toBeNull();
  });

  it("stores a complete result that the consumer revalidates", () => {
    const completed = completeCheck({
      version: FIT_STATE_VERSION,
      status: "IN_PROGRESS",
      currentStep: 8,
      answers,
      result: null,
      editMode: false,
    });
    expect(completed.result.ruleId).toBe("RULE-210");
    expect(parseGuidedFitState(completed)).toEqual(completed);
  });

  it("converts browser-back from a complete result into resumable answers without a result", () => {
    completeCheck({
      version: FIT_STATE_VERSION,
      status: "IN_PROGRESS",
      currentStep: 8,
      answers,
      result: null,
      editMode: false,
    });
    const restored = readCheckState();
    expect(restored).toMatchObject({
      status: "restored",
      state: {
        status: "IN_PROGRESS",
        currentStep: 8,
        answers,
        result: null,
        editMode: false,
      },
    });
    expect(
      JSON.parse(sessionStorage.getItem(STORAGE_KEYS.fit) ?? "{}").result,
    ).toBeNull();
  });

  it("edit clears the previous result and all downstream state before navigation", () => {
    const completed = completeCheck({
      version: FIT_STATE_VERSION,
      status: "IN_PROGRESS",
      currentStep: 8,
      answers,
      result: null,
      editMode: false,
    });
    sessionStorage.setItem(STORAGE_KEYS.intake, "intake");
    sessionStorage.setItem(STORAGE_KEYS.confirmation, "reference");
    sessionStorage.setItem(STORAGE_KEYS.notice, "notice");

    writeFitEditState(completed, 6);
    const stored = JSON.parse(
      sessionStorage.getItem(STORAGE_KEYS.fit) ?? "{}",
    );
    expect(stored).toMatchObject({
      status: "IN_PROGRESS",
      currentStep: 6,
      answers,
      result: null,
      editMode: true,
    });
    expect(sessionStorage.getItem(STORAGE_KEYS.intake)).toBeNull();
    expect(sessionStorage.getItem(STORAGE_KEYS.confirmation)).toBeNull();
    expect(sessionStorage.getItem(STORAGE_KEYS.notice)).toBeNull();
  });

  it("confirmed restart clears fit, contact, result/reference, and notice state", () => {
    Object.values(STORAGE_KEYS).forEach((key) =>
      sessionStorage.setItem(key, "synthetic"),
    );
    clearJourneyState();
    Object.values(STORAGE_KEYS).forEach((key) =>
      expect(sessionStorage.getItem(key)).toBeNull(),
    );
  });
});

