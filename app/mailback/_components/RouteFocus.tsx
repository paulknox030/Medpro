"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

export function RouteFocus() {
  const pathname = usePathname();

  useEffect(() => {
    const storageKey = "medpro.mailback.focus-path.v1";
    const previousPath = sessionStorage.getItem(storageKey);
    sessionStorage.setItem(storageKey, pathname);

    if (!previousPath || previousPath === pathname) return;

    const heading = document.querySelector<HTMLElement>("#main-content h1");

    if (!heading) return;

    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }, [pathname]);

  return null;
}
