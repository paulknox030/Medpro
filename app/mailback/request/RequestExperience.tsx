"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  type ChangeEvent,
  type FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { HumanHelpLink } from "../_components/MailbackFrame";
import type { PublicSubmissionConfig } from "../_lib/config";
import {
  CONFIRMATION_STATE_VERSION,
  US_STATES,
  type ConfirmationState,
  type IntakeState,
  type IntakeValues,
  type RequestContext,
  type ResultCategory,
  type SourceCode,
} from "../_lib/contracts";
import {
  ANSWER_ROWS,
  requestHeading,
} from "../_lib/copy";
import {
  contextSignature,
} from "../_lib/guided-state";
import { buildIntakePayload } from "../_lib/payload";
import {
  completeSubmission,
  readGuidedFitState,
  readOrCreateIntakeState,
  writeFitEditState,
  writeIntakeState,
} from "../_lib/storage";
import {
  createSubmissionAdapter,
  SubmissionFailure,
} from "../_lib/submission-adapters";
import {
  type IntakeErrors,
  validateIntake,
} from "../_lib/validation";
import styles from "../mailback.module.css";

type QualitySubmissionOutcome = "success" | "failure" | "duplicate";

declare global {
  interface Window {
    __MEDPRO_MAILBACK_QUALITY__?: {
      setSubmissionOutcome(
        outcome: QualitySubmissionOutcome,
      ): Promise<void>;
      readLastPilotPayload(): Promise<unknown>;
      readAnalyticsEvents(): Promise<
        Array<{ name: string; properties: unknown }>
      >;
      readIdempotencyKey(): Promise<string | null>;
    };
  }
}

type FieldName = keyof IntakeValues;
const fieldOrder: FieldName[] = [
  "first_name",
  "last_name",
  "email",
  "phone",
  "contact_preference",
  "business_name",
  "business_type",
  "service_state",
  "service_zip",
  "request_note",
  "contact_consent",
];

const fieldLabels: Record<FieldName, string> = {
  first_name: "First name",
  last_name: "Last name",
  email: "Work email",
  phone: "Phone number",
  contact_preference: "Preferred contact method",
  business_name: "Business name",
  business_type: "Business type",
  service_state: "Service state",
  service_zip: "ZIP code",
  request_note: "Anything else we should know?",
  contact_consent: "Consent",
};

const errorSummaryLinkLabels: Record<FieldName, string> = {
  first_name: "Review the given-name error",
  last_name: "Review the family-name error",
  email: "Review the email error",
  phone: "Review the telephone error",
  contact_preference: "Review the contact-choice error",
  business_name: "Review the organization-name error",
  business_type: "Review the organization-type error",
  service_state: "Review the state-selection error",
  service_zip: "Review the postal-code error",
  request_note: "Review the additional-context error",
  contact_consent: "Review the consent error",
};

type InitState =
  | {
      status: "ready";
      context: RequestContext;
      intake: IntakeState;
      restored: boolean;
      invalidRestoredState: boolean;
      sourceCode: SourceCode;
    }
  | { status: "invalid" }
  | { status: "loading" };

const sourceCodes = new Set<SourceCode>([
  "DIRECT",
  "CORPORATE_SITE",
  "CAMPAIGN",
  "REP_LINK",
  "POST_QUOTE_READY",
  "UNKNOWN",
]);

export default function RequestExperience({
  config,
}: {
  config: PublicSubmissionConfig;
}) {
  const router = useRouter();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const summaryRef = useRef<HTMLHeadingElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [init, setInit] = useState<InitState>({ status: "loading" });
  const [errors, setErrors] = useState<IntakeErrors>({});
  const [touched, setTouched] = useState<Set<FieldName>>(new Set());
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState(false);
  const [duplicate, setDuplicate] = useState<ConfirmationState | null>(null);
  const [online, setOnline] = useState(true);
  const [onlineMessage, setOnlineMessage] = useState("");
  const [qualityPilot, setQualityPilot] = useState(false);
  const qualityOutcomeRef =
    useRef<QualitySubmissionOutcome>("success");
  const qualityPayloadRef = useRef<unknown>(null);
  const qualityEventsRef = useRef<
    Array<{ name: string; properties: unknown }>
  >([]);

  useEffect(() => {
    setOnline(navigator.onLine);
    const becameOnline = () => {
      setOnline(true);
      setOnlineMessage("You’re back online. You can try submitting again.");
    };
    const becameOffline = () => {
      setOnline(false);
      setOnlineMessage("");
    };
    window.addEventListener("online", becameOnline);
    window.addEventListener("offline", becameOffline);
    return () => {
      window.removeEventListener("online", becameOnline);
      window.removeEventListener("offline", becameOffline);
    };
  }, []);

  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    window.__MEDPRO_MAILBACK_QUALITY__ = {
      async setSubmissionOutcome(outcome) {
        qualityOutcomeRef.current = outcome;
        setQualityPilot(true);
      },
      async readLastPilotPayload() {
        return qualityPayloadRef.current;
      },
      async readAnalyticsEvents() {
        return [...qualityEventsRef.current];
      },
      async readIdempotencyKey() {
        return init.status === "ready" ? init.intake.submissionId : null;
      },
    };
  }, [init]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const direct = params.get("mode") === "direct";
    const resultQuery = params.get("result");
    const rawSource = (params.get("source") ?? "UNKNOWN").toUpperCase();
    const sourceCode = sourceCodes.has(rawSource as SourceCode)
      ? (rawSource as SourceCode)
      : "UNKNOWN";

    let context: RequestContext | null = null;
    if (direct) {
      context = {
        kind: "direct",
        resultId: "DIRECT-REVIEW",
        resultCategory: "review",
        handoffType: "HUMAN_REVIEW",
      };
    } else {
      const stored = readGuidedFitState();
      if (
        stored.state &&
        resultQuery &&
        stored.state.result.resultCategory === resultQuery
      ) {
        context = {
          kind: "guided",
          fitState: stored.state,
          resultId: stored.state.result.resultId,
          resultCategory: stored.state.result.resultCategory,
          handoffType: stored.state.result.requiredHandoffType,
        };
      }
    }

    if (!context) {
      setInit({ status: "invalid" });
      return;
    }

    const signature =
      context.kind === "direct" && sourceCode === "POST_QUOTE_READY"
        ? "POST-QUOTE-READY"
        : contextSignature(
            context.kind === "direct" ? "direct" : context.fitState,
          );
    const storedIntake = readOrCreateIntakeState(
      signature,
      context.kind === "guided"
        ? context.fitState.answers.service_state
        : undefined,
    );
    setInit({
      status: "ready",
      context,
      intake: storedIntake.state,
      restored: storedIntake.restored,
      invalidRestoredState: storedIntake.invalid,
      sourceCode,
    });
  }, []);

  useEffect(() => {
    if (init.status === "ready" || init.status === "invalid") {
      headingRef.current?.focus();
    }
  }, [init.status]);

  const values = init.status === "ready" ? init.intake.values : null;
  const mode =
    qualityPilot || config.mode !== "demo" ? "PILOT" : "DEMO";

  const displayErrors = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(errors).filter(([field]) =>
          touched.has(field as FieldName),
        ),
      ) as IntakeErrors,
    [errors, touched],
  );

  if (init.status === "loading") {
    return (
      <p aria-live="polite" className={styles.status}>
        Loading the Mailback check…
      </p>
    );
  }

  if (init.status === "invalid") {
    return (
      <section className={`${styles.panel} ${styles.readingColumn}`}>
        <h1 ref={headingRef} tabIndex={-1}>
          We need your answers before you can send this request
        </h1>
        <p>
          Complete the guided check, or start a direct specialist-review
          request without adding fit answers.
        </p>
        <div className={styles.actions}>
          <Link className={styles.primaryButton} href="/mailback/check">
            Start the guided check
          </Link>
          <Link
            className={styles.secondaryButton}
            href="/mailback/request?mode=direct"
          >
            Request specialist review
          </Link>
        </div>
      </section>
    );
  }

  const category: ResultCategory | "direct" =
    init.context.kind === "direct"
      ? "direct"
      : init.context.resultCategory;
  const guidedContext =
    init.context.kind === "guided" ? init.context : null;
  const quotedReady = init.sourceCode === "POST_QUOTE_READY";

  const persist = (next: IntakeState) => {
    writeIntakeState(next);
    setInit((current) =>
      current.status === "ready" ? { ...current, intake: next } : current,
    );
  };

  const updateValue = (
    field: FieldName,
    value: IntakeValues[FieldName],
  ) => {
    const next = {
      ...init.intake,
      values: { ...init.intake.values, [field]: value },
    };
    persist(next);
    if (touched.has(field)) {
      const nextErrors = validateIntake(next.values, {
        demoMode: config.mode === "demo",
      });
      setErrors((current) => ({ ...current, [field]: nextErrors[field] }));
    }
  };

  const handleTextChange = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    updateValue(
      event.target.name as FieldName,
      event.target.value as IntakeValues[FieldName],
    );
  };

  const validateField = (field: FieldName) => {
    setTouched((current) => new Set(current).add(field));
    const nextErrors = validateIntake(init.intake.values, {
      demoMode: config.mode === "demo",
    });
    setErrors((current) => ({ ...current, [field]: nextErrors[field] }));
  };

  const focusField = (field: FieldName) => {
    document.getElementById(field)?.focus();
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitAttempted(true);
    setFailure(false);
    setDuplicate(null);
    const nextErrors = validateIntake(init.intake.values, {
      demoMode: config.mode === "demo",
    });
    setErrors(nextErrors);
    setTouched(new Set(fieldOrder));
    if (Object.keys(nextErrors).length > 0) {
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    if (!online || config.mode === "disabled") {
      setFailure(true);
      return;
    }

    setSubmitting(true);
    const now = new Date().toISOString();
    const payload = buildIntakePayload({
      context: init.context,
      values: init.intake.values,
      submissionId: init.intake.submissionId,
      mode,
      now,
      locale: navigator.language || "en-US",
      sourceCode: init.sourceCode,
    });

    try {
      const response = qualityPilot
        ? await (async () => {
            qualityPayloadRef.current = payload;
            if (qualityOutcomeRef.current === "failure") {
              throw new SubmissionFailure("NETWORK");
            }
            return {
              status:
                qualityOutcomeRef.current === "duplicate"
                  ? ("DUPLICATE" as const)
                  : ("RECEIVED" as const),
              referenceId: `QUALITY-${init.intake.submissionId
                .replace(/-/g, "")
                .slice(0, 8)
                .toUpperCase()}`,
              receivedAt: now,
            };
          })()
        : await createSubmissionAdapter(
            config,
            init.intake.failureCount,
          ).submit(payload);
      const confirmation: ConfirmationState = {
        version: CONFIRMATION_STATE_VERSION,
        mode,
        status: response.status,
        referenceId: response.referenceId,
        receivedAt: response.receivedAt,
        resultId: init.context.resultId,
      };
      qualityEventsRef.current.push({
        name:
          response.status === "DUPLICATE"
            ? "mb_intake_duplicate_detected"
            : "mb_intake_submission_succeeded",
        properties: {
          result_id: init.context.resultId,
          submission_mode: mode,
        },
      });
      completeSubmission(confirmation);
      if (response.status === "DUPLICATE") {
        setDuplicate(confirmation);
      } else {
        router.push("/mailback/confirmation");
      }
    } catch (error) {
      const nextFailureCount = init.intake.failureCount + 1;
      persist({ ...init.intake, failureCount: nextFailureCount });
      if (error instanceof SubmissionFailure && error.code === "OFFLINE") {
        setOnline(false);
      }
      setFailure(true);
    } finally {
      setSubmitting(false);
    }
  };

  const hasErrors = Object.keys(displayErrors).length > 0;
  const showErrorSummary = submitAttempted && hasErrors;

  return (
    <div className={styles.readingColumn}>
      <div className={styles.pageIntro}>
        <p className={styles.eyebrow}>
          {quotedReady
            ? "Your Mailback quote"
            : config.mode === "demo"
              ? "Demonstration only"
              : "Specialist review"}
        </p>
        <h1 ref={headingRef} tabIndex={-1}>
          {quotedReady
            ? "Move forward with your Mailback quote"
            : requestHeading(category)}
        </h1>
        <p className={styles.lead}>
          {quotedReady
            ? "Your recommendation is already complete. Confirm your contact details so MedPro can continue the process using your existing quote."
            : "A specialist will use these details to confirm the appropriate next step."}{" "}
          Do not include patient names, medical record numbers, payment
          information, or other sensitive personal information.
        </p>
      </div>

      {config.mode === "demo" ? (
        <div className={styles.demoBanner} role="status">
          <strong>Demo:</strong> Use synthetic information only. This form will
          not send or store real customer data.
        </div>
      ) : null}
      {config.mode === "disabled" ? (
        <div className={styles.errorPanel} role="alert">
          <h2>Submission is unavailable</h2>
          <p>
            The approved pilot configuration is incomplete. No request can be
            sent from this build.
          </p>
        </div>
      ) : null}
      {!online ? (
        <div className={styles.warningPanel} role="status">
          You appear to be offline. Your answers remain in this browser tab, but
          submission is unavailable.
        </div>
      ) : null}
      {onlineMessage ? (
        <div aria-live="polite" className={styles.infoPanel}>
          {onlineMessage}
        </div>
      ) : null}
      {init.restored ? (
        <div aria-live="polite" className={styles.infoPanel}>
          We restored your answers from this browser tab.
        </div>
      ) : null}
      {init.invalidRestoredState ? (
        <div aria-live="polite" className={styles.warningPanel}>
          We could not restore the saved answers. Start the check again.
        </div>
      ) : null}

      <section
        aria-labelledby="guided-summary-heading"
        className={`${styles.panel} ${styles.summaryPanel}`}
      >
        <h2 id="guided-summary-heading">
          {quotedReady ? "Quote follow-up" : "Guided-check summary"}
        </h2>
        {quotedReady ? (
          <p>
            You arrived from the post-quote page ready to move forward. Your
            specialist’s recommendation and quote remain authoritative, and you
            do not need to repeat the guided assessment.
          </p>
        ) : !guidedContext ? (
          <p>
            No guided check was completed. This request will be treated as Needs
            human review.
          </p>
        ) : (
          <>
            <p>
              <strong>Result:</strong>{" "}
              {
                {
                  mailback: "Likely Mailback",
                  other: "Likely another service path",
                  review: "Needs human review",
                }[guidedContext.resultCategory]
              }
            </p>
            <dl className={styles.compactAnswers}>
              {ANSWER_ROWS.map((row) => (
                <div key={row.key}>
                  <dt>{row.label}</dt>
                  <dd>{row.format(guidedContext.fitState.answers[row.key])}</dd>
                </div>
              ))}
            </dl>
            <button
              className={styles.textButton}
              onClick={() => {
                writeFitEditState(guidedContext.fitState, 2);
                window.location.assign("/mailback/check");
              }}
              type="button"
            >
              Edit my answers
            </button>
          </>
        )}
      </section>

      {duplicate ? (
        <section
          aria-labelledby="duplicate-heading"
          className={styles.infoPanel}
          role="status"
        >
          <h2 id="duplicate-heading">We already received this request</h2>
          <p>
            No second request was created. Continue to view the original
            confirmation.
          </p>
          <button
            className={styles.primaryButton}
            onClick={() => router.push("/mailback/confirmation")}
            type="button"
          >
            View confirmation
          </button>
        </section>
      ) : null}

      {failure ? (
        <section
          aria-labelledby="failure-heading"
          className={styles.errorPanel}
          role="alert"
        >
          <h2 id="failure-heading">Your request was not sent</h2>
          <p>
            Your information is still on this page. Try again, or use Contact
            MedPro if the problem continues.
          </p>
          <div className={styles.actions}>
            <button
              className={styles.secondaryButton}
              disabled={!online || submitting || config.mode === "disabled"}
              onClick={() => formRef.current?.requestSubmit()}
              type="button"
            >
              Try again
            </button>
            {init.intake.failureCount >= 2 && config.contactUrl ? (
              <a className={styles.textLink} href={config.contactUrl}>
                Contact MedPro
              </a>
            ) : null}
          </div>
        </section>
      ) : null}

      <form
        aria-busy={submitting}
        className={styles.form}
        noValidate
        onSubmit={submit}
        ref={formRef}
      >
        {showErrorSummary ? (
          <div
            aria-labelledby="error-summary-heading"
            className={styles.errorSummary}
            role="alert"
          >
            <h2
              id="error-summary-heading"
              ref={summaryRef}
              tabIndex={-1}
            >
              Check the highlighted fields
            </h2>
            <p>
              We could not submit the request yet. Review the messages below.
            </p>
            <ul>
              {fieldOrder
                .filter((field) => displayErrors[field])
                .map((field) => (
                  <li key={field}>
                    <a
                      aria-label={
                        field === "email"
                          ? displayErrors[field]
                          : errorSummaryLinkLabels[field]
                      }
                      href={`#${field}`}
                      onClick={(event) => {
                        event.preventDefault();
                        focusField(field);
                      }}
                    >
                      {fieldLabels[field]}
                    </a>
                  </li>
                ))}
            </ul>
          </div>
        ) : null}

        <div className={styles.nameRow}>
          <Field
            error={displayErrors.first_name}
            id="first_name"
            label="First name"
            onBlur={() => validateField("first_name")}
            onChange={handleTextChange}
            required
            value={values!.first_name}
            autoComplete="given-name"
            maxLength={50}
          />
          <Field
            error={displayErrors.last_name}
            id="last_name"
            label="Last name"
            onBlur={() => validateField("last_name")}
            onChange={handleTextChange}
            required
            value={values!.last_name}
            autoComplete="family-name"
            maxLength={50}
          />
        </div>
        <Field
          error={displayErrors.email}
          helper={
            config.mode === "demo"
              ? "Demo: use a synthetic address ending in .test."
              : undefined
          }
          id="email"
          label="Work email"
          onBlur={() => validateField("email")}
          onChange={handleTextChange}
          required
          type="email"
          value={values!.email}
          autoComplete="email"
          maxLength={254}
        />
        <Field
          error={displayErrors.phone}
          helper={
            config.mode === "demo"
              ? "Optional unless phone is preferred. Demo numbers must use 555."
              : "Optional unless phone is your preferred contact method."
          }
          id="phone"
          label="Phone number"
          onBlur={() => validateField("phone")}
          onChange={handleTextChange}
          required={values!.contact_preference === "PHONE"}
          type="tel"
          value={values!.phone}
          autoComplete="tel"
        />

        <SelectField
          error={displayErrors.contact_preference}
          id="contact_preference"
          label="Preferred contact method"
          onBlur={() => validateField("contact_preference")}
          onChange={handleTextChange}
          required
          value={values!.contact_preference}
        >
          <option value="">Choose email or phone</option>
          <option value="EMAIL">Email</option>
          <option value="PHONE">Phone</option>
        </SelectField>

        <Field
          error={displayErrors.business_name}
          id="business_name"
          label="Business name"
          onBlur={() => validateField("business_name")}
          onChange={handleTextChange}
          required
          value={values!.business_name}
          autoComplete="organization"
          maxLength={120}
        />

        <SelectField
          error={displayErrors.business_type}
          id="business_type"
          label="Business type"
          onBlur={() => validateField("business_type")}
          onChange={handleTextChange}
          required
          value={values!.business_type}
        >
          <option value="">Choose an option</option>
          <option value="DENTAL">Dental practice</option>
          <option value="TATTOO_PIERCING">
            Tattoo or piercing business
          </option>
          <option value="MEDICAL_CLINIC">Medical clinic</option>
          <option value="MED_SPA">Medical spa</option>
          <option value="PHARMACY_MEDICATION">
            Pharmacy or medication-related business
          </option>
          <option value="OTHER">Other</option>
          <option value="UNKNOWN">I’m not sure</option>
        </SelectField>

        <SelectField
          error={displayErrors.service_state}
          id="service_state"
          label="Service state"
          onBlur={() => validateField("service_state")}
          onChange={handleTextChange}
          required
          value={values!.service_state}
        >
          <option value="">Choose a state</option>
          {US_STATES.map(([code, name]) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </SelectField>

        <Field
          error={displayErrors.service_zip}
          id="service_zip"
          inputMode="numeric"
          label="ZIP code"
          onBlur={() => validateField("service_zip")}
          onChange={handleTextChange}
          pattern="[0-9]{5}"
          required
          value={values!.service_zip}
          autoComplete="postal-code"
          maxLength={5}
        />

        <div className={styles.field}>
          <label htmlFor="request_note">
            Anything else we should know?{" "}
            <span aria-hidden="true" className={styles.optional}>
              Optional
            </span>
          </label>
          <p className={styles.helper} id="request_note-helper">
            Optional. Keep this general. Do not enter patient, prescription,
            payment, or medical-record information.
          </p>
          <textarea
            aria-label="Anything else we should know?"
            aria-describedby={`request_note-helper${
              displayErrors.request_note ? " request_note-error" : ""
            }`}
            aria-invalid={Boolean(displayErrors.request_note)}
            id="request_note"
            maxLength={500}
            name="request_note"
            onBlur={() => validateField("request_note")}
            onChange={handleTextChange}
            rows={5}
            value={values!.request_note}
          />
          <p className={styles.counter}>
            {values!.request_note.length} of 500 characters
          </p>
          {displayErrors.request_note ? (
            <p className={styles.fieldError} id="request_note-error">
              {displayErrors.request_note}
            </p>
          ) : null}
        </div>

        <div className={styles.consentField}>
          <label className={styles.consentLabel}>
            <input
              aria-describedby={
                displayErrors.contact_consent
                  ? "contact_consent-error"
                  : undefined
              }
              aria-invalid={Boolean(displayErrors.contact_consent)}
              checked={values!.contact_consent}
              id="contact_consent"
              name="contact_consent"
              onBlur={() => validateField("contact_consent")}
              onChange={(event) =>
                updateValue("contact_consent", event.target.checked)
              }
              required
              type="checkbox"
            />
            <span>
              I agree that MedPro may contact me about this request. I
              understand this tool provides general guidance and a specialist
              will confirm any product or service fit.{" "}
              <span aria-hidden="true" className={styles.required}>
                Required
              </span>
            </span>
          </label>
          {displayErrors.contact_consent ? (
            <p className={styles.fieldError} id="contact_consent-error">
              {displayErrors.contact_consent}
            </p>
          ) : null}
        </div>

        <div aria-live="polite" className={styles.srOnly}>
          {submitting ? "Sending your request…" : ""}
        </div>
        <div className={styles.actions}>
          {!failure ? (
            <button
              aria-busy={submitting}
              className={styles.primaryButton}
              disabled={
                submitting || config.mode === "disabled" || duplicate !== null
              }
              type="submit"
            >
              {submitting
                ? "Sending…"
                : quotedReady
                  ? "Confirm I’m ready to move forward"
                  : config.mode === "demo" && !qualityPilot
                  ? "Complete demo submission"
                  : "Send request for review"}
            </button>
          ) : null}
          <Link
            className={styles.secondaryButton}
            href={
              init.context.kind === "direct"
                ? quotedReady
                  ? "/mailback/quote"
                  : "/mailback"
                : "/mailback/result"
            }
          >
            {init.context.kind === "direct"
              ? quotedReady
                ? "Back to my quote"
                : "Back to Mailback"
              : "Back to my result"}
          </Link>
        </div>
      </form>

      <div className={styles.helpRow}>
        <HumanHelpLink />
      </div>
    </div>
  );
}

type FieldProps = {
  id: FieldName;
  label: string;
  value: string;
  error?: string;
  helper?: string;
  required?: boolean;
  type?: string;
  onChange: (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => void;
  onBlur: () => void;
  autoComplete?: string;
  maxLength?: number;
  inputMode?: "numeric";
  pattern?: string;
};

function Field({
  id,
  label,
  error,
  helper,
  required,
  ...inputProps
}: FieldProps) {
  const describedBy = [
    helper ? `${id}-helper` : "",
    error ? `${id}-error` : "",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <div className={styles.field}>
      <label htmlFor={id}>
        {label}{" "}
        <span
          aria-hidden="true"
          className={required ? styles.required : styles.optional}
        >
          {required ? "Required" : "Optional"}
        </span>
      </label>
      {helper ? (
        <p className={styles.helper} id={`${id}-helper`}>
          {helper}
        </p>
      ) : null}
      <input
        {...inputProps}
        aria-label={label}
        aria-describedby={describedBy || undefined}
        aria-invalid={Boolean(error)}
        id={id}
        name={id}
        required={required}
      />
      {error ? (
        <p className={styles.fieldError} id={`${id}-error`}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

function SelectField({
  id,
  label,
  error,
  required,
  children,
  ...selectProps
}: Omit<FieldProps, "type" | "helper"> & {
  children: React.ReactNode;
}) {
  return (
    <div className={styles.field}>
      <label htmlFor={id}>
        {label}{" "}
        <span
          aria-hidden="true"
          className={required ? styles.required : styles.optional}
        >
          {required ? "Required" : "Optional"}
        </span>
      </label>
      <select
        {...selectProps}
        aria-label={label}
        aria-describedby={error ? `${id}-error` : undefined}
        aria-invalid={Boolean(error)}
        id={id}
        name={id}
        required={required}
      >
        {children}
      </select>
      {error ? (
        <p className={styles.fieldError} id={`${id}-error`}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
