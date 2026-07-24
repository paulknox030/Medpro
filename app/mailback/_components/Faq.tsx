"use client";

import { useId, useState } from "react";
import type { ReactNode } from "react";
import styles from "../mailback.module.css";

const faqItems = [
  {
    question: "What is Mailback?",
    answer:
      "Mailback is a disposal service model that may use an approved return-shipping system instead of scheduled pickup. Available options and eligibility must be confirmed for your situation.",
  },
  {
    question: "Will this tool recommend a specific container?",
    answer:
      "No. This version identifies the likely service path and sends your context to a specialist. It does not recommend a product or container.",
  },
  {
    question: "Will I see pricing?",
    answer:
      "No. Current pricing and included services must be confirmed before they are shown here.",
  },
  {
    question: "Does the result mean my business is approved?",
    answer:
      "No. The result is general guidance based on your answers. A specialist must confirm the final path.",
  },
] as const;

export function Faq({ supportUrl }: { supportUrl: string }) {
  const prefix = useId();
  const [openItems, setOpenItems] = useState<Set<number>>(new Set());

  function toggleItem(index: number) {
    setOpenItems((current) => {
      const next = new Set(current);

      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }

      return next;
    });
  }

  function renderItem(
    question: string,
    answer: ReactNode,
    index: number,
  ) {
    const isOpen = openItems.has(index);
    const buttonId = `${prefix}-faq-button-${index}`;
    const panelId = `${prefix}-faq-panel-${index}`;

    return (
      <div className={styles.faqItem} key={question}>
        <h3>
          <button
            aria-controls={panelId}
            aria-expanded={isOpen}
            className={styles.accordionButton}
            id={buttonId}
            onClick={() => toggleItem(index)}
            type="button"
          >
            <span>{question}</span>
            <span aria-hidden="true" className={styles.accordionIcon}>
              {isOpen ? "−" : "+"}
            </span>
          </button>
        </h3>
        <div
          aria-labelledby={buttonId}
          className={styles.faqPanel}
          hidden={!isOpen}
          id={panelId}
          role="region"
        >
          {answer}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.faqList}>
      {faqItems.map((item, index) =>
        renderItem(item.question, <p>{item.answer}</p>, index),
      )}
      {renderItem(
        "I already use MedPro Mailback. Where do I go?",
        <p>
          Use{" "}
          <a className={styles.targetLink} href={supportUrl}>
            Existing customer support
          </a>{" "}
          for tracking, documents, replacement, reorder, or other account help.
        </p>,
        faqItems.length,
      )}
    </div>
  );
}
