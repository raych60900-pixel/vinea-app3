import React from "react";
import { cn } from "./cn";

export function Card({ as: Component = "div", elevated = false, className, ...props }) {
  return <Component className={cn("min-w-0 rounded-card border border-line bg-surface transition-[transform,box-shadow,border-color] duration-300 ease-vinea-out motion-safe:animate-vinea-card motion-reduce:transition-none", elevated && "shadow-card", className)} {...props} />;
}
