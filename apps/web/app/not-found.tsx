import Link from "next/link";

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-12">
      <div className="pointer-events-none absolute inset-0 dot-pattern opacity-20 dark:opacity-[0.06]" />
      <div className="pointer-events-none absolute -top-32 right-10 h-[28rem] w-[28rem] rounded-full bg-primary/8 blur-[100px]" />

      <div className="relative w-full max-w-md animate-in space-y-6 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary/80 shadow-lg shadow-primary/25">
          <span className="text-2xl font-bold text-primary-foreground">?</span>
        </div>
        <div className="space-y-2">
          <h1 className="text-6xl font-bold tracking-tight text-gradient">404</h1>
          <h2 className="text-xl font-semibold">Page not found</h2>
          <p className="text-sm text-muted-foreground">
            The page you&apos;re looking for doesn&apos;t exist or has been moved.
          </p>
        </div>
        <Link
          href="/home"
          className="inline-flex items-center justify-center rounded-xl bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Back to home
        </Link>
      </div>
    </div>
  );
}
