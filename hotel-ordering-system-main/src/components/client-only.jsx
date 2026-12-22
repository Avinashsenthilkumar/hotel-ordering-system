"use client";
import { Suspense, useSyncExternalStore } from "react";
const none = () => () => {};
/** The guest pages read sessionStorage while rendering, so they render in the browser only. */
export default function ClientOnly({ children }) {
  const mounted = useSyncExternalStore(none, () => true, () => false);
  return mounted ? <Suspense>{children}</Suspense> : null;
}
