export const REQUIRED_OPEN_DECISIONS = [
  "O-01",
  "O-02",
  "O-03",
  "O-04",
  "O-05",
  "O-06",
  "O-07",
  "O-08",
  "O-09",
] as const;

export const REQUIRED_STOP_CONDITION_IDS = [
  "SAFETY_CRITICAL_MISROUTE",
  "UNSUPPORTED_CLAIM",
  "PII_LEAK",
  "DEAD_INTAKE_QUEUE",
  "OPERATIONAL_OVERLOAD",
] as const;

export type OpenDecisionId = (typeof REQUIRED_OPEN_DECISIONS)[number];
export type StopConditionId = (typeof REQUIRED_STOP_CONDITION_IDS)[number];

export type ApprovalEvidence = {
  readonly status?: "open" | "approved";
  readonly namedApprovers?: readonly string[];
  readonly evidenceRef?: string;
  readonly approvedAt?: string;
};

export type PilotReadinessRecord = {
  readonly recordVersion?: string;
  readonly specVersion?: string;
  readonly fitLogicVersion?: string;
  readonly copyVersion?: string;
  readonly intake?: {
    readonly endpointUrl?: string;
    readonly endpointTestReference?: string;
    readonly notificationDestination?: string;
    readonly notificationTestReference?: string;
    readonly owner?: string;
    readonly backupOwner?: string;
    readonly escalationPath?: string;
  };
  readonly destinations?: {
    readonly supportUrl?: string;
    readonly contactUrl?: string;
    readonly corporateUrl?: string;
    readonly verifiedAt?: string;
    readonly verificationEvidenceRef?: string;
  };
  readonly policies?: {
    readonly consentApprovalRef?: string;
    readonly privacyPolicyRef?: string;
    readonly retentionPolicyRef?: string;
    readonly deletionPolicyRef?: string;
    readonly incidentResponsePolicyRef?: string;
  };
  readonly measurement?: {
    readonly dashboardUrl?: string;
    readonly dashboardTestReference?: string;
    readonly rowLevelPiiDisabled?: boolean;
    readonly analyticsTransportApproved?: boolean;
  };
  readonly pilot?: {
    readonly cohortDefinition?: string;
    readonly participantCap?: number;
    readonly duration?: string;
    readonly stopOwner?: string;
    readonly stopConditions?: readonly {
      readonly id?: StopConditionId;
      readonly owner?: string;
      readonly action?: string;
    }[];
  };
  readonly decisions?: Partial<Record<OpenDecisionId, ApprovalEvidence>>;
};

export type PilotReadinessResult = {
  readonly ready: boolean;
  readonly failures: readonly string[];
};

const placeholderPattern =
  /(?:^|[\s._-])(todo|tbd|unknown|placeholder|example|replace-me|unset)(?:$|[\s._-])/i;

function isNamed(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.trim().length >= 2 &&
    !placeholderPattern.test(value.trim())
  );
}

function isEvidenceRef(value: unknown): value is string {
  return isNamed(value) && value.trim().length >= 4;
}

function isIsoDate(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{3})?)?Z)?$/.test(value) &&
    !Number.isNaN(Date.parse(value))
  );
}

function isApprovedHttpsUrl(value: unknown): value is string {
  if (typeof value !== "string") {
    return false;
  }
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.username === "" &&
      url.password === "" &&
      url.search === "" &&
      url.hash === "" &&
      !["localhost", "127.0.0.1", "::1"].includes(url.hostname) &&
      !/(?:^|\.)example\.(?:com|org|net|test)$/i.test(url.hostname)
    );
  } catch {
    return false;
  }
}

function addFailure(
  failures: string[],
  condition: boolean,
  message: string,
): void {
  if (!condition) {
    failures.push(message);
  }
}

export function evaluatePilotReadiness(
  record: PilotReadinessRecord,
): PilotReadinessResult {
  const failures: string[] = [];

  addFailure(
    failures,
    record.recordVersion === "MB-PILOT-READINESS-001",
    "recordVersion must be MB-PILOT-READINESS-001.",
  );
  addFailure(
    failures,
    record.specVersion === "MB-BUILD-001",
    "specVersion must be MB-BUILD-001.",
  );
  addFailure(
    failures,
    record.fitLogicVersion === "MB-FIT-001",
    "fitLogicVersion must be MB-FIT-001.",
  );
  addFailure(
    failures,
    record.copyVersion === "MB-COPY-001",
    "copyVersion must be MB-COPY-001.",
  );

  addFailure(
    failures,
    isApprovedHttpsUrl(record.intake?.endpointUrl),
    "A verified HTTPS intake endpoint is required.",
  );
  addFailure(
    failures,
    isEvidenceRef(record.intake?.endpointTestReference),
    "A successful endpoint test reference is required.",
  );
  addFailure(
    failures,
    isNamed(record.intake?.notificationDestination),
    "An approved internal notification destination is required.",
  );
  addFailure(
    failures,
    isEvidenceRef(record.intake?.notificationTestReference),
    "A successful notification test reference is required.",
  );
  addFailure(
    failures,
    isNamed(record.intake?.owner),
    "A named intake owner is required.",
  );
  addFailure(
    failures,
    isNamed(record.intake?.backupOwner),
    "A named backup intake owner is required.",
  );
  addFailure(
    failures,
    isNamed(record.intake?.escalationPath),
    "A documented intake escalation path is required.",
  );

  addFailure(
    failures,
    isApprovedHttpsUrl(record.destinations?.supportUrl),
    "A verified HTTPS support destination is required.",
  );
  addFailure(
    failures,
    isApprovedHttpsUrl(record.destinations?.contactUrl),
    "A verified HTTPS contact destination is required.",
  );
  addFailure(
    failures,
    isApprovedHttpsUrl(record.destinations?.corporateUrl),
    "A verified HTTPS corporate destination is required.",
  );
  addFailure(
    failures,
    isIsoDate(record.destinations?.verifiedAt),
    "Destination verification date is required.",
  );
  addFailure(
    failures,
    isEvidenceRef(record.destinations?.verificationEvidenceRef),
    "Destination click-through evidence is required.",
  );

  const requiredPolicies: Array<[keyof NonNullable<PilotReadinessRecord["policies"]>, string]> =
    [
      ["consentApprovalRef", "Approved consent wording is required."],
      ["privacyPolicyRef", "An approved privacy policy is required."],
      ["retentionPolicyRef", "An approved retention policy is required."],
      ["deletionPolicyRef", "An approved deletion policy is required."],
      [
        "incidentResponsePolicyRef",
        "An approved incident/stop-response policy is required.",
      ],
    ];
  for (const [key, message] of requiredPolicies) {
    addFailure(failures, isEvidenceRef(record.policies?.[key]), message);
  }

  addFailure(
    failures,
    isApprovedHttpsUrl(record.measurement?.dashboardUrl),
    "A working HTTPS pilot dashboard is required.",
  );
  addFailure(
    failures,
    isEvidenceRef(record.measurement?.dashboardTestReference),
    "Pilot dashboard verification evidence is required.",
  );
  addFailure(
    failures,
    record.measurement?.rowLevelPiiDisabled === true,
    "The pilot dashboard must explicitly disable row-level PII.",
  );
  addFailure(
    failures,
    record.measurement?.analyticsTransportApproved === true,
    "The pilot analytics transport must be explicitly approved.",
  );

  addFailure(
    failures,
    isNamed(record.pilot?.cohortDefinition),
    "A bounded pilot cohort is required.",
  );
  addFailure(
    failures,
    Number.isInteger(record.pilot?.participantCap) &&
      (record.pilot?.participantCap ?? 0) > 0,
    "A positive pilot participant cap is required.",
  );
  addFailure(
    failures,
    isNamed(record.pilot?.duration),
    "A pilot duration is required.",
  );
  addFailure(
    failures,
    isNamed(record.pilot?.stopOwner),
    "A named pilot stop owner is required.",
  );

  const stopConditions = record.pilot?.stopConditions ?? [];
  for (const requiredId of REQUIRED_STOP_CONDITION_IDS) {
    const condition = stopConditions.find((item) => item.id === requiredId);
    addFailure(
      failures,
      Boolean(
        condition &&
          isNamed(condition.owner) &&
          isNamed(condition.action),
      ),
      `Stop condition ${requiredId} requires a named owner and action.`,
    );
  }

  for (const decisionId of REQUIRED_OPEN_DECISIONS) {
    const decision = record.decisions?.[decisionId];
    addFailure(
      failures,
      Boolean(
        decision?.status === "approved" &&
          decision.namedApprovers &&
          decision.namedApprovers.length > 0 &&
          decision.namedApprovers.every(isNamed) &&
          isEvidenceRef(decision.evidenceRef) &&
          isIsoDate(decision.approvedAt),
      ),
      `${decisionId} must be approved with named approver(s), evidence, and date.`,
    );
  }

  return { ready: failures.length === 0, failures };
}

export type RuntimeModeResult = {
  readonly mode: "DEMO" | "PILOT";
  readonly ready: boolean;
  readonly failures: readonly string[];
};

function parseStrictBoolean(
  value: string | undefined,
  defaultValue: boolean,
  name: string,
): { value: boolean; error?: string } {
  if (value === undefined || value.trim() === "") {
    return { value: defaultValue };
  }
  if (value === "true") {
    return { value: true };
  }
  if (value === "false") {
    return { value: false };
  }
  return {
    value: defaultValue,
    error: `${name} must be exactly "true" or "false".`,
  };
}

export function evaluateRuntimeMode(
  env: Readonly<Record<string, string | undefined>>,
  record?: PilotReadinessRecord,
): RuntimeModeResult {
  const demoMode = parseStrictBoolean(env.DEMO_MODE, true, "DEMO_MODE");
  const analyticsEnabled = parseStrictBoolean(
    env.ANALYTICS_ENABLED,
    false,
    "ANALYTICS_ENABLED",
  );
  const failures = [demoMode.error, analyticsEnabled.error].filter(
    (value): value is string => Boolean(value),
  );

  if (demoMode.value) {
    if (analyticsEnabled.value) {
      failures.push("ANALYTICS_ENABLED must remain false in demo mode.");
    }
    if (env.INTAKE_ENDPOINT?.trim()) {
      failures.push("INTAKE_ENDPOINT must remain empty in demo mode.");
    }
    return { mode: "DEMO", ready: failures.length === 0, failures };
  }

  if (!record) {
    failures.push("Pilot readiness record is missing.");
    return { mode: "PILOT", ready: false, failures };
  }

  const readiness = evaluatePilotReadiness(record);
  failures.push(...readiness.failures);

  if (env.INTAKE_ENDPOINT !== record.intake?.endpointUrl) {
    failures.push(
      "INTAKE_ENDPOINT must exactly match the approved readiness record.",
    );
  }
  if (env.SUPPORT_URL !== record.destinations?.supportUrl) {
    failures.push("SUPPORT_URL must exactly match the verified readiness record.");
  }
  if (env.CONTACT_URL !== record.destinations?.contactUrl) {
    failures.push("CONTACT_URL must exactly match the verified readiness record.");
  }
  if (env.CORPORATE_URL !== record.destinations?.corporateUrl) {
    failures.push(
      "CORPORATE_URL must exactly match the verified readiness record.",
    );
  }
  if (!analyticsEnabled.value) {
    failures.push("ANALYTICS_ENABLED must be explicitly true for a measured pilot.");
  }

  return { mode: "PILOT", ready: failures.length === 0, failures };
}
