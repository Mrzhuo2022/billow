"use client";

import { Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { useSettings } from "@/hooks/use-settings";
import { createTranslator } from "@/i18n";
import { authClient } from "@/lib/auth-client";
import { logger } from "@/lib/logger";

export function SignUpForm() {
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
    const name = String(formData.get("name") ?? "").trim();

    if (!email || !password) {
      setError(translate("auth", "errorMissingFields", "Please enter your email and password."));
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const { error: signUpError } = await authClient.signUp.email({
        email,
        password,
        name: name || email.split("@")[0] || email,
      });

      if (signUpError) {
        setError(
          signUpError.message ?? translate("auth", "errorSignUpFailed", "Sign up failed. Please try again."),
        );
        setIsSubmitting(false);
        return;
      }

      router.replace("/home");
      router.refresh();
    } catch (submissionError) {
      logger.error("[SignUp] Exception during sign up:", submissionError);
      setError(translate("auth", "errorSignUpFailed", "Sign up failed. Please try again."));
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">
        {translate("auth", "signUpTitle", "Create an account")}
      </h1>
      <p className="text-sm text-muted-foreground">
        {translate("auth", "signUpSubtitle", "Sign up to sync reminders and subscription data.")}
      </p>

      <form onSubmit={handleSubmit} className="glass-card space-y-5 p-8">
        <div className="space-y-1.5">
          <label htmlFor="name" className="form-label-text block">
            {translate("auth", "nameLabel", "Name (optional)")}
          </label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              className="form-input pl-9"
              placeholder={translate("auth", "namePlaceholder", "Your name")}
            />
          </div>
        </div>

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
              autoComplete="new-password"
              required
              minLength={8}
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
            ? translate("auth", "signUpSubmitting", "Creating…")
            : translate("auth", "signUpButton", "Create account")}
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          {translate("auth", "haveAccountPrompt", "Already have an account?")}
          <Link
            href="/sign-in"
            className="ml-1 font-medium text-primary transition-colors hover:text-primary/80"
          >
            {translate("auth", "haveAccountSignIn", "Sign in")}
          </Link>
        </p>
      </form>
    </>
  );
}
