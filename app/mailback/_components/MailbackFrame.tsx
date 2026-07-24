import Link from "next/link";
import type { ReactNode } from "react";
import styles from "../mailback.module.css";
import { getFoundationConfig } from "../_lib/foundation-config";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { RouteFocus } from "./RouteFocus";

export function MailbackFrame({ children }: { children: ReactNode }) {
  const config = getFoundationConfig();

  return (
    <div className={styles.app}>
      <a className={styles.skipLink} href="#main-content">
        Skip to main content
      </a>
      <Header
        logoUrl={config.destinations.logo}
        supportUrl={config.destinations.support}
      />
      <main className={styles.main} id="main-content" tabIndex={-1}>
        {children}
      </main>
      <Footer
        contactUrl={config.destinations.contact}
        corporateUrl={config.destinations.corporate}
        supportUrl={config.destinations.support}
      />
      <RouteFocus />
    </div>
  );
}

export function HumanHelpLink() {
  return (
    <Link className={styles.textLink} href="/mailback/request?mode=direct">
      Prefer to talk to someone?
    </Link>
  );
}
