import type { ReactNode } from "react";

/**
 * Shared shell for the (auth) route group. Owns the full-screen decorative
 * background (dot pattern + two blurred primary blobs), the brand "B" mark,
 * and the centered max-w-md content column. Previously this markup was
 * duplicated near-verbatim between sign-in/page.tsx and sign-up/page.tsx.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-12">
      {/* Decorative background */}
      <div className="pointer-events-none absolute inset-0 dot-pattern opacity-30 dark:opacity-[0.08]" />
      <div className="pointer-events-none absolute -top-32 right-10 h-[28rem] w-[28rem] rounded-full bg-primary/8 blur-[100px]" />
      <div className="pointer-events-none absolute -bottom-32 left-10 h-[28rem] w-[28rem] rounded-full bg-primary/5 blur-[100px]" />

      <div className="relative w-full max-w-md animate-in">
        <div className="space-y-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary/80 shadow-lg shadow-primary/25">
            <span className="text-2xl font-bold text-primary-foreground">B</span>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
