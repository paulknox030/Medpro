# Measurement, quality, and pilot-safety handoff

This workstream is independent of the customer-facing implementation. It tests
observable copy, routes, semantics, and behavior rather than requiring a
particular component tree or state library.

## Commands

- `npm run quality:isolated` — analytics privacy, demo-network guard,
  fail-closed pilot gate, content/destination/PII scans, and traceability.
- `npm run quality:integration:status` — reports whether all five App Router
  route surfaces exist.
- `npm run quality:integration` — full Playwright acceptance suite against the
  integrated app.
- `npm run quality:gate` — release gate. It includes the integrated suite and
  must not be waived or converted to a skip.
- `npm run pilot:gate` — runtime activation gate used automatically before
  dev, build, and start.

## Integration contract

1. Import `AnalyticsDispatcher` from `lib/analytics/dispatcher.ts`. Create one
   tab-session dispatcher with analytics disabled unless approved pilot
   configuration explicitly enables it. Dispatch only event/property pairs
   defined in `lib/analytics/contract.ts`; use `onceKey` for route/status
   triggers that must fire once. Never pass form values, consent text, URLs, or
   customer identifiers.
2. Route any pilot network adapter call through `runPilotOnly` in
   `lib/safety/demo-network.ts`. Demo completion remains local simulation.
3. Keep `config/pilot-readiness.json` open/empty in source control. Before an
   authorized pilot, populate an evidence record outside unreviewed feature
   code (or point `PILOT_READINESS_FILE` to the approved record), then set the
   exact matching environment variables. The gate requires O-01 through O-09,
   endpoint and notification proof, primary/backup/escalation owners, verified
   support/contact/corporate destinations, consent/privacy/retention/deletion
   policies, PII-free dashboard proof, bounded cohort, cap, duration, stop
   owner, and all five stop conditions.
4. Preserve the specification's visible labels and semantics. The Playwright
   suite deliberately locates controls by roles, labels, headings, and approved
   copy, not internal test IDs.
5. When `NEXT_PUBLIC_QUALITY_TEST_MODE=true`, expose this synthetic-only browser
   hook:

   ```ts
   window.__MEDPRO_MAILBACK_QUALITY__ = {
     setSubmissionOutcome(outcome: "success" | "failure" | "duplicate"): void,
     readLastPilotPayload(): unknown,
     readAnalyticsEvents(): readonly unknown[],
     readIdempotencyKey(): string | null,
   };
   ```

   Back it with the local mock adapter and the validated in-memory analytics
   transport. The hook must not exist in ordinary demo, pilot, or production
   builds; it must never receive real customer data or invoke a live endpoint.
6. For AT-014 through AT-016, make the hook return deterministic success,
   failure, and duplicate fixtures. `readLastPilotPayload` must expose only the
   locally captured Section 11 request, and `readAnalyticsEvents` must expose
   only events that passed `validateAnalyticsEvent`. Do not point tests at a
   production or customer-data endpoint.
7. Run the automated suite, then complete
   `quality/manual/accessibility-verification.md`. A manual `NOT RUN` or any
   automated skip is not release evidence.

The committed readiness record intentionally fails pilot evaluation. Demo mode
passes because live intake and analytics remain disabled. This is the expected
safe baseline.
