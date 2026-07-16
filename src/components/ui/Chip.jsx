import React from "react";
import { cn } from "./cn";

export function Chip({ active = false, onClick, children, className, ...props }) {
  const Component = onClick ? "button" : "span";
  return (
    <Component
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-7 items-center justify-center gap-1 rounded-pill border px-3 py-1 font-ui text-[11px] leading-4 transition duration-200",
        active ? "border-bordeaux bg-bordeaux text-surface" : "border-line bg-surface text-ink-muted",
        onClick && "min-h-11 min-w-11 cursor-pointer touch-manipulation hover:border-bordeaux/50 active:scale-[.98] motion-reduce:transition-none motion-reduce:active:scale-100",
        className,
      )}
      {...props}
    >
      {children}
    </Component>
  );
}
