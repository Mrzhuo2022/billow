"use client";

import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { useSettings } from "@/hooks/use-settings";
import { createTranslator } from "@/i18n";
import { authClient } from "@/lib/auth-client";
import { logger } from "@/lib/logger";

export function SignInForm() {
  const router = useRouter();
  const language = useSettings((state) => state.language);
  const translate = useMemo(() => createTranslator(language), [language]);

  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    if (!email || !password) {
      setError(translate("auth", "errorMissingFields", "Please enter your email and password."));
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      logger.debug("[SignIn] Attempting to sign in with:", email);

      const result = await authClient.signIn.email({
        email,
        password,
      });

      logger.debug("[SignIn] Sign in result:", result);

      if (result.error) {
        logger.error("[SignIn] Sign in error:", result.error);
        setError(
          translate("auth", "errorSignInFailed", "Sign in failed. Please try again."),
        );
        setIsSubmitting(false);
        return;
      }

      logger.debug("[SignIn] Sign in successful, redirecting...");
      // No setTimeout cookie-wait hack: better Auth sets the session cookie
      // synchronously in the response, so the subsequent navigation carries it.
      router.replace("/home");
      router.refresh();
    } catch (submissionError) {
      logger.error("[SignIn] Exception during sign in:", submissionError);
      setError(translate("auth", "errorSignInFailed", "Sign in failed. Please try again."));
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">
        {translate("auth", "signInTitle", "Welcome back")}
      </h1>
      <p className="text-sm text-muted-foreground">
        {translate("auth", "signInSubtitle", "Sign in to continue managing your subscriptions.")}
      </p>

      <form onSubmit={handleSubmit} className="glass-card space-y-5 p-8">
        <div className="space-y-1.5">
          <label htmlFor="email" className="form-label-text block">
            {translate("auth", "emailLabel", "Email")}
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              className="form-input pl-9"
              placeholder={translate("auth", "emailPlaceholder", "you@example.com")}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="password" className="form-label-text block">
            {translate("auth", "passwordLabel", "Password")}
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              className="form-input px-9"
              placeholder={translate("auth", "passwordPlaceholder", "••••••••")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {error ? (
          <div className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</div>
        ) : null}

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting
            ? translate("auth", "signInSubmitting", "Signing in…")
            : translate("auth", "signInButton", "Sign in")}
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          {translate("auth", "noAccountPrompt", "Don't have an account?")}
          <Link
            href="/sign-up"
            className="ml-1 font-medium text-primary transition-colors hover:text-primary/80"
          >
            {translate("auth", "noAccountSignUp", "Sign up")}
          </Link>
        </p>
      </form>
    </>
  );
}
