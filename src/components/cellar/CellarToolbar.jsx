import React from "react";
import { Chip, Icon } from "../ui/index.js";

export function CellarToolbar({ sort, onSort, filterOpen, onToggleFilter, filterType, onFilterType }) {
  return (
    <div className="border-b border-line pb-2.5">
      <div className="flex items-center justify-between gap-3">
        <label className="flex min-w-0 items-center gap-1 font-ui text-[10px] text-ink-muted">
          <span className="shrink-0 text-ink">並び替え：</span>
          <select aria-label="並び替え" value={sort} onChange={(event) => onSort(event.target.value)} className="min-w-0 appearance-none bg-transparent pr-4 text-ink-muted outline-none">
            <option value="newest">追加日が新しい順⌄</option>
            <option value="name">ワイン名順⌄</option>
            <option value="price">価格が高い順⌄</option>
          </select>
        </label>
        <button type="button" aria-expanded={filterOpen} onClick={onToggleFilter} className="tap-target inline-flex items-center gap-1 font-ui text-[10px] text-bordeaux"><span>フィルター</span><Icon name="filter" size={16} /></button>
      </div>
      {filterOpen && (
        <div className="mt-2 flex flex-wrap gap-1.5 animate-vinea-enter" aria-label="ワインタイプのフィルター">
          {["すべて", "赤", "白", "ロゼ", "泡", "オレンジ"].map((type) => <Chip key={type} active={filterType === type} onClick={() => onFilterType(type)}>{type}</Chip>)}
        </div>
      )}
    </div>
  );
}
