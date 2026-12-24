import React from "react";
import { Icon } from "../ui/index.js";

export function CellarWineRow({
  item,
  menuOpen,
  onToggleMenu,
  onDrink,
}) {
  return (
    <article className="relative grid grid-cols-[76px_minmax(0,1fr)_64px] gap-3 border-b border-line py-3 last:border-b-0">
      <img src={item.image} alt={`${item.name}のボトル`} className="h-[116px] w-[76px] rounded-[10px] bg-[#2b211c] object-cover" />
      <div className="min-w-0 py-0.5">
        <h3 className="font-display text-[14px] font-semibold leading-[1.35] text-ink">{item.name}</h3>
        <p className="mt-1 line-clamp-2 font-ui text-[9px] leading-[1.5] text-ink-muted">{item.region}</p>
        <div className="mt-2 flex items-center gap-1.5 font-ui text-[10px]">
          <span className="text-champagne">★</span>
          <strong className="font-medium text-ink">{item.rating ? Number(item.rating).toFixed(1) : "—"}</strong>
          {item.reviews > 0 && <span className="text-ink-muted">({item.reviews})</span>}
        </div>
        <div className="mt-2 flex flex-wrap gap-1">
          {(item.tags || []).slice(0, 2).map((tag) => <span key={tag} className="rounded-[5px] border border-line bg-surface px-1.5 py-1 font-ui text-[8px] leading-none text-ink-muted">{tag}</span>)}
        </div>
      </div>
      <div className="relative min-w-0 py-0.5 font-ui text-[9px] text-ink-muted">
        <button type="button" aria-label={`${item.name}のメニュー`} aria-haspopup="menu" aria-expanded={menuOpen} onClick={onToggleMenu} className="tap-target absolute -right-2 -top-2 inline-flex items-center justify-center text-ink"><Icon name="more" size={20} /></button>
        <p className="mt-1">本数</p>
        <p className="font-display text-[17px] text-ink">{item.quantity}<span className="ml-0.5 text-[10px]">本</span></p>
        <p className="mt-2">購入価格</p>
        <p className="mt-0.5 text-[10px] text-ink">{item.price == null ? "—" : `¥${Number(item.price).toLocaleString("ja-JP")}`}</p>
        <p className="mt-2">購入日</p>
        <p className="mt-0.5 whitespace-nowrap text-[9px] text-ink">{item.purchaseDate || "—"}</p>
        {menuOpen && (
          <div
            role="menu"
            className="absolute right-0 top-8 z-20 w-28 overflow-hidden rounded-control border border-line bg-surface py-1 shadow-lg"
          >
            <button type="button" role="menuitem" className="block w-full px-3 py-2 text-left">
              詳細を見る
            </button>

            <button type="button" role="menuitem" className="block w-full px-3 py-2 text-left">
              情報を編集
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={onDrink}
              className="block w-full px-3 py-2 text-left text-bordeaux"
            >
              飲んで記録する
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
