"use client";
import * as ToastPrimitive from "@radix-ui/react-toast";
import * as React from "react";

export function ToastProvider({ children }: { children: React.ReactNode }) {
  return <ToastPrimitive.Provider>{children}</ToastPrimitive.Provider>;
}

export function useToast() {
  const [open, setOpen] = React.useState(false);
  const [title, setTitle] = React.useState<string>("");
  const [description, setDescription] = React.useState<string>("");

  const toast = (opts: { title: string; description?: string }) => {
    setTitle(opts.title);
    setDescription(opts.description ?? "");
    setOpen(false);
    requestAnimationFrame(() => setOpen(true));
  };

  const ToastViewport = (
    <ToastPrimitive.Viewport className="fixed bottom-4 right-4 z-50 flex w-80 flex-col gap-2" />
  );

  const Toast = (
    <ToastPrimitive.Root open={open} onOpenChange={setOpen} className="rounded-xl border border-border/40 bg-card/95 p-4 shadow-lg shadow-black/5 backdrop-blur-xl animate-fade-in">
      <ToastPrimitive.Title className="text-sm font-semibold">{title}</ToastPrimitive.Title>
      {description ? (
        <ToastPrimitive.Description className="mt-1 text-sm text-muted-foreground">
          {description}
        </ToastPrimitive.Description>
      ) : null}
    </ToastPrimitive.Root>
  );

  return { toast, Toast, ToastViewport } as const;
}
