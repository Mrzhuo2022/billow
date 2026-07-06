import { Inter } from "next/font/google";

import { AppProviders } from "./providers";

import type { Metadata } from "next";
import type { ReactNode } from "react";

import { ReminderChecker } from "@/components/reminder-checker";
import { ToastProvider } from "@/components/ui/toast";

import "./globals.css";

// Self-hosted Inter via next/font. The variable name `--font-sans` is what
// globals.css's body rule already references as its first fallback, so this
// finally makes the intended font actually load (previously "Inter" was a
// name-only fallback that resolved to the system font).
const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "Billow",
  description: "Track recurring subscriptions, renewal reminders, and multi-currency spend.",
  manifest: "/manifest.json",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={inter.variable}>
      <body className="min-h-screen bg-background text-foreground antialiased">
        <AppProviders>
          <ToastProvider>
            {children}
            <ReminderChecker />
          </ToastProvider>
        </AppProviders>
      </body>
    </html>
  );
}
