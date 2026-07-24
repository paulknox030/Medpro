# Mailback guided-fit integration contract

Exact handoff reference: `MB-FIT-001 / medpro.mailback.fit.v1`

The check workstream owns Q-01 through Q-08, deterministic evaluation,
same-tab state, existing-customer bypass, editing, and restart. Result
presentation, structured intake, submission, and confirmation remain separate.

## Result and request consumers

Use `readGuidedFitState()` from `app/mailback/_lib/storage.ts`. It returns a
complete state only when:

- all eight answers are valid;
- the saved result has one of exactly three result IDs;
- the rule, reasons, versions, CTA, and handoff type match a fresh
  `MB-FIT-001` recalculation.

An invalid result route must write the exact notice “We need your answers
before we can show a result.” and redirect to `/mailback/check`. Never trust
raw session JSON or put individual answers in a URL.

The request query must match `fitState.result.resultCategory`:

- `mailback` -> `RESULT-MAILBACK`
- `other` -> `RESULT-OTHER`
- `review` -> `RESULT-REVIEW`

The Section 11 fit payload uses `fitState.answers`,
`fitState.result.resultId`, `fitState.result.ruleId`, and
`fitState.result.reasonCodes`. Customer presentation uses only
`customerReasons`; `reasonTrace` preserves the auditable question, enumerated
answer, reason code, and visible reason mapping.

## Edit consumer

Call `writeFitEditState(fitState, step)` before navigating to
`/mailback/check`. This atomically:

- clears the prior result;
- records edit mode and the requested 1-based step;
- preserves all answers;
- clears stale intake, confirmation, and notice state.

After the edited answer changes, Continue recalculates immediately if all
answers remain valid. Otherwise, the check opens the earliest incomplete
question. The result page cannot read or display an in-progress edit.

## Restart contract

All workstreams must use the shared keys in `STORAGE_KEYS`. Confirmed Start
over calls `clearJourneyState()` and clears fit, intake/contact,
result/idempotency, confirmation/reference, and notice state. Cancel preserves
everything. Do not call `sessionStorage.clear()`, which could remove unrelated
tab state.

## Existing-customer contract

Q-01 `EXISTING` is `RULE-001` and does not create a fit result or support case.
The primary action uses the shared foundation support destination. “I’m asking
about a new need” starts Q-02 with only Q-01=`NEW`; no later answer, intake, or
result survives.

## Recorded specification conflict

Section 9 requires “four positive reasons from P-03” for RULE-210, but neither
P-03 nor the copy deck defines those strings or positive reason codes. The
engine uses four exact customer-selected option labels from Q-02, Q-04, Q-05,
and Q-06 and does not invent positive MedPro claims or codes. Replace this only
when Operations/Compliance supplies approved copy and codes.

