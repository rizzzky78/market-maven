"use client";

import type { ModelOverride } from "@/lib/types/ai";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type ModelPickerState = {
  /** The model picked in the composer, or `null` for Maven's default models */
  selection: ModelOverride | null;
  setSelection: (selection: ModelOverride | null) => void;
};

/**
 * Model picked in the composer, kept per browser. Sent as `modelOverride`
 * with every chat request.
 */
export const useModelPickerStore = create<ModelPickerState>()(
  persist(
    (set) => ({
      selection: null,
      setSelection: (selection) => set({ selection }),
    }),
    {
      name: "maven-model-picker",
      storage: createJSONStorage(() => localStorage),
      partialize: ({ selection }) => ({ selection }),
    }
  )
);
