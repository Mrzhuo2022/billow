"use client";

import { authClient } from "@/lib/auth-client";

type StorageMode = "cloud" | "local";
type StorageSyncStatus = "connected" | "offline" | "syncing";

type StorageModeState = {
  mode: StorageMode;
  syncStatus: StorageSyncStatus;
  isAuthenticated: boolean;
  isLoading: boolean;
};

export function useStorageMode(): StorageModeState {
  const session = authClient.useSession();

  const isAuthenticated = Boolean(session.data?.user);

  let syncStatus: StorageSyncStatus = "offline";
  if (session.isPending) {
    syncStatus = "syncing";
  } else if (isAuthenticated) {
    syncStatus = "connected";
  }

  return {
    mode: isAuthenticated ? "cloud" : "local",
    syncStatus,
    isAuthenticated,
    isLoading: session.isPending,
  };
}
