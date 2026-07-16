import React from "react";
import { Icon } from "../ui/Icon";
import { cn } from "../ui/cn";

export function BottomNavigation({ items, activeId, onChange }) {
  return (
    <nav aria-label="メインナビゲーション" className="safe-pb relative z-30 shrink-0 border-t border-line bg-surface/95 backdrop-blur-md">
      <div className="grid h-[66px] grid-cols-5 items-end px-1">
        {items.map((item) => {
          const active = item.id === activeId;
          const central = item.id === "post";
          return (
            <button key={item.id} type="button" aria-current={active ? "page" : undefined} aria-label={item.label} onClick={() => onChange(item.id)} className={cn("group relative flex h-[66px] min-w-0 touch-manipulation flex-col items-center justify-center gap-1 rounded-xl font-ui text-[10px] transition-[transform,color] duration-200 ease-vinea-out active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100", active ? "text-bordeaux" : "text-ink-muted", central && "-translate-y-2") }>
              <span className={cn("inline-flex items-center justify-center transition-[transform,background-color,box-shadow] duration-200 ease-vinea-out group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0", central ? "h-[50px] w-[50px] rounded-full bg-bordeaux text-surface shadow-cta group-hover:bg-bordeaux-deep" : "h-7 w-8", central && active && "ring-2 ring-champagne/40 ring-offset-2 ring-offset-surface")}> 
                <Icon name={item.icon} size={central ? 25 : 23} strokeWidth={central ? 1.7 : 1.55} />
              </span>
              <span className={cn("leading-none", central && "-mt-0.5 text-bordeaux")}>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
