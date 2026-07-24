import type { Metadata } from "next";
import Link from "next/link";
import { MailbackFrame } from "../_components/MailbackFrame";
import { getFoundationConfig } from "../_lib/foundation-config";
import styles from "./quote.module.css";

export const metadata: Metadata = {
  title: "Move Forward With Your Mailback Quote | MedPro Disposal",
  description:
    "Review what your MedPro Mailback quote includes, see how the return process works, and confirm that you are ready to move forward.",
};

const readyHref =
  "/mailback/request?mode=direct&source=POST_QUOTE_READY";

const valueItems = [
  "Prepaid return shipping",
  "Purchase only when needed",
  "No contracts or monthly fees",
  "Certificate of destruction",
] as const;

const benefits = [
  {
    title: "Buy on your schedule",
    body: "Purchase a system when you need one, without adding a scheduled pickup contract.",
    icon: "calendar",
  },
  {
    title: "Know what is included",
    body: "No monthly, pickup or fuel fees. Your specialist-provided quote remains the source for your exact configuration.",
    icon: "receipt",
  },
  {
    title: "Return it with confidence",
    body: "Follow the included instructions and use the prepaid return shipping for the applicable system.",
    icon: "return",
  },
  {
    title: "Keep the documentation",
    body: "Compliance tracking, notifications and a certificate of destruction help close the loop.",
    icon: "document",
  },
  {
    title: "Choose the right scale",
    body: "Multiple system sizes support smaller through larger-volume needs.",
    icon: "scale",
  },
  {
    title: "Use the service that fits",
    body: "Mailback is a practical option when traditional recurring pickup is more service than your business needs.",
    icon: "fit",
  },
] as const;

const processSteps = [
  {
    title: "Receive your system",
    body: "MedPro ships the appropriate Mailback system and return materials.",
  },
  {
    title: "Use or fill the system",
    body: "Follow the instructions for your quoted system and eligible waste.",
  },
  {
    title: "Prepare the prepaid return",
    body: "When ready, close and prepare the package using the included return materials.",
  },
  {
    title: "Track completion",
    body: "MedPro provides compliance tracking, notifications and a certificate of destruction.",
  },
] as const;

const includedItems = [
  "The applicable container or return system",
  "Outbound shipping",
  "Prepaid return shipping",
  "Return instructions and applicable manifest materials",
  "Compliance tracking and notifications",
  "Certificate of destruction",
] as const;

const comparisonRows = [
  {
    category: "How you purchase",
    mailback: "Purchase as needed",
    pickup: "Recurring service schedule",
  },
  {
    category: "Service structure",
    mailback: "No monthly contract",
    pickup: "Ongoing service agreement",
  },
  {
    category: "How waste returns",
    mailback: "Prepaid return shipping",
    pickup: "Scheduled truck pickup",
  },
  {
    category: "Container model",
    mailback: "Multiple system sizes",
    pickup: "Recurring container service",
  },
  {
    category: "Often a fit for",
    mailback: "Lower or predictable volume",
    pickup: "Higher-volume recurring needs",
  },
] as const;

const productGroups = [
  {
    kicker: "Dedicated sharps systems",
    title: "Loose sharps and syringe waste",
    body: "One-quart and two-gallon Sharps Disposal Systems are designed for sharps and syringe waste.",
  },
  {
    kicker: "Return systems",
    title: "Closed sharps containers",
    body: "Five-, eighteen- and twenty-eight-gallon systems can accommodate closed sharps containers.",
  },
  {
    kicker: "Medical waste systems",
    title: "Eligible medical waste",
    body: "Quoted systems support eligible medical waste across smaller through larger-volume requirements.",
  },
] as const;

const faqs = [
  {
    question: "What does my quoted price include?",
    answer:
      "Your specialist-provided quote is authoritative for your exact system. Mailback systems can include the applicable container or return system, outbound shipping, prepaid return shipping, return instructions and applicable manifest materials, compliance tracking, notifications, and a certificate of destruction. Exact contents differ by product.",
  },
  {
    question: "Are there contracts or monthly fees?",
    answer:
      "Mailback systems can be purchased as needed without a recurring pickup contract, monthly fees, pickup fees or fuel fees.",
  },
  {
    question: "How do I return the system?",
    answer:
      "When the quoted system is ready, close and prepare it according to the included instructions and use the applicable prepaid return shipping materials. Weight limits apply, and overweight fees may apply.",
  },
  {
    question: "What documentation will I receive?",
    answer:
      "Mailback supports compliance tracking and notifications, followed by a certificate of destruction when the process is complete.",
  },
  {
    question: "Can loose sharps go directly into every Mailback system?",
    answer:
      "No. Loose sharps must go into a dedicated sharps container. They cannot be placed directly into the five-, eighteen- or twenty-eight-gallon return systems.",
  },
  {
    question: "What if I have questions about my quoted system?",
    answer:
      "Use the specialist contact option below. Product eligibility, exact configuration, capacity estimates and any location-specific availability should be confirmed against your specialist’s quote.",
  },
  {
    question: "What happens after I say I am ready?",
    answer:
      "You will enter the existing MedPro request workflow with post-quote context already attached. Share your contact details, and MedPro can continue the process using your existing quote. You will not be sent through the guided assessment.",
  },
] as const;

type IconName = (typeof benefits)[number]["icon"];

function BenefitIcon({ name }: { name: IconName }) {
  const paths: Record<IconName, React.ReactNode> = {
    calendar: (
      <>
        <path d="M7 3v4M17 3v4M4 9h16" />
        <rect x="4" y="5" width="16" height="16" rx="2" />
        <path d="m9 15 2 2 4-5" />
      </>
    ),
    receipt: (
      <>
        <path d="M6 3v18l3-2 3 2 3-2 3 2V3l-3 2-3-2-3 2-3-2Z" />
        <path d="M9 10h6M9 14h4" />
      </>
    ),
    return: (
      <>
        <path d="M5 8h10a5 5 0 0 1 0 10h-3" />
        <path d="m8 4-4 4 4 4" />
      </>
    ),
    document: (
      <>
        <path d="M6 3h8l4 4v14H6z" />
        <path d="M14 3v5h5M9 13h6M9 17h4" />
      </>
    ),
    scale: (
      <>
        <rect x="4" y="11" width="5" height="10" rx="1" />
        <rect x="10" y="7" width="5" height="14" rx="1" />
        <rect x="16" y="3" width="5" height="18" rx="1" />
      </>
    ),
    fit: (
      <>
        <path d="M4 12h5l2-6 4 12 2-6h3" />
        <circle cx="4" cy="12" r="2" />
        <circle cx="20" cy="12" r="2" />
      </>
    ),
  };

  return (
    <svg
      aria-hidden="true"
      className={styles.benefitIcon}
      fill="none"
      viewBox="0 0 24 24"
    >
      <g
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      >
        {paths[name]}
      </g>
    </svg>
  );
}

export default function MailbackQuotePage() {
  const config = getFoundationConfig();

  return (
    <MailbackFrame>
      <section className={styles.hero}>
        <div className={styles.container}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>Your MedPro Mailback quote</p>
            <h1>
              The simpler way to handle medical waste—
              <span>without another pickup contract</span>
            </h1>
            <p className={styles.heroLead}>
              Your MedPro specialist has already helped you identify the right
              system. Mailback gives you a straightforward way to package and
              return eligible waste for destruction—with prepaid return
              shipping, compliance tracking and documentation included.
            </p>
            <div className={styles.heroActions}>
              <Link className={styles.primaryButton} href={readyHref}>
                Move forward with my quote
                <span aria-hidden="true">→</span>
              </Link>
              <a className={styles.secondaryButton} href="#how-mailback-works">
                See how Mailback works
              </a>
            </div>
            <p className={styles.reassurance}>
              <span aria-hidden="true">✓</span>
              Your recommendation is complete. No assessment is required.
            </p>
          </div>

          <div aria-hidden="true" className={styles.heroVisual}>
            <div className={styles.quoteCard}>
              <div className={styles.quoteCardHeader}>
                <span className={styles.statusDot} />
                <span>Specialist recommended</span>
              </div>
              <div className={styles.packageScene}>
                <div className={styles.returnBox}>
                  <span>MEDPRO</span>
                  <strong>MAILBACK</strong>
                  <i />
                </div>
                <div className={styles.documentSheet}>
                  <span />
                  <span />
                  <span />
                  <b>✓</b>
                </div>
              </div>
              <div className={styles.quoteChecklist}>
                <span>System selected</span>
                <span>Return shipping included</span>
                <span>Documentation included</span>
              </div>
            </div>
            <div className={styles.orbitBadge}>
              <strong>One</strong>
              <span>straightforward process</span>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Mailback value" className={styles.valueStrip}>
        <div className={styles.valueGrid}>
          {valueItems.map((item) => (
            <div className={styles.valueItem} key={item}>
              <span aria-hidden="true">✓</span>
              <strong>{item}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionContainer}>
          <div className={styles.sectionIntro}>
            <p className={styles.eyebrow}>Built around your business</p>
            <h2>Why businesses choose Mailback</h2>
            <p>
              A complete return-and-documentation process, without adding
              recurring service when you do not need it.
            </p>
          </div>
          <div className={styles.benefitGrid}>
            {benefits.map((benefit) => (
              <article className={styles.benefitCard} key={benefit.title}>
                <BenefitIcon name={benefit.icon} />
                <h3>{benefit.title}</h3>
                <p>{benefit.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        className={`${styles.section} ${styles.processSection}`}
        id="how-mailback-works"
      >
        <div className={styles.sectionContainer}>
          <div className={styles.sectionIntro}>
            <p className={styles.eyebrow}>From arrival to documentation</p>
            <h2>How Mailback works</h2>
            <p>
              Your system arrives with the materials you need for a clear
              return process.
            </p>
          </div>
          <ol className={styles.processGrid}>
            {processSteps.map((step, index) => (
              <li className={styles.processStep} key={step.title}>
                <div className={styles.stepNumber}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                </div>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={styles.section}>
        <div className={`${styles.sectionContainer} ${styles.includedLayout}`}>
          <div className={styles.includedCopy}>
            <p className={styles.eyebrow}>A complete return system</p>
            <h2>What can be included</h2>
            <p>
              Mailback is more than a container. It brings the return materials,
              tracking and documentation into one coordinated service.
            </p>
            <p className={styles.carefulNote}>
              Exact contents vary by product. Your specialist’s quote confirms
              the configuration selected for your business.
            </p>
          </div>
          <ul className={styles.includedList}>
            {includedItems.map((item) => (
              <li key={item}>
                <span aria-hidden="true">✓</span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={`${styles.section} ${styles.comparisonSection}`}>
        <div className={styles.sectionContainer}>
          <div className={styles.sectionIntro}>
            <p className={styles.eyebrow}>Two valid service models</p>
            <h2>Mailback versus recurring pickup</h2>
            <p>
              The best model depends on how your business generates waste. Your
              specialist recommended Mailback based on the needs discussed with
              you.
            </p>
          </div>
          <div
            aria-label="Comparison of Mailback and recurring pickup"
            className={styles.comparisonTable}
            role="table"
          >
            <div className={styles.comparisonHeader} role="row">
              <span role="columnheader">Compare</span>
              <span role="columnheader">Mailback</span>
              <span role="columnheader">Recurring pickup</span>
            </div>
            {comparisonRows.map((row) => (
              <div className={styles.comparisonRow} key={row.category} role="row">
                <strong role="rowheader">{row.category}</strong>
                <span className={styles.mailbackCell} role="cell">
                  <i aria-hidden="true">✓</i>
                  {row.mailback}
                </span>
                <span role="cell">{row.pickup}</span>
              </div>
            ))}
          </div>
          <p className={styles.comparisonNote}>
            Higher-volume or frequently recurring needs may be better served by
            MedPro’s pickup services. Both options remain available for the
            customers they fit best.
          </p>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionContainer}>
          <div className={styles.sectionIntro}>
            <p className={styles.eyebrow}>Confidence in the recommendation</p>
            <h2>Systems for different waste needs</h2>
            <p>
              MedPro offers multiple Mailback configurations. Your quote—not
              this page—determines the exact product and eligible materials.
            </p>
          </div>
          <div className={styles.productGrid}>
            {productGroups.map((group, index) => (
              <article className={styles.productCard} key={group.title}>
                <div
                  aria-hidden="true"
                  className={`${styles.productSilhouette} ${styles[`product${index + 1}`]}`}
                >
                  <span />
                  <i />
                </div>
                <p>{group.kicker}</p>
                <h3>{group.title}</h3>
                <p>{group.body}</p>
              </article>
            ))}
          </div>
          <div className={styles.safetyNote}>
            <strong>Good to know</strong>
            <p>
              Loose sharps cannot go directly into the five-, eighteen- or
              twenty-eight-gallon return systems. The twenty-eight-gallon system
              is not available in Florida. Capacity is estimated from container
              dimensions and is never guaranteed; weight limits apply and
              overweight fees may apply.
            </p>
          </div>
        </div>
      </section>

      <section className={`${styles.section} ${styles.faqSection}`}>
        <div className={styles.sectionContainer}>
          <div className={styles.sectionIntro}>
            <p className={styles.eyebrow}>The details buyers ask about</p>
            <h2>Questions about your Mailback quote</h2>
          </div>
          <div className={styles.faqList}>
            {faqs.map((faq) => (
              <details className={styles.faqItem} key={faq.question}>
                <summary>
                  <span>{faq.question}</span>
                  <i aria-hidden="true" />
                </summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.closeSection}>
        <div className={styles.closeInner}>
          <div>
            <p className={styles.closeEyebrow}>Your next step is simple</p>
            <h2>Ready to move forward with your Mailback quote?</h2>
            <p>
              Your specialist has already helped determine the appropriate
              direction. Confirm that you are ready, and MedPro will continue
              the process using your existing quote.
            </p>
          </div>
          <div className={styles.closeActions}>
            <Link className={styles.lightButton} href={readyHref}>
              Yes, I’m ready to move forward
              <span aria-hidden="true">→</span>
            </Link>
            <a className={styles.questionLink} href={config.destinations.contact}>
              I still have a question
            </a>
          </div>
        </div>
      </section>
    </MailbackFrame>
  );
}
