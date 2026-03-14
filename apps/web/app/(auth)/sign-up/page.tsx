import { SignUpForm } from "@/components/auth/sign-up-form";

export default function SignUpPage() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-12">
      {/* Decorative background */}
      <div className="pointer-events-none absolute inset-0 dot-pattern opacity-30 dark:opacity-[0.08]" />
      <div className="pointer-events-none absolute -top-32 left-10 h-[28rem] w-[28rem] rounded-full bg-primary/8 blur-[100px]" />
      <div className="pointer-events-none absolute -bottom-32 right-10 h-[28rem] w-[28rem] rounded-full bg-primary/5 blur-[100px]" />

      <div className="relative w-full max-w-md animate-in space-y-8">
        <div className="space-y-3 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary/80 shadow-lg shadow-primary/25">
            <span className="text-2xl font-bold text-primary-foreground">B</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Create an account</h1>
          <p className="text-sm text-muted-foreground">Sign up to sync reminders and subscription data.</p>
        </div>
        <div className="glass-card p-8">
          <SignUpForm />
        </div>
      </div>
    </div>
  );
}
