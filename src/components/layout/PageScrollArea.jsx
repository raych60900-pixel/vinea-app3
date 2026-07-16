import React from "react";
import { cn } from "../ui/cn";

export function PageScrollArea({ children, className }) {
  return <main className={cn("scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-7 pt-5", className)}>{children}</main>;
}
