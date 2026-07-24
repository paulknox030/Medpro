"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import styles from "../mailback.module.css";
import { Logo } from "./Logo";

export function Header({
  logoUrl,
  supportUrl,
}: {
  logoUrl: string;
  supportUrl: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      firstLinkRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  function closeMenu(restoreFocus = true) {
    setOpen(false);
    if (restoreFocus) {
      window.requestAnimationFrame(() => menuButtonRef.current?.focus());
    }
  }

  const drawerLinks = (
    <>
      <Link
        className={styles.navLink}
        href="/mailback#how-it-works"
        onClick={() => setOpen(false)}
        ref={firstLinkRef}
      >
        How it works
      </Link>
      <Link
        aria-current={pathname === "/mailback/check" ? "page" : undefined}
        className={styles.navLink}
        href="/mailback/check"
        onClick={() => setOpen(false)}
      >
        Check my options
      </Link>
      <a
        className={styles.navLink}
        href={supportUrl}
        onClick={() => setOpen(false)}
      >
        Existing customer support
      </a>
    </>
  );

  return (
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <Link
          aria-current={pathname === "/mailback" ? "page" : undefined}
          aria-label="MedPro Disposal Mailback home"
          className={styles.brand}
          href="/mailback"
        >
          <Logo src={logoUrl} />
        </Link>
        <nav aria-label="Primary" className={styles.desktopNav}>
          <Link className={styles.navLink} href="/mailback#how-it-works">
            How it works
          </Link>
          <Link
            aria-current={pathname === "/mailback/check" ? "page" : undefined}
            className={styles.navLink}
            href="/mailback/check"
          >
            Check my options
          </Link>
          <a className={styles.navLink} href={supportUrl}>
            Existing customer support
          </a>
        </nav>
        <button
          aria-expanded={open}
          aria-haspopup="dialog"
          className={styles.menuButton}
          onClick={() => setOpen(true)}
          ref={menuButtonRef}
          type="button"
        >
          Open menu
        </button>
      </div>

      <dialog
        aria-labelledby="mobile-menu-title"
        className={styles.drawer}
        onCancel={(event) => {
          event.preventDefault();
          closeMenu();
        }}
        onClose={() => setOpen(false)}
        ref={dialogRef}
      >
        <div className={styles.drawerInner}>
          <div className={styles.drawerHeader}>
            <p className={styles.drawerTitle} id="mobile-menu-title">
              Navigation
            </p>
            <button
              className={styles.menuButton}
              onClick={() => closeMenu()}
              type="button"
            >
              Close menu
            </button>
          </div>
          <nav aria-label="Primary mobile" className={styles.mobileNav}>
            {drawerLinks}
          </nav>
        </div>
      </dialog>
    </header>
  );
}
