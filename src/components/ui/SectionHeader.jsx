import React from "react";
import { cn } from "./cn";

export function SectionHeader({ title, action, className }) {
  return (
    <div className={cn("mb-3 flex items-end justify-between gap-4", className)}>
      <h2 className="font-display text-[17px] font-semibold leading-snug text-ink">{title}</h2>
      {action && <div className="shrink-0 font-ui text-[11px] text-bordeaux [&_button]:min-h-11 [&_button]:touch-manipulation">{action}</div>}
    </div>
  );
}
