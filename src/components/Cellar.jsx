import React, { useMemo, useState } from "react";
import { Button, Icon, StatePanel } from "./ui/index.js";
import { CellarStats } from "./cellar/CellarStats";
import { CellarToolbar } from "./cellar/CellarToolbar";
import { CellarWineRow } from "./cellar/CellarWineRow";
import bottlePinot from "../assets/generated/bottle-pinot-red.png";
import bottleBurgundy from "../assets/generated/bottle-burgundy-white.png";
import bottleCalifornia from "../assets/generated/bottle-california-red.png";
import bottleSparkling from "../assets/generated/bottle-sparkling.png";
import wineStillLife from "../assets/generated/wine-still-life.png";

const IMAGES = [wineStillLife, bottleBurgundy, bottleCalifornia, bottlePinot, bottleSparkling];
const TABS = [
  { id: "owned", label: "所有中" },
  { id: "wishlist", label: "飲みたい" },
  { id: "finished", label: "飲了" },
];

const FALLBACK_META = [
  { quantity: 2, price: 68000, purchaseDate: "2022/06/15", region: "フランス / ボルドー / マルゴー", tags: ["自宅セラー", "近日中に飲む"], ready: true },
  { quantity: 3, price: 12800, purchaseDate: "2023/03/10", region: "フランス / ブルゴーニュ", tags: ["自宅セラー", "飲み頃"], ready: true },
  { quantity: 1, price: 35000, purchaseDate: "2021/11/22", region: "アメリカ / カリフォルニア", tags: ["ワインセラーA", "長期熟成向き"], wishlist: true },
];

function normalizeItem(item, index) {
  const fallback = FALLBACK_META[index % FALLBACK_META.length];
  const status = item.status === "consumed" ? "finished" : (item.status || "owned");
  return {
    ...fallback,
    ...item,
    id: item.id ?? `cellar-${index}`,
    image: item.image || item.photo || IMAGES[index % IMAGES.length],
    rating: item.rating || [4.8, 4.6, 4.7][index % 3],
    reviews: item.reviews || [256, 89, 47][index % 3],
    type: item.type || "赤",
    status: item.status || "owned",
  };
}

function Cellar({
  records = [],
  cellarItems,
  onOpenSettings,
  onAddWine,
  onDrink,
}) {
  const [activeTab, setActiveTab] = useState("owned");
  const [sort, setSort] = useState("newest");
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterType, setFilterType] = useState("すべて");
  const [menuId, setMenuId] = useState(null);

  const items = useMemo(() => {
    const combinedItems = [
      ...(cellarItems || []),
      ...(records || []),
    ];

    return combinedItems.map(normalizeItem);
  }, [cellarItems, records]); const stats = useMemo(() => {
    const ownedItems = items.filter((item) => item.status === "owned" || item.status === "ready");
    const readyItems = items.filter((item) => item.status === "ready" || (item.status === "owned" && item.ready));
    return {
      owned: ownedItems.reduce((sum, item) => sum + Number(item.quantity || 1), 0),
      ready: readyItems.reduce((sum, item) => sum + Number(item.quantity || 1), 0),
      wishlist: items.filter((item) => item.status === "wishlist").length,
      monthDelta: ownedItems.length,
      readyDelta: readyItems.length,
    };
  }, [items]);

  const visibleItems = useMemo(() => {
    let next = items.filter((item) => {
      if (activeTab === "owned") return item.status === "owned" || item.status === "ready";
      if (activeTab === "wishlist") return item.status === "wishlist";
      return item.status === "finished";
    });
    if (filterType !== "すべて") next = next.filter((item) => item.type === filterType);
    if (sort === "name") next = [...next].sort((a, b) => a.name.localeCompare(b.name, "ja"));
    if (sort === "price") next = [...next].sort((a, b) => Number(b.price) - Number(a.price));
    return next;
  }, [activeTab, filterType, items, sort]);

  return (
    <div className="-mx-1 space-y-4 text-ink">
      <header className="flex min-h-10 items-center justify-between border-b border-line pb-3">
        <h2 className="font-display text-[24px] font-semibold tracking-[.04em] text-bordeaux">マイセラー</h2>
        <button type="button" aria-label="セラー設定を開く" onClick={onOpenSettings} className="tap-target -mr-2 inline-flex items-center justify-center text-ink"><Icon name="settings" size={23} /></button>
      </header>

      <CellarStats values={stats} />

      <div
        role="tablist"
        aria-label="セラーの状態"
        className="grid grid-cols-3 border-b border-line"
      >        {TABS.map((tab) => <button key={tab.id} id={`cellar-tab-${tab.id}`} type="button" role="tab" aria-selected={activeTab === tab.id} aria-controls="cellar-tabpanel" onClick={() => { setActiveTab(tab.id); setMenuId(null); }} className={`relative min-h-11 font-display text-[13px] transition ${activeTab === tab.id ? "text-bordeaux" : "text-ink-muted"}`}>{tab.label}{activeTab === tab.id && <span className="absolute inset-x-1 bottom-[-1px] h-0.5 bg-bordeaux motion-safe:animate-vinea-fade" />}</button>)}
      </div>

      <CellarToolbar sort={sort} onSort={setSort} filterOpen={filterOpen} onToggleFilter={() => setFilterOpen((current) => !current)} filterType={filterType} onFilterType={setFilterType} />

      <section id="cellar-tabpanel" role="tabpanel" aria-labelledby={`cellar-tab-${activeTab}`} aria-live="polite">
        {visibleItems.length ? (
          visibleItems.map((item) => (
            <CellarWineRow
              key={item.id}
              item={item}
              menuOpen={menuId === item.id}
              onToggleMenu={() =>
                setMenuId((current) => (current === item.id ? null : item.id))
              }
              onDrink={() => onDrink?.(item)}
            />
          ))
        ) : (
          <StatePanel
            title={`${TABS.find((tab) => tab.id === activeTab)?.label}のワインはありません`}
            description="ワインを追加すると、飲み頃や保管状況をここで管理できます。"
          />
        )}
      </section>

      <Button variant="secondary" size="lg" onClick={onAddWine} className="w-full font-display tracking-[.12em]">ワインを追加する</Button>
    </div>
  );
}


export default Cellar;
