import React from "react";
import { cn } from "./cn";

const variants = {
  primary: "border-transparent bg-bordeaux text-surface shadow-cta hover:bg-bordeaux-deep",
  secondary: "border-bordeaux/55 bg-surface text-bordeaux hover:bg-surface-muted",
  ghost: "border-transparent bg-transparent text-ink hover:bg-surface-muted",
  muted: "border-line bg-surface-muted text-ink",
  danger: "border-red-300 bg-red-50 text-red-800 hover:bg-red-100",
};

const sizes = {
  sm: "min-h-11 px-3 text-xs",
  md: "min-h-11 px-4 text-sm",
  lg: "min-h-12 px-6 text-[15px]",
  icon: "h-11 w-11 p-0",
};

export function Button({ as: Component = "button", variant = "primary", size = "md", className, type, ...props }) {
  return (
    <Component
      type={Component === "button" ? (type || "button") : type}
      className={cn(
        "inline-flex min-w-0 items-center justify-center gap-2 rounded-pill border font-ui font-medium transition-[transform,background-color,border-color,color,box-shadow] duration-200 ease-vinea-standard",
        "touch-manipulation select-none active:scale-[.98] disabled:pointer-events-none disabled:opacity-45 motion-reduce:transition-none motion-reduce:active:scale-100",
        variants[variant] || variants.primary,
        sizes[size] || sizes.md,
        className,
      )}
      {...props}
    />
  );
}
