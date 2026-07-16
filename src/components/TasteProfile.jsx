import React, { useMemo, useState } from "react";
import { Card, Chip, Icon, SectionHeader } from "./ui/index.js";
import { TASTE_PROFILE_FIXTURE } from "../data/fixtures.js";
import tasteTexture from "../assets/generated/taste-card-texture.png";
import { TasteRadar } from "./taste/TasteRadar.jsx";
import { recommendationCatalog, tasteAxisMeta } from "./taste/data.js";

const clamp = (value) => Math.max(0, Math.min(5, Number(value) || 0));

function TasteIdentityBadge() {
  return (
    <svg viewBox="0 0 80 80" className="h-[70px] w-[70px] shrink-0 text-champagne" role="img" aria-label="テイストアイデンティティ">
      <circle cx="40" cy="40" r="32" fill="rgba(64,18,31,.34)" stroke="currentColor" strokeWidth="1" />
      <circle cx="40" cy="40" r="27" fill="none" stroke="currentColor" strokeWidth=".65" strokeDasharray="1.5 2.8" opacity=".72" />
      <path d="M31 25h18l-2 11.5a7.1 7.1 0 0 1-14 0L31 25Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M40 44v10M34.5 55h11" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <text x="40" y="17" textAnchor="middle" fill="currentColor" fontSize="4.2" letterSpacing="1.2">YOUR TASTE</text>
      <text x="40" y="68" textAnchor="middle" fill="currentColor" fontSize="3.5" letterSpacing="1">IDENTITY</text>
    </svg>
  );
}

function MetricBar({ label, value }) {
  const score = clamp(value);
  return (
    <div className="grid grid-cols-[1fr_auto] gap-x-2" aria-label={`${label} ${score.toFixed(1)}`}>
      <span className="text-[9.5px] text-ink">{label}</span>
      <span className="font-display text-[10px] text-ink">{score.toFixed(1)}</span>
      <span className="col-span-2 mt-1 h-[2px] overflow-hidden rounded-pill bg-line">
        <span className="block h-full origin-left rounded-pill bg-bordeaux transition-[width] duration-700 ease-vinea-out" style={{ width: `${score / 5 * 100}%` }} />
      </span>
    </div>
  );
}

function RecommendationCard({ wine, saved, onToggle }) {
  return (
    <Card as="article" className="relative flex min-h-[126px] min-w-0 overflow-hidden p-2.5">
      <div className="mr-2.5 w-[48px] shrink-0 overflow-hidden rounded-[8px] bg-surface-muted">
        <img src={wine.image} alt={`${wine.name}のボトル`} className="h-full w-full object-cover object-center" />
      </div>
      <div className="min-w-0 flex-1 pb-6 pr-0.5">
        <h3 className="line-clamp-3 font-display text-[10.5px] font-semibold leading-[1.45] text-ink">{wine.name}</h3>
        <p className="mt-1 line-clamp-2 text-[7.5px] leading-[1.5] text-ink-muted">{wine.country} / {wine.region}</p>
        <div className="mt-2 flex items-center gap-1 text-champagne" aria-label={`評価 ${wine.rating}、${wine.ratingCount}件`}>
          <Icon name="star" size={12} className="fill-current" />
          <strong className="font-display text-[10px] font-medium text-ink">{wine.rating}</strong>
          <span className="text-[7px] text-ink-muted">({wine.ratingCount})</span>
        </div>
      </div>
      <button type="button" aria-label={`${wine.name}を${saved ? "保存から外す" : "保存する"}`} aria-pressed={saved} onClick={() => onToggle(wine)} className={`absolute bottom-1 right-1 inline-flex h-11 w-11 items-center justify-center rounded-full transition active:scale-90 motion-reduce:transition-none motion-reduce:active:scale-100 ${saved ? "bg-bordeaux text-surface" : "text-ink-muted hover:bg-surface-muted"}`}>
        <Icon name="bookmark" size={17} className={saved ? "fill-current" : ""} />
      </button>
    </Card>
  );
}

export default function TasteProfile({
  tasteProfile = TASTE_PROFILE_FIXTURE,
  onNotify = () => {},
  onSeeAllRegions = () => {},
  onSeeAllRecommendations = () => {},
  onToggleBookmark = () => {},
}) {
  const [savedWineIds, setSavedWineIds] = useState(() => new Set());
  const axes = useMemo(() => Object.fromEntries(tasteAxisMeta.map(({ key }) => [key, clamp(tasteProfile?.axes?.[key])])), [tasteProfile]);
  const displayStyles = useMemo(() => [...new Set([
    ...(tasteProfile?.preferredStyles || []),
    "エレガント",
    "バランス重視",
    "香りを楽しむ",
    "やさしい味わい",
  ])].slice(0, 4), [tasteProfile]);
  const recommendedIds = new Set(tasteProfile?.recommendedWineIds || []);
  const recommendations = recommendationCatalog.filter((wine) => !recommendedIds.size || recommendedIds.has(wine.id)).slice(0, 2);
  const insufficient = !tasteProfile || Number(tasteProfile.sampleSize) === 0;

  const toggleBookmark = (wine) => {
    setSavedWineIds((current) => {
      const next = new Set(current);
      if (next.has(wine.id)) next.delete(wine.id);
      else next.add(wine.id);
      return next;
    });
    onToggleBookmark(wine);
  };

  return (
    <div className="vinea-taste-page -mt-1 pb-3">
      <style>{`header:has(+ main .vinea-taste-page) { display: none; }`}</style>
      <header className="-mx-4 -mt-4 mb-3 flex h-[58px] items-center justify-between border-b border-line/70 bg-canvas/95 px-4 backdrop-blur-md">
        <h1 className="font-display text-[23px] font-semibold leading-none tracking-[.035em] text-bordeaux">味わいプロフィール</h1>
        <button type="button" aria-label="通知を見る" onClick={onNotify} className="relative inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted transition hover:bg-surface-muted active:scale-95">
          <Icon name="bell" size={21} strokeWidth={1.45} />
        </button>
      </header>

      <Card elevated className="relative min-h-[146px] overflow-hidden border-bordeaux/20 bg-bordeaux-deep text-surface">
        <img src={tasteTexture} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <span className="absolute inset-0 bg-gradient-to-r from-bordeaux-deep/55 via-bordeaux/55 to-bordeaux-deep/80" aria-hidden="true" />
        <div className="relative z-10 flex min-h-[146px] items-center gap-3.5 px-4 py-4">
          <TasteIdentityBadge />
          <div className="min-w-0 flex-1">
            <p className="font-display text-[10px] tracking-[.12em] text-surface/80">あなたは</p>
            <h2 className="mt-1 font-display text-[17px] font-semibold leading-[1.55] text-surface">{insufficient ? "味わいを育てている途中" : tasteProfile.title}</h2>
            <p className="mt-1.5 line-clamp-3 font-display text-[9.5px] leading-[1.75] text-surface/80">{insufficient ? "ワインの記録が増えると、好みの香りや味わいを分析できます。" : tasteProfile.summary}</p>
          </div>
        </div>
      </Card>

      <section className="mt-[18px]" aria-labelledby="taste-tendency-title">
        <SectionHeader title="味わいの傾向" className="mb-1" />
        <h2 id="taste-tendency-title" className="sr-only">味わいの傾向グラフ</h2>
        <div className="grid min-h-[194px] grid-cols-[56%_44%] items-center gap-0">
          <TasteRadar axes={axes} />
          <div className="space-y-[10px] pr-1">
            {tasteAxisMeta.map((axis) => <MetricBar key={axis.key} label={axis.label} value={axes[axis.key]} />)}
            <p className="pt-0.5 text-[7px] leading-3 text-ink-muted">数値は5段階評価です</p>
          </div>
        </div>
      </section>

      <section className="mt-1" aria-labelledby="taste-styles-title">
        <h2 id="taste-styles-title" className="mb-2 font-display text-[15px] font-semibold text-ink">よく選ぶスタイル</h2>
        <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {displayStyles.map((style) => <Chip key={style} className="min-h-[29px] shrink-0 bg-canvas px-3 text-[9px]">{style}</Chip>)}
        </div>
      </section>

      <section className="mt-[14px]" aria-labelledby="taste-regions-title">
        <SectionHeader title="おすすめの産地" className="mb-2" action={<button type="button" className="py-1" onClick={onSeeAllRegions}>すべて見る</button>} />
        <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {(tasteProfile?.recommendedRegions || []).map((region) => <Chip key={region} className="min-h-[29px] shrink-0 bg-canvas px-3 text-[9px]">{region}</Chip>)}
        </div>
      </section>

      <section className="mt-[14px]" aria-labelledby="taste-recommendations-title">
        <SectionHeader title="次に好きそうなワイン" className="mb-2" action={<button type="button" className="py-1" onClick={onSeeAllRecommendations}>すべて見る</button>} />
        <h2 id="taste-recommendations-title" className="sr-only">次に好きそうなワインの一覧</h2>
        {recommendations.length ? (
          <div className="grid grid-cols-2 gap-2">
            {recommendations.map((wine) => <RecommendationCard key={wine.id} wine={wine} saved={savedWineIds.has(wine.id)} onToggle={toggleBookmark} />)}
          </div>
        ) : (
          <Card className="px-5 py-7 text-center"><p className="font-display text-sm text-ink">おすすめを準備しています</p><p className="mt-1 text-[9px] text-ink-muted">記録が増えると、好みに近いワインが表示されます。</p></Card>
        )}
      </section>
    </div>
  );
}
