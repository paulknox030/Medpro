export type DemoScenario = "success" | "fail-once" | "duplicate";

export type PublicSubmissionConfig =
  | {
      mode: "demo";
      demoScenario: DemoScenario;
      contactUrl: string | null;
    }
  | {
      mode: "pilot";
      demoScenario: "success";
      contactUrl: string;
    }
  | {
      mode: "disabled";
      demoScenario: "success";
      contactUrl: string | null;
      missingConfiguration: string[];
    };

export type PilotConfig = {
  endpoint: string;
  owner: string;
  backup: string;
  retentionPolicyId: string;
};

export type EvaluatedSubmissionConfig = {
  publicConfig: PublicSubmissionConfig;
  pilotConfig: PilotConfig | null;
};

const validHttpsUrl = (value: string | undefined) => {
  if (!value) return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
};

export function evaluateSubmissionConfig(
  env: Record<string, string | undefined>,
): EvaluatedSubmissionConfig {
  const contactUrl = validHttpsUrl(env.CONTACT_URL) ? env.CONTACT_URL! : null;
  if (env.DEMO_MODE !== "false") {
    const demoScenario = ["success", "fail-once", "duplicate"].includes(
      env.DEMO_SUBMISSION_SCENARIO ?? "",
    )
      ? (env.DEMO_SUBMISSION_SCENARIO as DemoScenario)
      : "success";
    return {
      publicConfig: { mode: "demo", demoScenario, contactUrl },
      pilotConfig: null,
    };
  }

  const checks: Array<[string, boolean]> = [
    ["PILOT_ADAPTER_ENABLED", env.PILOT_ADAPTER_ENABLED === "true"],
    ["PILOT_APPROVED", env.PILOT_APPROVED === "true"],
    ["OPERATIONS_APPROVED", env.OPERATIONS_APPROVED === "true"],
    ["COMPLIANCE_APPROVED", env.COMPLIANCE_APPROVED === "true"],
    ["INTAKE_ENDPOINT", validHttpsUrl(env.INTAKE_ENDPOINT)],
    ["INTAKE_OWNER", Boolean(env.INTAKE_OWNER?.trim())],
    ["INTAKE_BACKUP", Boolean(env.INTAKE_BACKUP?.trim())],
    ["RETENTION_POLICY_ID", Boolean(env.RETENTION_POLICY_ID?.trim())],
    ["SUPPORT_URL", validHttpsUrl(env.SUPPORT_URL)],
    ["CONTACT_URL", validHttpsUrl(env.CONTACT_URL)],
    ["CORPORATE_URL", validHttpsUrl(env.CORPORATE_URL)],
  ];
  const missingConfiguration = checks
    .filter(([, valid]) => !valid)
    .map(([name]) => name);
  if (missingConfiguration.length > 0) {
    return {
      publicConfig: {
        mode: "disabled",
        demoScenario: "success",
        contactUrl,
        missingConfiguration,
      },
      pilotConfig: null,
    };
  }

  return {
    publicConfig: {
      mode: "pilot",
      demoScenario: "success",
      contactUrl: env.CONTACT_URL!,
    },
    pilotConfig: {
      endpoint: env.INTAKE_ENDPOINT!,
      owner: env.INTAKE_OWNER!,
      backup: env.INTAKE_BACKUP!,
      retentionPolicyId: env.RETENTION_POLICY_ID!,
    },
  };
}

export function getSubmissionConfig() {
  return evaluateSubmissionConfig(process.env);
}
