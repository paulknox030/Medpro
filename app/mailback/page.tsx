import type { Metadata } from "next";
import Link from "next/link";
import { Faq } from "./_components/Faq";
import { MailbackFrame } from "./_components/MailbackFrame";
import { getFoundationConfig } from "./_lib/foundation-config";
import styles from "./mailback.module.css";

export const metadata: Metadata = {
  title: "Mailback Service-Path Check | MedPro Disposal",
  description:
    "Answer a few questions and identify the likely next step for a MedPro Mailback or related disposal request.",
};

const orientationCards = [
  {
    title: "Describe the need",
    body: "Tell us the general waste category and service situation. Do not enter patient or medical-record information.",
  },
  {
    title: "See the likely path",
    body: "Your result will be Likely Mailback, Likely another service path, or Needs human review.",
  },
  {
    title: "Keep your context",
    body: "If you request help, your answers move with the request so a specialist can pick up where you left off.",
  },
] as const;

const processSteps = [
  {
    title: "Answer the guided questions",
    body: "The check uses only the answers you select.",
  },
  {
    title: "Review the result and reasons",
    body: "You will see why the result appeared and what still needs confirmation.",
  },
  {
    title: "Send the context for review",
    body: "A MedPro specialist confirms the appropriate product or service outside this tool.",
  },
] as const;

export default function MailbackLandingPage() {
  const config = getFoundationConfig();

  return (
    <MailbackFrame>
      <section className={styles.hero}>
        <div className={styles.container}>
          <div className={styles.readingColumn}>
            <p className={styles.eyebrow}>MedPro Mailback</p>
            <h1>Find the right disposal path for your business</h1>
            <p className={styles.lead}>
              Answer a few questions about what you need to dispose of, how
              often you need service, and where you are located. We’ll show you
              the most likely next step and route anything uncertain to a
              specialist.
            </p>
            <div className={styles.actions}>
              <Link
                className={styles.primaryButton}
                href="/mailback/check"
              >
                Check my options
              </Link>
              <Link
                className={styles.secondaryButton}
                href="/mailback/request?mode=direct"
              >
                Talk to a specialist
              </Link>
            </div>
            <p className={styles.quotePrompt}>
              Already received a quote?{" "}
              <Link className={styles.textLink} href="/mailback/quote">
                Learn more about your recommended Mailback system
                <span aria-hidden="true"> →</span>
              </Link>
            </p>
            <p className={styles.heroLimit}>
              This tool provides general guidance. It does not determine legal
              or regulatory compliance, product eligibility, or final service
              fit.
            </p>
          </div>
        </div>
      </section>

      <section className={styles.contentSection}>
        <div className={styles.container}>
          <div className={`${styles.sectionHeading} ${styles.readingColumn}`}>
            <h2>Start with the need—not a product</h2>
            <p className={styles.lead}>
              Mailback is one possible service model for regulated waste
              disposal. The right path can depend on the material, service
              frequency, number of locations, urgency, and operating
              requirements.
            </p>
          </div>
          <div className={styles.cardGrid}>
            {orientationCards.map((card) => (
              <article className={styles.card} key={card.title}>
                <h3>{card.title}</h3>
                <p>{card.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        className={`${styles.contentSection} ${styles.alternateSection}`}
        id="how-it-works"
      >
        <div className={styles.container}>
          <div className={`${styles.sectionHeading} ${styles.readingColumn}`}>
            <h2>How it works</h2>
          </div>
          <div className={styles.cardGrid}>
            {processSteps.map((step, index) => (
              <article
                className={`${styles.card} ${styles.numberedCard}`}
                key={step.title}
              >
                <span aria-hidden="true" className={styles.cardNumber}>
                  {index + 1}
                </span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.contentSection}>
        <div className={styles.container}>
          <div className={`${styles.limitationPanel} ${styles.readingColumn}`}>
            <h2>A likely path is not a final determination</h2>
            <p>
              The result is designed to organize your request and point you
              toward the right conversation. Availability, handling
              requirements, pricing, product details, and service fit must be
              confirmed by MedPro.
            </p>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="faq-heading"
        className={`${styles.contentSection} ${styles.alternateSection}`}
      >
        <div className={styles.container}>
          <div className={`${styles.sectionHeading} ${styles.readingColumn}`}>
            <h2 id="faq-heading">Frequently asked questions</h2>
          </div>
          <div className={styles.readingColumn}>
            <Faq supportUrl={config.destinations.support} />
          </div>
        </div>
      </section>
    </MailbackFrame>
  );
}
