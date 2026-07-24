import type { AnalyticsEventName } from "./contract";

export type FunnelStage = {
  readonly id: string;
  readonly label: string;
  readonly event: AnalyticsEventName | null;
  readonly completionRule: string;
  readonly outsideProduct: boolean;
};

/**
 * Section 14's eight-stage pilot funnel.
 *
 * The specification does not define a separate fit-completed event. Stage 3 is
 * therefore derived from the first valid result-view event rather than adding
 * an event name that the specification did not authorize.
 */
export const MAILBACK_FUNNEL: readonly FunnelStage[] = [
  {
    id: "qualified_landing_view",
    label: "Qualified landing view",
    event: "mb_landing_viewed",
    completionRule: "One valid P-01 view.",
    outsideProduct: false,
  },
  {
    id: "guided_check_started",
    label: "Guided check started",
    event: "mb_fit_started",
    completionRule: "First Q-01 view in a new tab session.",
    outsideProduct: false,
  },
  {
    id: "guided_check_completed",
    label: "Guided check completed",
    event: "mb_fit_result_viewed",
    completionRule:
      "Derived when a complete answer set produces a valid result object.",
    outsideProduct: false,
  },
  {
    id: "result_viewed",
    label: "Result viewed by category",
    event: "mb_fit_result_viewed",
    completionRule: "Valid P-03 load, segmented by result_id.",
    outsideProduct: false,
  },
  {
    id: "intake_started",
    label: "Intake started",
    event: "mb_intake_started",
    completionRule: "First interaction with a P-04 field.",
    outsideProduct: false,
  },
  {
    id: "valid_submission_attempted",
    label: "Valid submission attempted",
    event: "mb_intake_submission_attempted",
    completionRule: "Client-valid submit activation.",
    outsideProduct: false,
  },
  {
    id: "submission_succeeded",
    label: "Submission succeeded",
    event: "mb_intake_submission_succeeded",
    completionRule:
      "Pilot success response only; mb_demo_completed is reported separately.",
    outsideProduct: false,
  },
  {
    id: "specialist_disposition",
    label: "Specialist disposition outside the product",
    event: null,
    completionRule:
      "Joined outside the product using an approved non-analytics operational process.",
    outsideProduct: true,
  },
] as const;
