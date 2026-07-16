import React from "react";
import { cn } from "./cn";
import { useDialogA11y } from "./useDialogA11y";

export function Sheet({ open, onClose, children, className, labelledBy, describedBy, ariaLabel }) {
  const dialogRef = useDialogA11y(open, onClose);

  if (!open) return null;
  return (
    <div className="absolute inset-0 z-50 flex items-end bg-ink/35 backdrop-blur-[1px] motion-safe:animate-vinea-fade" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose?.()}>
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={labelledBy} aria-describedby={describedBy} aria-label={labelledBy ? undefined : (ariaLabel || "ボトムシート")} className={cn("safe-pb max-h-[min(88%,calc(100dvh-24px))] w-full min-w-0 overflow-x-hidden overflow-y-auto overscroll-contain rounded-t-[22px] border border-b-0 border-line bg-surface p-5 text-ink shadow-sheet outline-none motion-safe:animate-vinea-sheet", className)}>
        <div className="mx-auto mb-4 h-1 w-10 rounded-pill bg-line" aria-hidden="true" />
        {children}
      </div>
    </div>
  );
}
