"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ConfirmationState } from "../_lib/contracts";
import {
  clearJourneyState,
  readConfirmationState,
} from "../_lib/storage";
import styles from "../mailback.module.css";

export default function ConfirmationExperience({
  supportUrl,
}: {
  supportUrl: string | null;
}) {
  const router = useRouter();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const announcedRef = useRef(false);
  const [state, setState] = useState<ConfirmationState | null>(null);
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    const confirmation = readConfirmationState();
    if (!confirmation) {
      router.replace("/mailback/request");
      return;
    }
    setState(confirmation);
  }, [router]);

  useEffect(() => {
    if (!state) return;
    headingRef.current?.focus();
    if (!announcedRef.current) {
      setAnnouncement(
        state.mode === "DEMO"
          ? "Demo complete—nothing was submitted"
          : "Your request has been sent for review",
      );
      announcedRef.current = true;
    }
  }, [state]);

  if (!state) {
    return (
      <p aria-live="polite" className={styles.status}>
        Loading the Mailback check…
      </p>
    );
  }

  const demo = state.mode === "DEMO";
  return (
    <div className={styles.readingColumn}>
      <section
        aria-labelledby="confirmation-heading"
        className={`${styles.panel} ${styles.confirmationPanel}`}
      >
        <p className={styles.eyebrow}>
          {demo ? "Demonstration only" : "Request confirmation"}
        </p>
        <h1 id="confirmation-heading" ref={headingRef} tabIndex={-1}>
          {demo
            ? "Demo complete—nothing was submitted"
            : "Your request has been sent for review"}
        </h1>
        <p className={styles.lead}>
          {demo
            ? "This screen represents the confirmation a customer would see after a successful pilot submission. The demo did not send or store real customer data."
            : "A MedPro specialist will use the information you provided to confirm the appropriate next step and contact you using your selected method."}
        </p>
        <p className={styles.reference}>
          <strong>{demo ? "Demo reference" : "Request reference"}:</strong>{" "}
          <span>{state.referenceId}</span>
        </p>
        {!demo ? (
          <p className={styles.limitation}>
            This confirmation does not approve a product, service, shipping
            method, or compliance determination.
          </p>
        ) : null}
        <div className={styles.actions}>
          {demo ? (
            <>
              <button
                className={styles.primaryButton}
                onClick={() => {
                  clearJourneyState();
                  window.location.assign("/mailback/check");
                }}
                type="button"
              >
                Run another scenario
              </button>
              <Link className={styles.secondaryButton} href="/mailback">
                Return to Mailback
              </Link>
            </>
          ) : (
            <>
              <Link className={styles.primaryButton} href="/mailback">
                Return to Mailback
              </Link>
              {supportUrl ? (
                <a className={styles.secondaryButton} href={supportUrl}>
                  Existing customer support
                </a>
              ) : null}
            </>
          )}
        </div>
      </section>
      <p aria-live="polite" className={styles.srOnly}>
        {announcement}
      </p>
    </div>
  );
}
