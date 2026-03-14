"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { logger } from "@/lib/logger";

export function SignInForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    if (!email || !password) {
      setError("请输入邮箱和密码");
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
        setError(result.error.message ?? "登录失败，请稍后再试");
        setIsSubmitting(false);
        return;
      }

      logger.debug("[SignIn] Sign in successful, redirecting...");
      
      // 等待一小段时间确保 session cookie 被设置
      await new Promise(resolve => setTimeout(resolve, 100));
      
      router.replace("/home");
      router.refresh();
    } catch (submissionError) {
      logger.error("[SignIn] Exception during sign in:", submissionError);
      setError("登录失败，请稍后再试");
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-1.5">
        <label htmlFor="email" className="block text-sm font-medium text-foreground">
          邮箱
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className="w-full rounded-lg border border-border/60 bg-muted/30 px-4 py-2.5 text-sm transition-all duration-200 placeholder:text-muted-foreground/50 focus:border-primary/60 focus:bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
          placeholder="you@example.com"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="password" className="block text-sm font-medium text-foreground">
          密码
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="w-full rounded-lg border border-border/60 bg-muted/30 px-4 py-2.5 text-sm transition-all duration-200 placeholder:text-muted-foreground/50 focus:border-primary/60 focus:bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
      </div>

      {error ? (
        <div className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? "登录中..." : "登录"}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        还没有账号？
        <Link href="/sign-up" className="ml-1 font-medium text-primary transition-colors hover:text-primary/80">
          注册一个
        </Link>
      </p>
    </form>
  );
}
