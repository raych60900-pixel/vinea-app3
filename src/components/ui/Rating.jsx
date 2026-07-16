import React from "react";
import { cn } from "./cn";
import { Icon } from "./Icon";

export function Rating({ value = 0, max = 5, onChange, label = "評価", size = 24, className }) {
  const move = (event, score) => {
    if (!onChange || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === "Home" ? 1 : event.key === "End" ? max : ["ArrowRight", "ArrowUp"].includes(event.key) ? Math.min(max, score + 1) : Math.max(1, score - 1);
    onChange(next);
  };
  return (
    <div className={cn("inline-flex items-center gap-1", className)} role={onChange ? "radiogroup" : "img"} aria-label={`${label}: ${value}/${max}`}>
      {Array.from({ length: max }, (_, index) => {
        const score = index + 1;
        const active = score <= value;
        return onChange ? (
          <button key={score} type="button" role="radio" aria-checked={score === value} aria-label={`${score}点`} tabIndex={score === value || (!value && score === 1) ? 0 : -1} onKeyDown={(event) => move(event, score)} onClick={() => onChange(score)} className="tap-target -m-2 inline-flex items-center justify-center text-champagne transition active:scale-90 motion-reduce:transition-none motion-reduce:active:scale-100">
            <Icon name="star" size={size} className={active ? "fill-current" : "fill-transparent"} />
          </button>
        ) : <Icon key={score} name="star" size={size} className={active ? "fill-current text-champagne" : "text-line"} />;
      })}
    </div>
  );
}
