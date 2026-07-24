import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  REQUIRED_OPEN_DECISIONS,
  REQUIRED_STOP_CONDITION_IDS,
  evaluatePilotReadiness,
  evaluateRuntimeMode,
  type PilotReadinessRecord,
} from "../../lib/pilot/readiness";
import {
  mergeSafetyEnvironment,
  parseSafetyEnvironment,
} from "../../lib/pilot/config-env";

function approvedDecision() {
  return {
    status: "approved" as const,
    namedApprovers: ["Named approver"],
    evidenceRef: "EVIDENCE-001",
    approvedAt: "2026-07-23",
  };
}

function readyRecord(): PilotReadinessRecord {
  return {
    recordVersion: "MB-PILOT-READINESS-001",
    specVersion: "MB-BUILD-001",
    fitLogicVersion: "MB-FIT-001",
    copyVersion: "MB-COPY-001",
    intake: {
      endpointUrl: "https://intake.medprodisposal.com/mailback",
      endpointTestReference: "TEST-INTAKE-001",
      notificationDestination: "Mailback intake queue",
      notificationTestReference: "TEST-NOTIFY-001",
      owner: "Primary Owner",
      backupOwner: "Backup Owner",
      escalationPath: "ESCALATION-RUNBOOK-001",
    },
    destinations: {
      supportUrl: "https://www.medprodisposal.com/support",
      contactUrl: "https://www.medprodisposal.com/contact",
      corporateUrl: "https://www.medprodisposal.com",
      verifiedAt: "2026-07-23",
      verificationEvidenceRef: "URL-CHECK-001",
    },
    policies: {
      consentApprovalRef: "CONSENT-APPROVAL-001",
      privacyPolicyRef: "PRIVACY-POLICY-001",
      retentionPolicyRef: "RETENTION-POLICY-001",
      deletionPolicyRef: "DELETION-POLICY-001",
      incidentResponsePolicyRef: "INCIDENT-RUNBOOK-001",
    },
    measurement: {
      dashboardUrl: "https://analytics.medprodisposal.com/mailback-pilot",
      dashboardTestReference: "DASHBOARD-TEST-001",
      rowLevelPiiDisabled: true,
      analyticsTransportApproved: true,
    },
    pilot: {
      cohortDefinition: "Authorized bounded prospect cohort",
      participantCap: 25,
      duration: "Fourteen calendar days",
      stopOwner: "Pilot Stop Owner",
      stopConditions: REQUIRED_STOP_CONDITION_IDS.map((id) => ({
        id,
        owner: "Incident Owner",
        action: `Suspend pilot for ${id}`,
      })),
    },
    decisions: Object.fromEntries(
      REQUIRED_OPEN_DECISIONS.map((id) => [id, approvedDecision()]),
    ),
  };
}

describe("pilot readiness record", () => {
  it("fails the committed open baseline closed", () => {
    const record = JSON.parse(
      readFileSync(resolve("config/pilot-readiness.json"), "utf8"),
    ) as PilotReadinessRecord;
    const result = evaluatePilotReadiness(record);
    expect(result.ready).toBe(false);
    expect(result.failures.length).toBeGreaterThan(20);
  });

  it("passes only a complete approved record", () => {
    expect(evaluatePilotReadiness(readyRecord())).toEqual({
      ready: true,
      failures: [],
    });
  });

  it.each(REQUIRED_OPEN_DECISIONS)(
    "fails if decision %s is not approved",
    (decisionId) => {
      const record = structuredClone(readyRecord());
      record.decisions![decisionId] = {
        ...approvedDecision(),
        status: "open",
      };
      const result = evaluatePilotReadiness(record);
      expect(result.ready).toBe(false);
      expect(result.failures.join(" ")).toContain(decisionId);
    },
  );

  it.each(REQUIRED_STOP_CONDITION_IDS)(
    "fails if stop condition %s lacks an owner",
    (conditionId) => {
      const record = structuredClone(readyRecord());
      const condition = record.pilot!.stopConditions!.find(
        (item) => item.id === conditionId,
      )!;
      (condition as { owner?: string }).owner = "";
      const result = evaluatePilotReadiness(record);
      expect(result.ready).toBe(false);
      expect(result.failures.join(" ")).toContain(conditionId);
    },
  );

  it("rejects unsafe, credential-bearing, query-bearing, and placeholder endpoints", () => {
    for (const endpointUrl of [
      "http://intake.medprodisposal.com/mailback",
      "https://user:secret@intake.medprodisposal.com/mailback",
      "https://intake.medprodisposal.com/mailback?token=secret",
      "https://example.test/intake",
      "https://localhost/intake",
    ]) {
      const record = structuredClone(readyRecord());
      (record.intake as { endpointUrl?: string }).endpointUrl = endpointUrl;
      expect(evaluatePilotReadiness(record).ready, endpointUrl).toBe(false);
    }
  });
});

describe("runtime mode gate", () => {
  it("defaults to an isolated demo", () => {
    expect(evaluateRuntimeMode({})).toEqual({
      mode: "DEMO",
      ready: true,
      failures: [],
    });
  });

  it("blocks analytics or an intake endpoint in demo mode", () => {
    expect(
      evaluateRuntimeMode({
        DEMO_MODE: "true",
        ANALYTICS_ENABLED: "true",
        INTAKE_ENDPOINT: "https://intake.medprodisposal.com/mailback",
      }).ready,
    ).toBe(false);
  });

  it("rejects ambiguous boolean values", () => {
    expect(evaluateRuntimeMode({ DEMO_MODE: "1" }).ready).toBe(false);
    expect(evaluateRuntimeMode({ DEMO_MODE: "FALSE" }).ready).toBe(false);
  });

  it("blocks pilot mode without a readiness record", () => {
    const result = evaluateRuntimeMode({ DEMO_MODE: "false" });
    expect(result.mode).toBe("PILOT");
    expect(result.ready).toBe(false);
  });

  it("passes pilot mode only when environment and approved record exactly match", () => {
    const record = readyRecord();
    const result = evaluateRuntimeMode(
      {
        DEMO_MODE: "false",
        ANALYTICS_ENABLED: "true",
        INTAKE_ENDPOINT: record.intake!.endpointUrl,
        SUPPORT_URL: record.destinations!.supportUrl,
        CONTACT_URL: record.destinations!.contactUrl,
        CORPORATE_URL: record.destinations!.corporateUrl,
      },
      record,
    );
    expect(result).toEqual({ mode: "PILOT", ready: true, failures: [] });
  });
});

describe("Next-style safety environment loading", () => {
  it("reads only safety keys without returning unrelated secrets", () => {
    const parsed = parseSafetyEnvironment(`
      OPENAI_API_KEY=must-not-be-returned
      DEMO_MODE="false"
      ANALYTICS_ENABLED=true # approved only after readiness
      INTAKE_ENDPOINT='https://intake.medprodisposal.com/mailback'
    `);
    expect(parsed).toEqual({
      DEMO_MODE: "false",
      ANALYTICS_ENABLED: "true",
      INTAKE_ENDPOINT: "https://intake.medprodisposal.com/mailback",
    });
    expect(parsed).not.toHaveProperty("OPENAI_API_KEY");
  });

  it("preserves process precedence and then highest-priority file value", () => {
    expect(
      mergeSafetyEnvironment(
        { DEMO_MODE: "true" },
        [
          { DEMO_MODE: "false", SUPPORT_URL: "https://high.test" },
          {
            SUPPORT_URL: "https://low.test",
            CONTACT_URL: "https://contact.test",
          },
        ],
      ),
    ).toMatchObject({
      DEMO_MODE: "true",
      SUPPORT_URL: "https://high.test",
      CONTACT_URL: "https://contact.test",
    });
  });
});
