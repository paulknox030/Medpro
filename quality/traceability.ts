export type TraceabilityRecord = {
  readonly requirementId: string;
  readonly specification: string;
  readonly implementedSurface: readonly string[];
  readonly verification: readonly string[];
};

export const TRACEABILITY: readonly TraceabilityRecord[] = [
  {
    requirementId: "SEC-13-RESPONSIVE",
    specification:
      "Exact 320, 479, 480, 767, 768, 979, 980, and 1440 px verification; 400% zoom; specified reflow.",
    implementedSurface: [
      "playwright.config.ts",
      "quality/e2e/responsive.spec.ts",
    ],
    verification: ["AT-021", "B-023"],
  },
  {
    requirementId: "SEC-13-KEYBOARD-FOCUS",
    specification:
      "Keyboard operation, logical order, skip link, drawer trap/escape, focus destinations, and visible focus.",
    implementedSurface: [
      "quality/e2e/accessibility.spec.ts",
      "quality/manual/accessibility-verification.md",
    ],
    verification: ["AT-019", "AT-022", "B-024"],
  },
  {
    requirementId: "SEC-13-SEMANTICS-ANNOUNCEMENTS",
    specification:
      "Landmarks, one H1, fieldsets/legends, progress, labels, live regions, assertive errors, and one-time announcements.",
    implementedSurface: [
      "quality/e2e/accessibility.spec.ts",
      "quality/manual/accessibility-verification.md",
    ],
    verification: ["AT-020", "B-025"],
  },
  {
    requirementId: "SEC-13-CONTRAST-MOTION-ZOOM",
    specification:
      "Contrast thresholds, color-independent meaning, reduced motion, forced colors, 200/400% zoom.",
    implementedSurface: [
      "quality/e2e/accessibility.spec.ts",
      "quality/manual/accessibility-verification.md",
    ],
    verification: ["AT-021", "AT-023", "B-026"],
  },
  {
    requirementId: "SEC-14-EVENT-CONTRACT",
    specification:
      "All 23 approved events use strict event/property/value allowlists.",
    implementedSurface: [
      "lib/analytics/contract.ts",
      "lib/analytics/dispatcher.ts",
    ],
    verification: ["AT-018", "B-021", "B-022"],
  },
  {
    requirementId: "SEC-14-PRIVACY",
    specification:
      "Reject PII, business name, ZIP, free text, consent text, raw URL/IP, patient, and medical information.",
    implementedSurface: [
      "lib/analytics/contract.ts",
      "quality/checks/static.ts",
    ],
    verification: ["AT-018", "B-021"],
  },
  {
    requirementId: "SEC-14-FUNNEL",
    specification:
      "Eight-stage funnel with demo completion separate and specialist disposition outside the product.",
    implementedSurface: ["lib/analytics/funnel.ts"],
    verification: ["B-022"],
  },
  {
    requirementId: "SEC-15-DEMO-NETWORK",
    specification:
      "Demo submission invokes no network operation; live behavior remains adapter-only.",
    implementedSurface: [
      "lib/safety/demo-network.ts",
      "quality/e2e/intake-and-network.spec.ts",
    ],
    verification: ["AT-013", "AT-026", "B-028"],
  },
  {
    requirementId: "SEC-15-ENVIRONMENT",
    specification:
      "Demo defaults true, analytics defaults false, intake endpoint empty, missing pilot config fails closed.",
    implementedSurface: [
      "lib/pilot/readiness.ts",
      "scripts/pilot-readiness-gate.ts",
      "config/pilot-readiness.json",
    ],
    verification: ["AT-028", "B-030"],
  },
  {
    requirementId: "SEC-16-B021-B022",
    specification: "Analytics dispatcher and funnel events.",
    implementedSurface: ["lib/analytics"],
    verification: ["AT-018", "quality/unit/analytics-contract.test.ts"],
  },
  {
    requirementId: "SEC-16-B023-B026",
    specification:
      "Responsive, keyboard/focus, semantics/announcements, contrast/motion verification.",
    implementedSurface: ["quality/e2e", "quality/manual"],
    verification: ["AT-019", "AT-020", "AT-021", "AT-022", "AT-023"],
  },
  {
    requirementId: "SEC-16-B027",
    specification: "Automated prohibited-claim gate.",
    implementedSurface: [
      "quality/checks/static.ts",
      "scripts/run-static-quality.ts",
    ],
    verification: ["AT-024"],
  },
  {
    requirementId: "SEC-16-B028",
    specification:
      "Spec-observable E2E coverage for decision, direct, existing, state, failure, duplicate, offline, and demo flows.",
    implementedSurface: ["quality/e2e"],
    verification: ["AT-001", "AT-002–AT-017", "AT-025", "AT-026"],
  },
  {
    requirementId: "SEC-16-B029",
    specification:
      "Machine-checked coverage map from requirement and backlog to test.",
    implementedSurface: [
      "quality/acceptance/manifest.ts",
      "quality/traceability.ts",
      "quality/meta/traceability.test.ts",
    ],
    verification: ["B-029"],
  },
  {
    requirementId: "SEC-16-B030",
    specification:
      "Pilot cannot activate without O-01 through O-09, owners, endpoint, policies, destinations, monitoring, and stop controls.",
    implementedSurface: [
      "lib/pilot/readiness.ts",
      "scripts/pilot-readiness-gate.ts",
      "config/pilot-readiness.json",
    ],
    verification: ["AT-028"],
  },
  {
    requirementId: "SEC-17-AT001-AT028",
    specification: "All 28 acceptance tests have a named execution path.",
    implementedSurface: ["quality/acceptance/manifest.ts"],
    verification: ["quality/meta/traceability.test.ts"],
  },
  {
    requirementId: "SEC-18-CLAIMS",
    specification:
      "Safe wording is allowed; numeric/product/carrier/timing/geography/insurance/compliance promises fail.",
    implementedSurface: ["quality/checks/static.ts"],
    verification: ["AT-024", "B-027"],
  },
  {
    requirementId: "SEC-20-QA",
    specification:
      "Guards cover unsafe product claims, demo real-data/network behavior, and missing production routing.",
    implementedSurface: [
      "quality/checks/static.ts",
      "lib/safety/demo-network.ts",
      "lib/pilot/readiness.ts",
    ],
    verification: ["QA-02", "QA-11", "QA-12"],
  },
  {
    requirementId: "SEC-21-O01-O09",
    specification: "Every pilot-blocking stakeholder decision must be closed.",
    implementedSurface: ["config/pilot-readiness.json", "lib/pilot/readiness.ts"],
    verification: ["AT-028", "B-030"],
  },
  {
    requirementId: "SEC-22-HANDOFF",
    specification:
      "Full gate runs isolated checks, integrated acceptance, claims, demo network, privacy, and pilot readiness.",
    implementedSurface: ["package.json", "quality/README.md"],
    verification: ["npm run quality:gate"],
  },
] as const;

export const OWNED_BACKLOG_IDS = [
  "B-021",
  "B-022",
  "B-023",
  "B-024",
  "B-025",
  "B-026",
  "B-027",
  "B-028",
  "B-029",
  "B-030",
] as const;
