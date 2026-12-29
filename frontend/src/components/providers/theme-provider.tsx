"use client";

import type { ReactNode } from "react";
import {
  ThemeProvider as NextThemesProvider,
  useTheme as useNextTheme,
} from "next-themes";

export type Theme = "light" | "dark" | "system";

export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="light"
      enableSystem
      storageKey="theme"
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  );
}

export function useTheme() {
  const { theme, resolvedTheme, setTheme } = useNextTheme();

  return {
    theme: (theme === "light" || theme === "dark" ? theme : "system") as Theme,
    resolvedTheme: resolvedTheme === "dark" ? "dark" as const : "light" as const,
    setTheme: (nextTheme: Theme) => setTheme(nextTheme),
  };
}
