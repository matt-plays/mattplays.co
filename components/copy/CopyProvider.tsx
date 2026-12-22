"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { makeCopy, type Copy, type CopyValues } from "@/lib/copy/core";

/**
 * The site's copy, for a client component:
 *
 *   const copy = useCopy();
 *   <Button>{copy.t("home_ring_button")}</Button>
 *
 * A client component cannot ask Sanity, so the chrome asks once on the
 * server and hands down what these components need (components/SiteChrome,
 * lib/copy/server.ts `getClientCopy`). Without a provider above it -- a
 * route outside the site's chrome, a test -- `useCopy` still answers, with
 * every line at its default.
 */
const CopyContext = createContext<{ values: CopyValues; editing: boolean }>({ values: {}, editing: false });

export function CopyProvider({
  values,
  editing,
  children,
}: {
  values: CopyValues;
  editing: boolean;
  children: ReactNode;
}) {
  const held = useMemo(() => ({ values, editing }), [values, editing]);
  return <CopyContext.Provider value={held}>{children}</CopyContext.Provider>;
}

export function useCopy(): Copy {
  const { values, editing } = useContext(CopyContext);
  return useMemo(() => makeCopy(values, editing), [values, editing]);
}
