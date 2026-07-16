import React from "react";
import { cn } from "./cn";
import { Icon } from "./Icon";

export function SearchField({ className, inputClassName, trailing, "aria-label": ariaLabel, placeholder, ...props }) {
  return (
    <div role="search" className={cn("flex min-h-11 items-center gap-2 rounded-pill border border-line bg-surface px-3.5 text-ink-muted transition focus-within:border-bordeaux/55 focus-within:ring-2 focus-within:ring-bordeaux/10", className)}>
      <Icon name="search" size={19} />
      <input aria-label={ariaLabel || placeholder || "検索"} placeholder={placeholder} className={cn("min-h-11 min-w-0 flex-1 border-0 bg-transparent font-ui text-sm text-ink outline-none placeholder:text-ink-muted/70", inputClassName)} {...props} />
      {trailing}
    </div>
  );
}
