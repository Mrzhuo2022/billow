import type { ReactNode } from "react";

import { Navigation } from "@/components/navigation";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <div className="pointer-events-none fixed inset-0 dot-pattern opacity-20 dark:opacity-[0.06]" />
      <div className="pointer-events-none fixed right-0 top-0 h-[40rem] w-[40rem] rounded-full bg-primary/[0.04] blur-[120px]" />
      <Navigation />
      <main className="relative mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:gap-8 sm:py-8 lg:px-6 lg:py-10">
        {children}
      </main>
    </div>
  );
}
