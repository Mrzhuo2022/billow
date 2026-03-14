"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useStorageMode } from "@/hooks/use-storage-mode";
import { authClient } from "@/lib/auth-client";

export function AccountMenu() {
  const router = useRouter();
  const session = authClient.useSession();
  const { mode, syncStatus } = useStorageMode();

  const handleSignOut = useCallback(async () => {
    await authClient.signOut();
    router.refresh();
  }, [router]);

  if (session.isPending) {
    return <div className="h-9 w-9 animate-pulse rounded-full bg-muted" aria-hidden />;
  }

  // 未登录：不显示任何内容
  if (!session.data?.user) {
    return null;
  }

  const { user } = session.data;
  const displayName = user.name ?? user.email ?? "账号";

  return (
    <DropdownMenu>
  <DropdownMenuTrigger asChild data-storage-mode={mode} data-sync-status={syncStatus}>
        <Button variant="ghost" size="sm" className="flex items-center gap-2 rounded-full px-3">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
            {displayName.slice(0, 1).toUpperCase()}
          </span>
          <span className="hidden text-sm font-medium sm:inline">{displayName}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <div className="px-3 py-2 text-sm">
          <p className="font-medium">{displayName}</p>
          <p className="text-xs text-muted-foreground">{user.email}</p>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/profile">个人资料</Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={handleSignOut} className="text-destructive focus:text-destructive">
          退出登录
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
