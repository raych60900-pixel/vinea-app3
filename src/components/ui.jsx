import React from "react";
import { Chip } from "./ui/Chip";

/** 香りタグなどに使う小さなピル型ボタン */
export function Tag({ label, active, onClick }) {
  return <Chip active={active} onClick={onClick}>{label}</Chip>;
}

/** 余韻の長さを水平バーで可視化するシグネチャー要素 */
export function FinishBar({ value, color }) {
  return (
    <div className="mt-2.5">
      <div className="mb-1 flex justify-between">
        <span className="font-ui text-[10px] tracking-[.2em] text-ink-muted">余韻</span>
        <span className="font-display text-[10px] text-bordeaux">{value}秒</span>
      </div>
      <div className="h-[3px] overflow-hidden rounded-full bg-line">
        <div style={{
          height: "100%", width: `${value * 10}%`, borderRadius: 2,
          background: `linear-gradient(90deg, ${color || "#671f32"}, transparent)`,
          transition: "width 1.2s cubic-bezier(0.22,1,0.36,1)",
        }} />
      </div>
    </div>
  );
}

/** 各画面の見出し */
export function SectionTitle({ jp, sub }) {
  return (
    <div className="mb-4">
      <h2 className="font-display text-[23px] font-semibold leading-tight tracking-[.04em] text-bordeaux">{jp}</h2>
      {sub && <p className="mt-1.5 font-ui text-[11px] leading-[1.7] tracking-[.03em] text-ink-muted">{sub}</p>}
    </div>
  );
}
