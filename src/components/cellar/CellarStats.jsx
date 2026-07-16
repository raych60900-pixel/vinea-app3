import React from "react";
import { Icon } from "../ui/index.js";

const entries = [
  { key: "owned", label: "総保有本数", icon: "wine", suffix: "本", note: "前月比" },
  { key: "ready", label: "飲み頃のワイン", icon: "wine", suffix: "本", note: "今月" },
  { key: "wishlist", label: "飲みたいリスト", icon: "bookmark", suffix: "本", note: "変更を見る ›" },
];

export function CellarStats({ values }) {
  return (
    <section aria-label="セラー統計" className="grid grid-cols-3 rounded-card border border-line bg-surface px-2 py-3 shadow-card">
      {entries.map((entry, index) => (
        <div key={entry.key} className={`min-w-0 px-2 text-center ${index ? "border-l border-line" : ""}`}>
          <Icon name={entry.icon} size={20} className="mx-auto text-ink-muted" />
          <p className="mt-1.5 truncate font-display text-[11px] text-ink">{entry.label}</p>
          <p className="mt-1 font-display text-[28px] leading-none text-ink">{values[entry.key]}<span className="ml-1 text-[11px]">{entry.suffix}</span></p>
          <p className="mt-2 truncate font-ui text-[9px] text-ink-muted">{entry.key === "wishlist" ? entry.note : `▲ ${entry.key === "owned" ? values.monthDelta : values.readyDelta}本 ${entry.note}`}</p>
        </div>
      ))}
    </section>
  );
}
