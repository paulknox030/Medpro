"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import styles from "./mailback.module.css";

export default function MailbackError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    console.error("Mailback route failed to render.", error);
    headingRef.current?.focus();
  }, [error]);

  return (
    <main className={styles.main} id="main-content">
      <div className={`${styles.container} ${styles.routeShell}`}>
        <div className={styles.readingColumn}>
          <h1 ref={headingRef} tabIndex={-1}>
            The Mailback check could not load
          </h1>
          <p>Return to Mailback or Contact MedPro.</p>
          <div className={styles.actions}>
            <button
              className={styles.primaryButton}
              onClick={reset}
              type="button"
            >
              Try again
            </button>
            <Link className={styles.secondaryButton} href="/mailback">
              Return to Mailback
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
