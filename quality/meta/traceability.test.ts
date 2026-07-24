import { describe, expect, it } from "vitest";
import { ACCEPTANCE_TESTS } from "../acceptance/manifest";
import { OWNED_BACKLOG_IDS, TRACEABILITY } from "../traceability";

describe("acceptance and requirements traceability", () => {
  it("maps AT-001 through AT-028 exactly once", () => {
    const expected = Array.from(
      { length: 28 },
      (_, index) => `AT-${String(index + 1).padStart(3, "0")}`,
    );
    const actual = ACCEPTANCE_TESTS.map((test) => test.id);
    expect(actual).toEqual(expected);
    expect(new Set(actual).size).toBe(28);
  });

  it("gives every acceptance test executable evidence", () => {
    for (const test of ACCEPTANCE_TESTS) {
      expect(test.requirement.length, test.id).toBeGreaterThan(20);
      expect(test.automatedEvidence.length, test.id).toBeGreaterThan(0);
      for (const evidence of test.automatedEvidence) {
        expect(evidence, test.id).not.toMatch(/\b(?:todo|tbd)\b/i);
      }
    }
  });

  it("maps owned backlog B-021 through B-030 to a traceability record", () => {
    const verificationText = TRACEABILITY.flatMap((record) => [
      record.requirementId,
      record.specification,
      ...record.verification,
    ]).join(" ");
    for (const backlogId of OWNED_BACKLOG_IDS) {
      expect(verificationText, backlogId).toContain(backlogId);
    }
  });

  it("maps Sections 13 through 18 and 20 through 22", () => {
    const ids = TRACEABILITY.map((record) => record.requirementId).join(" ");
    for (const section of [13, 14, 15, 16, 17, 18, 20, 21, 22]) {
      expect(ids).toContain(`SEC-${section}`);
    }
  });
});
