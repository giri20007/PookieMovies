"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export type AppThemeMode = "light" | "dark";

const STORAGE_KEY = "pkm-getapp-mode";

interface ThemeContextValue {
  mode: AppThemeMode;
  isDark: boolean;
  setMode: (next: AppThemeMode) => void;
  toggleMode: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: "light",
  isDark: false,
  setMode: () => {},
  toggleMode: () => {},
});

function applyThemeToDocument(mode: AppThemeMode) {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-winter-mode", mode);
  document.documentElement.setAttribute("data-app-theme", mode);
  const metaTheme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute("content", mode === "dark" ? "#8b2d52" : "#b54572");
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<AppThemeMode>("light");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "dark" || saved === "light") {
        setModeState(saved);
        applyThemeToDocument(saved);
        return;
      }
    } catch {
      // ignore storage errors
    }
    applyThemeToDocument("light");
  }, []);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && (e.newValue === "light" || e.newValue === "dark")) {
        setModeState(e.newValue);
        applyThemeToDocument(e.newValue);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setMode = useCallback((next: AppThemeMode) => {
    setModeState(next);
    applyThemeToDocument(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleMode = useCallback(() => {
    setModeState((prev) => {
      const next: AppThemeMode = prev === "light" ? "dark" : "light";
      applyThemeToDocument(next);
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  return (
    <ThemeContext.Provider
      value={{ mode, isDark: mode === "dark", setMode, toggleMode }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

/**
 * Shared Fade (Light) / Berry (Dark) sliding Sun/Moon toggle pill.
 * - "floating": fixed top-right corner switch (used on /get-app & legal pages)
 * - "inline": compact switch sized cleanly inside the top Dark Ink Capsule header & onboarding bar
 */
export function ThemeToggle({
  variant = "inline",
  className = "",
}: {
  variant?: "floating" | "inline";
  className?: string;
}) {
  const { isDark, toggleMode } = useTheme();
  const isFloating = variant === "floating";

  return (
    <button
      type="button"
      onClick={toggleMode}
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? "Switch to light Fade theme" : "Switch to dark Berry theme"}
      title={isDark ? "Light mode (Fade)" : "Dark mode (Berry)"}
      className={
        isFloating
          ? `fixed right-4 top-4 z-40 inline-flex h-8 w-[60px] items-center rounded-full border p-0.5 shadow-[0_8px_20px_-6px_rgba(27,10,18,0.45)] transition-colors duration-300 active:scale-95 ${className}`
          : `relative inline-flex h-7 w-[50px] shrink-0 items-center rounded-full border p-0.5 transition-colors duration-300 active:scale-95 ${className}`
      }
      style={{
        backgroundColor: isFloating
          ? "var(--wt-toggle-bg)"
          : "rgba(255, 248, 251, 0.14)",
        borderColor: isFloating
          ? "var(--wt-toggle-border)"
          : "rgba(255, 255, 255, 0.24)",
      }}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute rounded-full shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isFloating ? "left-1 top-1 h-6 w-6" : "left-0.5 top-0.5 h-[22px] w-[22px]"
        }`}
        style={{
          backgroundColor: isFloating ? "var(--wt-toggle-knob)" : "#fffafc",
          transform: isFloating
            ? isDark
              ? "translateX(26px)"
              : "translateX(0px)"
            : isDark
            ? "translateX(22px)"
            : "translateX(0px)",
        }}
      />
      <span
        className={`relative z-10 flex items-center justify-center transition-colors duration-300 ${
          isFloating ? "h-6 w-7" : "h-[22px] w-[22px]"
        }`}
        style={{
          color: !isDark
            ? isFloating
              ? "var(--wt-toggle-icon-active)"
              : "#c8225a"
            : isFloating
            ? "var(--wt-toggle-icon-idle)"
            : "rgba(255, 246, 250, 0.68)",
        }}
      >
        <Sun className={isFloating ? "h-3.5 w-3.5" : "h-3 w-3"} strokeWidth={2.3} />
      </span>
      <span
        className={`relative z-10 flex items-center justify-center transition-colors duration-300 ${
          isFloating ? "h-6 w-7" : "h-[22px] w-[22px]"
        }`}
        style={{
          color: isDark
            ? isFloating
              ? "var(--wt-toggle-icon-active)"
              : "#6d2241"
            : isFloating
            ? "var(--wt-toggle-icon-idle)"
            : "rgba(255, 246, 250, 0.68)",
        }}
      >
        <Moon className={isFloating ? "h-3.5 w-3.5" : "h-3 w-3"} strokeWidth={2.3} />
      </span>
    </button>
  );
}
