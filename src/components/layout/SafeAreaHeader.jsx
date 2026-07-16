import React from "react";
import { Icon } from "../ui/Icon";
import { cn } from "../ui/cn";

export function SafeAreaHeader({ title = "Vinèa", subtitle = "余韻でつながる。", action, className }) {
  return (
    <header className={cn("safe-pt shrink-0 border-b border-line/70 bg-canvas/95 backdrop-blur-md", className)}>
      <div className="flex min-h-[58px] items-center justify-between gap-4 px-4">
        <div className="min-w-0">
          <h1 className="truncate font-brand text-[27px] font-semibold leading-none tracking-[.08em] text-bordeaux">{title}</h1>
          {subtitle && <p className="mt-1 font-display text-[9px] tracking-[.17em] text-ink-muted">{subtitle}</p>}
        </div>
        {action || <span className="inline-flex h-11 w-11 items-center justify-center text-ink-muted" aria-hidden="true"><Icon name="wine" size={21} /></span>}
      </div>
    </header>
  );
}
