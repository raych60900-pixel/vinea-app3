import React, { useId, useRef } from "react";
import { Icon } from "../ui/index.js";

export function PhotoCard({ photo, onChange }) {
  const inputId = useId();
  const inputRef = useRef(null);

  const selectPhoto = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onChange(String(reader.result || ""));
    reader.readAsDataURL(file);
  };

  return (
    <div className="grid grid-cols-[42%_1fr] overflow-hidden rounded-card border border-line bg-surface shadow-card">
      <img src={photo} alt="投稿するワイン" className="h-[138px] w-full object-cover" />
      <div className="flex min-w-0 flex-col justify-center px-4 py-3">
        <p className="font-display text-[15px] font-semibold text-ink">写真を追加</p>
        <p className="mt-1.5 font-ui text-[10px] leading-[1.65] text-ink-muted">ボトルの写真を選択または撮影してください</p>
        <label htmlFor={inputId} className="mt-3 inline-flex min-h-11 w-fit cursor-pointer items-center gap-1.5 rounded-pill border border-line px-4 font-display text-xs text-bordeaux transition hover:border-bordeaux/45">
          <Icon name="wine" size={15} />変更する
        </label>
        <input ref={inputRef} id={inputId} type="file" accept="image/*" onChange={selectPhoto} className="sr-only" />
      </div>
    </div>
  );
}
