import React from "react";
import { cn } from "./cn";
import { useDialogA11y } from "./useDialogA11y";

export function Modal({ open, onClose, children, className, labelledBy, describedBy, ariaLabel }) {
  const dialogRef = useDialogA11y(open, onClose);

  if (!open) return null;
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-ink/45 p-4 backdrop-blur-[2px] motion-safe:animate-vinea-fade" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose?.()}>
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={labelledBy} aria-describedby={describedBy} aria-label={labelledBy ? undefined : (ariaLabel || "ダイアログ")} className={cn("max-h-[min(85%,calc(100dvh-32px))] w-full min-w-0 overflow-x-hidden overflow-y-auto overscroll-contain rounded-card border border-line bg-surface p-5 text-ink shadow-card outline-none motion-safe:animate-vinea-card", className)}>
        {children}
      </div>
    </div>
  );
}
