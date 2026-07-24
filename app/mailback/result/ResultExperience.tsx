"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnswerSummary } from "../_components/AnswerSummary";
import { HumanHelpLink } from "../_components/MailbackFrame";
import type { GuidedFitState } from "../_lib/contracts";
import {
  RESULT_COPY,
  RESULT_LIMIT,
} from "../_lib/copy";
import { editStepForResult } from "../_lib/guided-state";
import {
  clearJourneyState,
  readGuidedFitState,
  writeFitEditState,
  writeNotice,
} from "../_lib/storage";
import styles from "../mailback.module.css";

export default function ResultExperience() {
  const router = useRouter();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [fitState, setFitState] = useState<GuidedFitState | null>(null);

  useEffect(() => {
    const stored = readGuidedFitState();
    if (!stored.state) {
      if (stored.invalid) {
        sessionStorage.removeItem("medpro.mailback.fit.v1");
      }
      writeNotice("We need your answers before we can show a result.");
      router.replace("/mailback/check");
      return;
    }
    setFitState(stored.state);
  }, [router]);

  useEffect(() => {
    if (fitState) headingRef.current?.focus();
  }, [fitState]);

  if (!fitState) {
    return (
      <p aria-live="polite" className={styles.status}>
        Reviewing your answers…
      </p>
    );
  }

  const copy = RESULT_COPY[fitState.result.resultCategory];
  const resultQuery = fitState.result.resultCategory;

  const editAnswers = () => {
    writeFitEditState(fitState, editStepForResult(fitState));
    window.location.assign("/mailback/check");
  };

  const confirmRestart = () => {
    clearJourneyState();
    dialogRef.current?.close();
    window.location.assign("/mailback/check");
  };

  return (
    <div className={styles.readingColumn}>
      <section
        aria-labelledby="result-heading"
        className={`${styles.panel} ${styles.resultPanel}`}
      >
        <p className={styles.eyebrow}>Your likely next step</p>
        <h1 id="result-heading" ref={headingRef} tabIndex={-1}>
          {copy.heading}
        </h1>
        <p className={styles.lead}>{copy.body}</p>

        <div className={styles.reasonBlock}>
          <h2>Why you received this result</h2>
          <ul>
            {fitState.result.customerReasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </div>

        <p className={styles.limitation}>{RESULT_LIMIT}</p>
        <div className={styles.actions}>
          <Link
            className={styles.primaryButton}
            href={`/mailback/request?result=${resultQuery}`}
          >
            {copy.primary}
          </Link>
          <button
            className={styles.secondaryButton}
            onClick={editAnswers}
            type="button"
          >
            Edit my answers
          </button>
        </div>
      </section>

      <AnswerSummary
        fitState={fitState}
        onStartOver={() => dialogRef.current?.showModal()}
      />
      <div className={styles.helpRow}>
        <HumanHelpLink />
      </div>

      <dialog
        aria-labelledby="restart-heading"
        className={styles.dialog}
        ref={dialogRef}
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
            onClick={() => dialogRef.current?.close()}
            type="button"
          >
            Keep my answers
          </button>
        </div>
      </dialog>
    </div>
  );
}
