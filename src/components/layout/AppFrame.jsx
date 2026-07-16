import React from "react";
import { cn } from "../ui/cn";

export function AppFrame({ children, className }) {
  return (
    <div className="app-height flex w-full items-center justify-center bg-canvas font-ui text-ink min-[540px]:p-4">
      <div className={cn("relative flex h-dvh w-full max-w-[393px] flex-col overflow-hidden bg-canvas min-[540px]:h-[min(852px,calc(100dvh-32px))] min-[540px]:rounded-[32px] min-[540px]:border min-[540px]:border-line min-[540px]:shadow-[0_28px_70px_rgba(64,18,31,.14)]", className)}>
        {children}
      </div>
    </div>
  );
}
