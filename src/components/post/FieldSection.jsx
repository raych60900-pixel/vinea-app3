import React from "react";
import { cn } from "../ui/cn";

export function FieldSection({ label, hint, children, className }) {
  return (
    <section className={cn("space-y-2", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-display text-[14px] font-semibold leading-none text-ink">{label}</h3>
        {hint && <span className="font-ui text-[10px] text-ink-muted">{hint}</span>}
      </div>
      {children}
    </section>
  );
}
