export type AcceptanceExecutionClass =
  | "isolated-automated"
  | "integration-automated"
  | "integration-automated-and-manual";

export type AcceptanceTestRecord = {
  readonly id: `AT-${string}`;
  readonly requirement: string;
  readonly executionClass: AcceptanceExecutionClass;
  readonly automatedEvidence: readonly string[];
  readonly manualEvidence?: readonly string[];
  readonly integrationDependency?: string;
};

export const ACCEPTANCE_TESTS: readonly AcceptanceTestRecord[] = [
  {
    id: "AT-001",
    requirement:
      "Landing CTAs and every utility link resolve to the Section 6 destination.",
    executionClass: "integration-automated",
    automatedEvidence: ["quality/e2e/routes-and-flow.spec.ts"],
    integrationDependency: "P-01 and verified external URL configuration",
  },
  {
    id: "AT-002",
    requirement:
      "Known, non-special, one-site, occasional return-shipping scenario returns RESULT-MAILBACK via RULE-210.",
    executionClass: "integration-automated",
    automatedEvidence: ["quality/e2e/decision-flows.spec.ts"],
    integrationDependency: "Q-01 through Q-08 and MB-FIT-001",
  },
  {
    id: "AT-003",
    requirement:
      "Pickup preference without an earlier trigger returns RESULT-OTHER via RULE-200.",
    executionClass: "integration-automated",
    automatedEvidence: ["quality/e2e/decision-flows.spec.ts"],
    integrationDependency: "Q-01 through Q-08 and MB-FIT-001",
  },
  {
    id: "AT-004",
    requirement:
      "Every special-handling selection has priority and returns RESULT-REVIEW.",
    executionClass: "integration-automated",
    automatedEvidence: ["quality/e2e/decision-flows.spec.ts"],
    integrationDependency: "Q-03 and MB-FIT-001",
  },
  {
    id: "AT-005",
    requirement:
      "Unknown category, multi-site, high-throughput, urgent, and uncertain geography each return the matching review reason.",
    executionClass: "integration-automated",
    automatedEvidence: ["quality/e2e/decision-flows.spec.ts"],
    integrationDependency: "Q-02/Q-04/Q-05/Q-07/Q-08 and result reasons",
  },
  {
    id: "AT-006",
    requirement:
      "Existing-customer bypass uses the verified support destination and new-need continuation has no stale state.",
    executionClass: "integration-automated",
    automatedEvidence: ["quality/e2e/routes-and-flow.spec.ts"],
    integrationDependency: "FLOW-04 and verified SUPPORT_URL",
  },
  {
    id: "AT-007",
    requirement:
      "Result route without valid answers redirects to the check with the exact alert.",
    executionClass: "integration-automated",
    automatedEvidence: ["quality/e2e/state-and-recovery.spec.ts"],
    integrationDependency: "P-02/P-03 invalid-state handling",
  },
  {
    id: "AT-008",
    requirement:
      "Editing an answer invalidates and recomputes the result without stale output.",
    executionClass: "integration-automated",
    automatedEvidence: ["quality/e2e/state-and-recovery.spec.ts"],
    integrationDependency: "FLOW-06",
  },
  {
    id: "AT-009",
    requirement:
      "Same-tab refresh offers resume and restores exact step and answers.",
    executionClass: "integration-automated",
    automatedEvidence: ["quality/e2e/state-and-recovery.spec.ts"],
    integrationDependency: "FLOW-07",
  },
  {
    id: "AT-010",
    requirement:
      "Confirmed start-over clears fit, contact, result, idempotency, and reference state; cancel preserves it.",
    executionClass: "integration-automated",
    automatedEvidence: ["quality/e2e/state-and-recovery.spec.ts"],
    integrationDependency: "FLOW-13",
  },
  {
    id: "AT-011",
    requirement:
      "Invalid submit focuses a linked error summary and preserves input.",
    executionClass: "integration-automated",
    automatedEvidence: ["quality/e2e/intake-and-network.spec.ts"],
    integrationDependency: "CMP-13 through CMP-15",
  },
  {
    id: "AT-012",
    requirement:
      "Phone is required only for phone preference.",
    executionClass: "integration-automated",
    automatedEvidence: ["quality/e2e/intake-and-network.spec.ts"],
    integrationDependency: "F-104/F-105 validation",
  },
  {
    id: "AT-013",
    requirement:
      "Demo rejects non-demo contact values, makes zero network submissions, and states nothing was submitted.",
    executionClass: "integration-automated",
    automatedEvidence: [
      "quality/unit/demo-network.test.ts",
      "quality/e2e/intake-and-network.spec.ts",
    ],
    integrationDependency: "FLOW-12 integrated submit action",
  },
  {
    id: "AT-014",
    requirement:
      "Pilot adapter sends the exact Section 11 payload and clears PII only after success.",
    executionClass: "integration-automated",
    automatedEvidence: ["quality/e2e/intake-and-network.spec.ts"],
    integrationDependency:
      "Injectable pilot adapter or authorized local mock; never a live destination",
  },
  {
    id: "AT-015",
    requirement:
      "Failure preserves fields and idempotency key; retry cannot create a duplicate.",
    executionClass: "integration-automated",
    automatedEvidence: ["quality/e2e/intake-and-network.spec.ts"],
    integrationDependency: "FLOW-10 response fixture integration",
  },
  {
    id: "AT-016",
    requirement:
      "Duplicate shows original reference and fires duplicate without a second success event.",
    executionClass: "integration-automated",
    automatedEvidence: ["quality/e2e/intake-and-network.spec.ts"],
    integrationDependency: "FLOW-11 response fixture and analytics test sink",
  },
  {
    id: "AT-017",
    requirement:
      "Every customer flow terminates at a defined customer and internal outcome.",
    executionClass: "integration-automated",
    automatedEvidence: ["quality/e2e/routes-and-flow.spec.ts"],
    integrationDependency: "All five routes and verified external destinations",
  },
  {
    id: "AT-018",
    requirement:
      "Analytics rejects PII, business identity, ZIP, free text, consent text, and raw URLs.",
    executionClass: "isolated-automated",
    automatedEvidence: ["quality/unit/analytics-contract.test.ts"],
  },
  {
    id: "AT-019",
    requirement:
      "Keyboard-only use completes every route, drawer, accordion, question, edit, form, error, and confirmation action.",
    executionClass: "integration-automated-and-manual",
    automatedEvidence: ["quality/e2e/accessibility.spec.ts"],
    manualEvidence: ["quality/manual/accessibility-verification.md#keyboard"],
    integrationDependency: "All integrated interactive surfaces",
  },
  {
    id: "AT-020",
    requirement:
      "Step changes, errors, result, and confirmation are announced exactly once.",
    executionClass: "integration-automated-and-manual",
    automatedEvidence: ["quality/e2e/accessibility.spec.ts"],
    manualEvidence: [
      "quality/manual/accessibility-verification.md#screen-readers-and-announcements",
    ],
    integrationDependency: "Integrated live regions and focus management",
  },
  {
    id: "AT-021",
    requirement:
      "No horizontal page scroll at 320 CSS px or 400% zoom and all required reflow rules pass.",
    executionClass: "integration-automated-and-manual",
    automatedEvidence: ["quality/e2e/responsive.spec.ts"],
    manualEvidence: ["quality/manual/accessibility-verification.md#zoom-and-reflow"],
    integrationDependency: "All five integrated routes",
  },
  {
    id: "AT-022",
    requirement:
      "All interactive targets are at least 44 by 44 CSS px and visibly focused.",
    executionClass: "integration-automated-and-manual",
    automatedEvidence: ["quality/e2e/accessibility.spec.ts"],
    manualEvidence: ["quality/manual/accessibility-verification.md#keyboard"],
    integrationDependency: "All integrated interactive surfaces",
  },
  {
    id: "AT-023",
    requirement:
      "Reduced motion removes non-essential transitions without information loss.",
    executionClass: "integration-automated-and-manual",
    automatedEvidence: ["quality/e2e/accessibility.spec.ts"],
    manualEvidence: [
      "quality/manual/accessibility-verification.md#motion-and-forced-colors",
    ],
    integrationDependency: "Integrated motion-bearing controls",
  },
  {
    id: "AT-024",
    requirement:
      "Customer content contains no prohibited price, savings, SKU, specification, carrier, timing, states-served, insurance, or compliance guarantee.",
    executionClass: "isolated-automated",
    automatedEvidence: [
      "quality/unit/static-checks.test.ts",
      "scripts/run-static-quality.ts",
    ],
  },
  {
    id: "AT-025",
    requirement:
      "Direct entry creates DIRECT-REVIEW without fake fit answers and reaches confirmation through the shared intake contract.",
    executionClass: "integration-automated",
    automatedEvidence: ["quality/e2e/intake-and-network.spec.ts"],
    integrationDependency: "FLOW-05 and shared intake adapter",
  },
  {
    id: "AT-026",
    requirement:
      "Offline submit cannot claim success; online restoration permits retry with state intact.",
    executionClass: "integration-automated",
    automatedEvidence: ["quality/e2e/intake-and-network.spec.ts"],
    integrationDependency: "FLOW-10 online/offline handling",
  },
  {
    id: "AT-027",
    requirement:
      "Logo failure exposes MedPro Disposal text and ASSET-001 is never recolored.",
    executionClass: "integration-automated-and-manual",
    automatedEvidence: ["quality/e2e/accessibility.spec.ts"],
    manualEvidence: ["quality/manual/accessibility-verification.md#visual-and-contrast"],
    integrationDependency: "CMP-02 and ASSET-001",
  },
  {
    id: "AT-028",
    requirement:
      "DEMO_MODE=false is blocked until endpoint, owners, policies, destinations, approvals, monitoring, and stop conditions are complete.",
    executionClass: "isolated-automated",
    automatedEvidence: [
      "quality/unit/pilot-readiness.test.ts",
      "scripts/pilot-readiness-gate.ts",
    ],
  },
] as const;
