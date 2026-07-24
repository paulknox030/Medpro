"use client";

import { useRouter } from "next/navigation";
import {
  type ChangeEvent,
  type FocusEvent,
  type SyntheticEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { HumanHelpLink } from "../_components/MailbackFrame";
import {
  FIT_STATE_VERSION,
  STORAGE_KEYS,
  type GuidedCheckState,
  type PartialGuidedAnswers,
} from "../_lib/contracts";
import {
  completeCheck,
  earliestRequiredStep,
  initialCheckState,
  INVALID_SAVED_STATE,
  invalidateDownstreamState,
  readCheckState,
  RESTORED_STATE,
  writeCheckState,
} from "../_lib/check-state";
import {
  isAnswerValid,
  isCompleteAnswers,
  isSpecialHandlingValid,
  QUESTIONS,
  type AnswerField,
} from "../_lib/fit-engine";
import { clearJourneyState } from "../_lib/storage";
import styles from "./check.module.css";

type Props = {
  supportUrl: string;
};

type RestoreState = "resume" | "invalid" | null;

export default function CheckExperience({ supportUrl }: Props) {
  const router = useRouter();
  const [check, setCheck] = useState<GuidedCheckState | null>(null);
  const [restoreState, setRestoreState] = useState<RestoreState>(null);
  const [routeNotice, setRouteNotice] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const [showExistingBypass, setShowExistingBypass] = useState(false);
  const questionRef = useRef<HTMLSpanElement>(null);
  const stepAnnouncementRef = useRef<HTMLParagraphElement>(null);
  const restartRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const notice = sessionStorage.getItem(STORAGE_KEYS.notice);
    if (notice) {
      sessionStorage.removeItem(STORAGE_KEYS.notice);
      setRouteNotice(notice);
    }

    const restored = readCheckState();
    setCheck(restored.state);
    if (restored.status === "invalid") {
      setRestoreState("invalid");
    } else if (
      restored.status === "restored" &&
      Object.keys(restored.state.answers).length > 0 &&
      !restored.state.editMode
    ) {
      setRestoreState("resume");
    }
  }, []);

  useEffect(() => {
    if (check && restoreState !== "resume") {
      questionRef.current?.focus();
      if (stepAnnouncementRef.current) {
        stepAnnouncementRef.current.textContent =
          `Step ${check.currentStep} of ${QUESTIONS.length}`;
      }
    }
  }, [check?.currentStep, restoreState]);

  if (!check) {
    return (
      <div className={styles.readingColumn}>
        <p aria-live="polite" className={styles.status}>
          Loading the Mailback check…
        </p>
      </div>
    );
  }

  const question = QUESTIONS[check.currentStep - 1];
  const answer = check.answers[question.field];
  const valid = isAnswerValid(question, answer);
  const existingCustomer =
    check.answers.relationship_status === "EXISTING" &&
    showExistingBypass;
  const helperId = question.helper
    ? `${question.id.toLowerCase()}-helper`
    : undefined;
  const errorId = `${question.id.toLowerCase()}-error`;
  const describedBy = [
    helperId,
    touched && !valid ? errorId : undefined,
  ]
    .filter(Boolean)
    .join(" ");

  function persist(next: GuidedCheckState) {
    setCheck(next);
    writeCheckState(next);
  }

  function updateAnswer(field: AnswerField, value: string | string[]) {
    const answers: PartialGuidedAnswers = {
      ...check!.answers,
      [field]: value,
    };

    if (field === "relationship_status" && value === "EXISTING") {
      Object.keys(answers).forEach((key) => {
        if (key !== "relationship_status") {
          delete answers[key as AnswerField];
        }
      });
    }
    if (field === "relationship_status") {
      setShowExistingBypass(false);
    }

    invalidateDownstreamState();
    persist({
      ...check!,
      answers,
      result: null,
    });
    setRouteNotice(null);
    setTouched(!isAnswerValid(question, answers[field]));
  }

  function onRadioChange(event: ChangeEvent<HTMLInputElement>) {
    updateAnswer(question.field, event.target.value);
  }

  function onCheckboxChange(event: ChangeEvent<HTMLInputElement>) {
    const current = Array.isArray(answer) ? answer : [];
    const value = event.target.value;
    let next: string[];

    if (!event.target.checked) {
      next = current.filter((item) => item !== value);
    } else if (value === "NONE" || value === "UNKNOWN") {
      next = [value];
    } else {
      next = [
        ...current.filter((item) => item !== "NONE" && item !== "UNKNOWN"),
        value,
      ];
    }

    if (!isSpecialHandlingValid(next)) {
      updateAnswer(question.field, next);
      return;
    }
    updateAnswer(question.field, next);
  }

  function onSelectChange(event: ChangeEvent<HTMLSelectElement>) {
    updateAnswer(question.field, event.target.value);
  }

  function onGroupBlur(event: FocusEvent<HTMLFieldSetElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setTouched(!valid);
    }
  }

  function continueCheck() {
    if (!valid) {
      setTouched(true);
      return;
    }

    if (
      question.id === "Q-01" &&
      check!.answers.relationship_status === "EXISTING"
    ) {
      setShowExistingBypass(true);
      return;
    }

    if (check!.editMode) {
      const incomplete = earliestRequiredStep(check!.answers);
      if (incomplete !== null) {
        persist({ ...check!, currentStep: incomplete });
        setTouched(false);
        return;
      }
      completeCheck(check!);
      router.push("/mailback/result");
      return;
    }

    if (check!.currentStep < QUESTIONS.length) {
      persist({ ...check!, currentStep: check!.currentStep + 1 });
      setTouched(false);
      return;
    }

    if (isCompleteAnswers(check!.answers)) {
      completeCheck(check!);
      router.push("/mailback/result");
    }
  }

  function goBack() {
    if (check!.currentStep <= 1) return;
    persist({ ...check!, currentStep: check!.currentStep - 1 });
    setTouched(false);
  }

  function resume() {
    setRestoreState(null);
  }

  function newNeed() {
    invalidateDownstreamState();
    const next: GuidedCheckState = {
      version: FIT_STATE_VERSION,
      status: "IN_PROGRESS",
      currentStep: 2,
      answers: { relationship_status: "NEW" },
      result: null,
      editMode: false,
    };
    persist(next);
    setRestoreState(null);
    setTouched(false);
    setShowExistingBypass(false);
  }

  function confirmRestart() {
    clearJourneyState();
    setCheck(initialCheckState());
    setRestoreState(null);
    setRouteNotice(null);
    setTouched(false);
    setShowExistingBypass(false);
    restartRef.current?.close();
  }

  function cancelRestart(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    restartRef.current?.close();
  }

  function selected(field: AnswerField) {
    const value = check!.answers[field];
    return typeof value === "string" ? value : "";
  }

  return (
    <div className={styles.readingColumn}>
      {routeNotice ? (
        <div className={styles.alert} role="alert">
          {routeNotice}
        </div>
      ) : null}

      {restoreState === "invalid" ? (
        <div className={styles.alert} role="alert">
          {INVALID_SAVED_STATE}
        </div>
      ) : null}

      {restoreState === "resume" ? (
        <section
          aria-labelledby="resume-heading"
          aria-live="polite"
          className={styles.resume}
        >
          <h1 id="resume-heading">Continue where you left off?</h1>
          <p>Your answers are saved in this browser tab.</p>
          <span className={styles.srOnly}>{RESTORED_STATE}</span>
          <div className={styles.actions}>
            <button
              className={styles.primaryButton}
              onClick={resume}
              type="button"
            >
              Continue
            </button>
            <button
              className={styles.secondaryButton}
              onClick={() => restartRef.current?.showModal()}
              type="button"
            >
              Start over
            </button>
          </div>
        </section>
      ) : null}

      {restoreState === "resume" ? null : existingCustomer ? (
        <section
          aria-labelledby="existing-heading"
          className={styles.questionPanel}
        >
          <p className={styles.eyebrow}>Existing customer</p>
          <h1 id="existing-heading">Use Existing customer support</h1>
          <p>
            Tracking, documents, replacement, reorder, and account questions
            follow the existing support path.
          </p>
          <div className={styles.stackedActions}>
            <a className={styles.primaryButton} href={supportUrl}>
              Open Existing customer support
            </a>
            <button
              className={styles.secondaryButton}
              onClick={newNeed}
              type="button"
            >
              I’m asking about a new need
            </button>
          </div>
        </section>
      ) : (
        <>
          <div className={styles.introduction}>
            <p className={styles.eyebrow}>Guided service-path check</p>
            <h1>Check the likely service path</h1>
            <p className={styles.lead}>
              Choose the answers that best match your situation. If you are
              unsure, say so—we will route the request for human review.
            </p>
            <p className={styles.privacy}>
              Do not enter patient names, medical record numbers, payment
              information, or other sensitive personal information.
            </p>
          </div>

          <section
            aria-label={`Step ${check.currentStep} of ${QUESTIONS.length}`}
            className={styles.progressBlock}
          >
            <p className={styles.progressText}>
              Step {check.currentStep} of {QUESTIONS.length}
            </p>
            <p
              aria-atomic="true"
              aria-live="polite"
              className={styles.srOnly}
              ref={stepAnnouncementRef}
              role="status"
            />
            <progress
              aria-label="Guided check progress"
              aria-valuemax={QUESTIONS.length}
              aria-valuemin={1}
              aria-valuenow={check.currentStep}
              aria-valuetext={`Step ${check.currentStep} of ${QUESTIONS.length}`}
              max={QUESTIONS.length}
              value={check.currentStep}
            />
          </section>

          <form
            className={styles.questionPanel}
            onSubmit={(event) => {
              event.preventDefault();
              continueCheck();
            }}
          >
            <fieldset
              aria-describedby={describedBy || undefined}
              aria-invalid={touched && !valid ? "true" : undefined}
              className={styles.fieldset}
              onBlur={onGroupBlur}
            >
              <legend>
                <span className={styles.stepLabel}>{question.id}</span>
                <span
                  className={styles.question}
                  ref={questionRef}
                  tabIndex={-1}
                >
                  {question.wording}
                </span>
                <span className={styles.required}>Required</span>
              </legend>

              {question.helper ? (
                <p className={styles.helper} id={helperId}>
                  {question.helper}
                </p>
              ) : null}

              {question.input === "radio" ? (
                <div className={styles.options}>
                  {question.options.map((option) => (
                    <label className={styles.option} key={option.value}>
                      <input
                        checked={selected(question.field) === option.value}
                        name={question.field}
                        onChange={onRadioChange}
                        type="radio"
                        value={option.value}
                      />
                      <span>{option.label}</span>
                    </label>
                  ))}
                </div>
              ) : null}

              {question.input === "checkbox" ? (
                <div className={styles.options}>
                  {question.options.map((option) => (
                    <label className={styles.option} key={option.value}>
                      <input
                        checked={
                          Array.isArray(answer) &&
                          answer.includes(
                            option.value as never,
                          )
                        }
                        name={question.field}
                        onChange={onCheckboxChange}
                        type="checkbox"
                        value={option.value}
                      />
                      <span>{option.label}</span>
                    </label>
                  ))}
                </div>
              ) : null}

              {question.input === "select" ? (
                <select
                  aria-label="Service location"
                  className={styles.select}
                  onChange={onSelectChange}
                  value={selected(question.field)}
                >
                  <option disabled value="">
                    Choose the service location
                  </option>
                  {question.options.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              ) : null}

              {touched && !valid ? (
                <p className={styles.error} id={errorId} role="alert">
                  Choose an answer before continuing.
                </p>
              ) : null}
            </fieldset>

            <div className={styles.navigation}>
              <button
                className={styles.secondaryButton}
                disabled={check.currentStep === 1}
                onClick={goBack}
                type="button"
              >
                Back
              </button>
              <button
                className={styles.primaryButton}
                disabled={!valid}
                type="submit"
              >
                Continue
              </button>
            </div>
          </form>
        </>
      )}

      <nav aria-label="Guided check actions" className={styles.utility}>
        <HumanHelpLink />
        <button
          className={styles.textButton}
          onClick={() => restartRef.current?.showModal()}
          type="button"
        >
          Start over
        </button>
      </nav>

      <dialog
        aria-labelledby="restart-heading"
        className={styles.dialog}
        onCancel={cancelRestart}
        ref={restartRef}
      >
        <h2 id="restart-heading">Start over?</h2>
        <p>This clears the answers in this browser tab.</p>
        <div className={styles.actions}>
          <button
            className={styles.destructiveButton}
            onClick={confirmRestart}
            type="button"
          >
            Clear and restart
          </button>
          <button
            className={styles.secondaryButton}
            onClick={() => restartRef.current?.close()}
            type="button"
          >
            Keep my answers
          </button>
        </div>
      </dialog>
    </div>
  );
}
