"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

import { DEFAULT_THEME_ID, type ThemeId } from "@/lib/themes";

interface ThemeState {
  themeId: ThemeId;
  hydrated: boolean;
  setTheme: (id: ThemeId) => void;
  setHydrated: () => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      themeId: DEFAULT_THEME_ID,
      hydrated: false,
      setTheme: (id) => set({ themeId: id }),
      setHydrated: () => set({ hydrated: true }),
    }),
    {
      name: "ceswe-theme",
      partialize: (state) => ({ themeId: state.themeId }),
      onRehydrateStorage: () => (state) => state?.setHydrated(),
    },
  ),
);
