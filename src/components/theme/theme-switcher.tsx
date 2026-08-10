"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Palette } from "lucide-react";

import { useThemeStore } from "@/lib/store/theme-store";
import { THEMES } from "@/lib/themes";
import { cn } from "@/lib/utils";

export function ThemeSwitcher() {
  const [open, setOpen] = useState(false);
  const themeId = useThemeStore((state) => state.themeId);
  const setTheme = useThemeStore((state) => state.setTheme);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-10 items-center gap-2 rounded-xl border border-line/70 bg-elevated/60 px-3 text-sm text-ink transition hover:bg-elevated"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Change colour theme"
      >
        <Palette className="h-4 w-4 text-accent" />
        <span className="hidden sm:inline">Theme</span>
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            role="listbox"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-line/70 bg-surface/95 p-2 shadow-2xl backdrop-blur-xl"
          >
            {THEMES.map((theme) => (
              <button
                key={theme.id}
                type="button"
                role="option"
                aria-selected={theme.id === themeId}
                onClick={() => {
                  setTheme(theme.id);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-elevated/80",
                  theme.id === themeId && "bg-elevated",
                )}
              >
                <span
                  className="h-8 w-8 shrink-0 rounded-lg border border-white/10"
                  style={{ backgroundImage: theme.backgroundGradient }}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">{theme.name}</span>
                  <span className="block truncate text-xs text-subtle">{theme.tagline}</span>
                </span>
                {theme.id === themeId ? <Check className="h-4 w-4 text-accent" /> : null}
              </button>
            ))}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
