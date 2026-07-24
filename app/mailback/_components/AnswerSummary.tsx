"use client";

import type { GuidedFitState } from "../_lib/contracts";
import { ANSWER_ROWS } from "../_lib/copy";
import { writeFitEditState } from "../_lib/storage";
import styles from "../mailback.module.css";

export function AnswerSummary({
  fitState,
  onStartOver,
}: {
  fitState: GuidedFitState;
  onStartOver?: () => void;
}) {
  const edit = (step: number) => {
    writeFitEditState(fitState, step);
    window.location.assign("/mailback/check");
  };

  return (
    <section aria-labelledby="answer-summary-heading" className={styles.section}>
      <div className={styles.sectionHeadingRow}>
        <h2 id="answer-summary-heading">Your answers</h2>
        {onStartOver ? (
          <button
            className={styles.textButton}
            onClick={onStartOver}
            type="button"
          >
            Start over
          </button>
        ) : null}
      </div>
      <dl className={styles.answerList}>
        {ANSWER_ROWS.map((row) => (
          <div className={styles.answerRow} key={row.key}>
            <div>
              <dt>{row.label}</dt>
              <dd>{row.format(fitState.answers[row.key])}</dd>
            </div>
            <button
              aria-label={`Edit ${row.label.toLowerCase()}`}
              className={styles.textButton}
              onClick={() => edit(row.step)}
              type="button"
            >
              Edit
            </button>
          </div>
        ))}
      </dl>
    </section>
  );
}
