"use client";

import { useSyncExternalStore } from "react";
import {
  type ColorScheme,
  defaultPalette,
  isPalette,
  paletteAttribute as attribute,
  paletteStorageKey as storageKey,
  type PaletteId,
  SCHEMES,
} from "./palette";

const listeners = new Set<() => void>();

const readPalette = (scheme: ColorScheme) => {
  const value = document.documentElement.getAttribute(attribute(scheme));
  return isPalette(scheme, value) ? value : defaultPalette(scheme);
};

const applyPalette = (scheme: ColorScheme, id: string | null) => {
  const root = document.documentElement;
  if (isPalette(scheme, id)) root.setAttribute(attribute(scheme), id);
  else root.removeAttribute(attribute(scheme));
};

/** Persists and applies a theme set for one scheme. */
export const setPalette = (scheme: ColorScheme, id: PaletteId) => {
  if (!isPalette(scheme, id)) return;
  try {
    localStorage.setItem(storageKey(scheme), id);
  } catch {
    /** Storage can be unavailable (private mode, quota); the choice still applies to this page. */
  }
  applyPalette(scheme, id);
  listeners.forEach((listener) => listener());
};

/** Keeps other tabs in sync when the stored set changes. */
const onStorage = (event: StorageEvent) => {
  const scheme = SCHEMES.find((s) => event.key === storageKey(s));
  if (!scheme) return;
  applyPalette(scheme, event.newValue);
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
};

/** Active theme set of a scheme. Server render returns the default set. */
export const usePalette = <S extends ColorScheme>(scheme: S) =>
  useSyncExternalStore(
    subscribe,
    () => readPalette(scheme),
    () => defaultPalette(scheme)
  ) as PaletteId<S>;
