import React from "react";
import { cn } from "./cn";
import { Icon } from "./Icon";

export function StatePanel({ state = "empty", title, description, action, className }) {
  const icon = state === "loading" ? "spinner" : state === "error" ? "error" : "wine";
  return (
    <div role="status" aria-live="polite" aria-busy={state === "loading" || undefined} className={cn("flex min-h-40 flex-col items-center justify-center rounded-card border border-dashed border-line bg-surface-muted/60 px-6 py-8 text-center", className)}>
      <Icon name={icon} size={28} className={cn("mb-3 text-champagne", state === "loading" && "animate-spin")} />
      <p className="font-display text-base font-semibold text-ink">{title}</p>
      {description && <p className="mt-1.5 max-w-64 font-ui text-xs leading-5 text-ink-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
