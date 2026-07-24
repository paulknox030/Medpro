"use client";

import type { DemoScenario, PublicSubmissionConfig } from "./config";
import type {
  IntakePayload,
  SubmissionResponse,
} from "./contracts";

export class SubmissionFailure extends Error {
  constructor(
    public readonly code:
      | "OFFLINE"
      | "NETWORK"
      | "CONFIGURATION"
      | "VALIDATION",
  ) {
    super(code);
  }
}

export type SubmissionAdapter = {
  submit(payload: IntakePayload): Promise<SubmissionResponse>;
};

function demoReference(submissionId: string) {
  let hash = 2166136261;
  for (const character of submissionId) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return `DEMO-${Math.abs(hash).toString(36).toUpperCase().padStart(6, "0").slice(0, 6)}`;
}

export function createDemoAdapter(
  scenario: DemoScenario,
  failureCount: number,
): SubmissionAdapter {
  return {
    async submit(payload) {
      if (!navigator.onLine) throw new SubmissionFailure("OFFLINE");
      if (scenario === "fail-once" && failureCount === 0) {
        throw new SubmissionFailure("NETWORK");
      }
      const referenceId = demoReference(payload.meta.submission_id);
      return {
        status: scenario === "duplicate" ? "DUPLICATE" : "RECEIVED",
        referenceId,
        receivedAt: payload.meta.created_at,
      };
    },
  };
}

export function createPilotAdapter(): SubmissionAdapter {
  return {
    async submit(payload) {
      if (!navigator.onLine) throw new SubmissionFailure("OFFLINE");
      const response = await fetch("/api/mailback/intake", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Idempotency-Key": payload.meta.submission_id,
        },
        body: JSON.stringify(payload),
      });
      const body = (await response.json().catch(() => null)) as
        | SubmissionResponse
        | null;
      if (
        !response.ok ||
        !body ||
        !["RECEIVED", "DUPLICATE"].includes(body.status) ||
        typeof body.referenceId !== "string" ||
        typeof body.receivedAt !== "string"
      ) {
        throw new SubmissionFailure(
          response.status === 400 ? "VALIDATION" : "NETWORK",
        );
      }
      return body;
    },
  };
}

export function createSubmissionAdapter(
  config: PublicSubmissionConfig,
  failureCount: number,
): SubmissionAdapter {
  if (config.mode === "demo") {
    return createDemoAdapter(config.demoScenario, failureCount);
  }
  if (config.mode === "pilot") return createPilotAdapter();
  return {
    async submit() {
      throw new SubmissionFailure("CONFIGURATION");
    },
  };
}
