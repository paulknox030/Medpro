import styles from "../mailback.module.css";

export function Footer({
  contactUrl,
  corporateUrl,
  supportUrl,
}: {
  contactUrl: string;
  corporateUrl: string;
  supportUrl: string;
}) {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <div>
          <p className={styles.footerName}>MedPro Mailback</p>
          <p className={styles.footerStatement}>
            This experience provides general guidance and does not make a legal,
            regulatory, or compliance determination.
          </p>
        </div>
        <nav aria-label="Footer" className={styles.footerNav}>
          <a className={styles.footerLink} href={corporateUrl}>
            MedPro Disposal
          </a>
          <a className={styles.footerLink} href={contactUrl}>
            Contact MedPro
          </a>
          <a className={styles.footerLink} href={supportUrl}>
            Existing customer support
          </a>
        </nav>
      </div>
    </footer>
  );
}
