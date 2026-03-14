"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider, useTheme } from "next-themes";
import { useEffect, useState, type ReactNode } from "react";

import { LANGUAGE_LOCALE_MAP, useSettings } from "@/hooks/use-settings";

interface AppProvidersProps {
  children: ReactNode;
}

export function AppProviders({ children }: AppProvidersProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 1000 * 60 * 5,
            gcTime: 1000 * 60 * 10,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
        <SettingsSynchronizer>{children}</SettingsSynchronizer>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

function SettingsSynchronizer({ children }: { children: ReactNode }) {
  const themePreference = useSettings((state) => state.theme);
  const language = useSettings((state) => state.language);
  const { setTheme } = useTheme();

  useEffect(() => {
    setTheme(themePreference);
  }, [themePreference, setTheme]);

  useEffect(() => {
    const locale = LANGUAGE_LOCALE_MAP[language] ?? "en";
    if (typeof document !== "undefined") {
      document.documentElement.lang = locale;
    }
  }, [language]);

  return <>{children}</>;
}
