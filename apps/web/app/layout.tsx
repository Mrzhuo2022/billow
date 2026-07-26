import { AppProviders } from "./providers";

import type { Metadata } from "next";
import type { ReactNode } from "react";

import { ReminderChecker } from "@/components/reminder-checker";
import { ToastProvider } from "@/components/ui/toast";

import "./globals.css";

export const metadata: Metadata = {
  title: "Billow",
  description: "Track recurring subscriptions, renewal reminders, and multi-currency spend.",
  manifest: "/manifest.json",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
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
