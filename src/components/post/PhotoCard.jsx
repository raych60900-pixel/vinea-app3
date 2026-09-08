import React, { useId } from "react";
import { Icon } from "../ui/index.js";

const MAX_SOURCE_BYTES = 20 * 1024 * 1024;

export function PhotoCard({ photo, onChange, onPickRaw, onError = () => {} }) {
  const inputId = useId();

  const selectPhoto = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return onError("画像ファイルを選択してください。");
    if (file.size > MAX_SOURCE_BYTES) return onError("画像は20MB以下を選択してください。");
    const reader = new FileReader();
    reader.onload = () => onPickRaw(String(reader.result || ""));
    reader.onerror = () => onError("画像を読み込めませんでした。");
    reader.readAsDataURL(file);
  };

  return (
    <div className="overflow-hidden rounded-card border border-line bg-surface shadow-card">
      {photo ? (
        <div className="grid grid-cols-[42%_1fr]">
          <img src={photo} alt="投稿するワイン" className="h-[138px] w-full object-cover" />
          <div className="flex min-w-0 flex-col justify-center gap-2 px-4 py-3">
            <p className="font-display text-[15px] font-semibold text-ink">写真</p>
            <div className="flex flex-wrap gap-1.5">
              <label htmlFor={inputId} className="inline-flex min-h-11 w-fit cursor-pointer items-center gap-1.5 rounded-pill border border-line px-4 font-display text-xs text-bordeaux transition hover:border-bordeaux/45">
                <Icon name="wine" size={15} />変更する
              </label>
              <button type="button" onClick={() => onChange("")} className="inline-flex min-h-11 w-fit items-center gap-1.5 rounded-pill border border-line px-4 font-display text-xs text-ink-muted transition hover:border-red-300 hover:text-red-700">
                <Icon name="trash" size={15} />削除
              </button>
            </div>
          </div>
        </div>
      ) : (
        <label htmlFor={inputId} className="flex min-h-[138px] cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed border-line px-4 py-6 text-center transition hover:border-bordeaux/45">
          <Icon name="wine" size={22} className="text-ink-muted" />
          <span className="font-display text-[14px] font-semibold text-ink">写真を追加</span>
          <span className="font-ui text-[10px] leading-[1.65] text-ink-muted">ボトルの写真を選択または撮影してください</span>
        </label>
      )}
      <input id={inputId} type="file" accept="image/*" onChange={selectPhoto} className="sr-only" />
    </div>
  );
}
