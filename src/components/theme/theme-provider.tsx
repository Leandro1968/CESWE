"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";

import { useThemeStore } from "@/lib/store/theme-store";
import { getTheme } from "@/lib/themes";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const themeId = useThemeStore((state) => state.themeId);
  const theme = getTheme(themeId);

  useEffect(() => {
    const root = document.documentElement;
    Object.entries(theme.vars).forEach(([key, value]) => root.style.setProperty(key, value));
    root.style.setProperty("--page-gradient", theme.backgroundGradient);
    root.style.setProperty("--accent-gradient", theme.accentGradient);
    root.dataset.theme = theme.id;
  }, [theme]);

  return (
    <>
      <AnimatePresence mode="wait">
        <motion.div
          key={theme.id}
          aria-hidden
          className="pointer-events-none fixed inset-0 -z-10"
          style={{ backgroundImage: theme.backgroundGradient }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: "easeInOut" }}
        />
      </AnimatePresence>
      {children}
    </>
  );
}

export function useActiveTheme() {
  const themeId = useThemeStore((state) => state.themeId);
  return getTheme(themeId);
}
