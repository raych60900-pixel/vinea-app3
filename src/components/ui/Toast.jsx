import React from "react";
import { cn } from "./cn";

export function Toast({ children, className }) {
  if (!children) return null;
  return (
    <div role="status" aria-live="polite" className={cn("pointer-events-none absolute bottom-[calc(78px+env(safe-area-inset-bottom,0px))] left-1/2 z-[60] max-w-[calc(100%-32px)] -translate-x-1/2 rounded-pill border border-bordeaux/15 bg-ink px-4 py-2.5 text-center font-ui text-xs leading-5 text-surface shadow-card animate-vinea-enter", className)}>
      {children}
    </div>
  );
}
