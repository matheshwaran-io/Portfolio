"use client";

import { useSyncExternalStore } from "react";

export type Theme = "dark" | "light";

const root = () => document.documentElement;
export const getTheme = (): Theme => (root().dataset.theme === "light" ? "light" : "dark");

function watch(change: () => void) {
  const seen = new MutationObserver(change);
  seen.observe(root(), { attributeFilter: ["data-theme"] });
  return () => seen.disconnect();
}

/** `data-theme` on <html> is the one place that says which theme is on. */
export const useTheme = () => useSyncExternalStore(watch, getTheme, () => "dark" as const);
