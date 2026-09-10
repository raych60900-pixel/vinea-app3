import React, { useEffect, useMemo, useState } from "react";
import { db } from "../firebase";
import { collection, query as firestoreQuery, where, onSnapshot } from "firebase/firestore";
import { Button, Card, Chip, Icon, SearchField, SectionHeader, Sheet } from "./ui/index.js";
import { matchScore, businessMatchScore, isBlockedRelationship } from "../utils/matching.js";
import { BUSINESS_CATEGORIES } from "../data/constants.js";
import {
  discoveryFilters,
  moodCards,
  popularWines,
  regionCards,
  recommendedWine,
} from "./discover/data.js";

const normalize = (value) => String(value || "").normalize("NFKC").toLowerCase().trim();

function StarScore({ value, count, compact = false }) {
  return (
    <span className="inline-flex items-center gap-1 font-ui text-ink" aria-label={`評価 ${value}、${count}件`}>
      <Icon name="star" size={compact ? 12 : 15} className="fill-current text-champagne" strokeWidth={1.45} />
      <strong className={compact ? "text-[10px] font-medium" : "text-[13px] font-medium"}>{value}</strong>
      <span className={compact ? "text-[8px] text-ink-muted" : "text-[9px] text-ink-muted"}>({count})</span>
    </span>
  );
}

function BottleSilhouette({ tone = "red" }) {
  const palette = tone === "white"
    ? "from-[#8f7a46] via-[#c6ad69] to-[#615029]"
    : tone === "sparkling"
      ? "from-[#14110e] via-[#4f4638] to-[#17130f]"
      : "from-[#170d10] via-[#3f171f] to-[#140b0e]";
  return (
    <span className="relative block h-[72px] w-[28px]" aria-hidden="true">
      <span className={`absolute inset-x-[5px] bottom-0 top-[17px] rounded-b-[7px] bg-gradient-to-r ${palette} shadow-[0_5px_12px_rgba(33,28,29,.18)]`} />
      <span className={`absolute left-1/2 top-0 h-6 w-[9px] -translate-x-1/2 rounded-t-[2px] bg-gradient-to-r ${palette}`} />
      <span className="absolute inset-x-[7px] top-[38px] h-5 rounded-[1px] bg-[#f0e7d8] shadow-sm" />
    </span>
  );
}

function Discover({
  currentUser = null,
  onToast = () => {},
  followingUserIds = [],
  onToggleFollow = () => {},
  onOpenProfile = () => {},
}) {
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [sheet, setSheet] = useState(null);
  const [peopleQuery, setPeopleQuery] = useState("");
  const [users, setUsers] = useState([]);
  const [businessQuery, setBusinessQuery] = useState("");
  const [businessCategoryFilter, setBusinessCategoryFilter] = useState("");
  const [businesses, setBusinesses] = useState([]);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "users"),
      (snapshot) => setUsers(snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))),
      (error) => console.error("ユーザー一覧の読み込みに失敗しました:", error)
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    const q = firestoreQuery(collection(db, "users"), where("accountType", "==", "business"), where("verificationStatus", "==", "verified"));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => setBusinesses(snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))),
      (error) => console.error("事業者一覧の読み込みに失敗しました:", error)
    );
    return unsubscribe;
  }, []);

  const peopleSearchTerm = normalize(peopleQuery);
  const rankedPeople = useMemo(
    () => users
      .filter((person) => person.id !== currentUser?.id && !isBlockedRelationship(currentUser, person.id))
      .filter((person) => !peopleSearchTerm
        || [person.displayName, person.username].some((value) => normalize(value).includes(peopleSearchTerm)))
      .map((person) => ({ ...person, score: matchScore(currentUser, person) }))
      .sort((a, b) => b.score - a.score),
    [users, currentUser, peopleSearchTerm],
  );

  const businessSearchTerm = normalize(businessQuery);
  const rankedBusinesses = useMemo(
    () => businesses
      .filter((business) => !businessCategoryFilter || business.businessCategory === businessCategoryFilter)
      .filter((business) => !businessSearchTerm
        || [business.businessName, business.businessLocation, business.businessArea, ...(business.handledVarietals || []), ...(business.handledRegions || [])].some((value) => normalize(value).includes(businessSearchTerm)))
      .map((business) => ({ ...business, score: businessMatchScore(currentUser, business) }))
      .sort((a, b) => b.score - a.score),
    [businesses, currentUser, businessSearchTerm, businessCategoryFilter],
  );

  const matchesFilter = (wine) => activeFilter === "all"
    || wine.type === activeFilter
    || (activeFilter === "under3000" && wine.price <= 3000);
  const searchTerm = normalize(query);
  const allWines = [recommendedWine, ...popularWines];
  const filteredWines = allWines.filter((wine) => {
    if (!matchesFilter(wine)) return false;
    if (!searchTerm) return true;
    return [wine.name, wine.country, wine.region, wine.producer, ...(wine.tags || [])]
      .some((value) => normalize(value).includes(searchTerm));
  });
  const filteredRegions = regionCards.filter((region) => !searchTerm
    || [region.name, region.country].some((value) => normalize(value).includes(searchTerm)));
  const isSearching = Boolean(searchTerm) || activeFilter !== "all";

  const notify = (message) => onToast(message);
  const openPeople = () => setSheet({ type: "people" });

  return (
    <div className="vinea-discover-page -mt-1 pb-3">
      <style>{`header:has(+ main .vinea-discover-page) { display: none; }`}</style>
      <header className="-mx-4 -mt-4 mb-4 flex h-[58px] items-center justify-between border-b border-line/70 bg-canvas/95 px-4 backdrop-blur-md">
        <h1 className="font-display text-[25px] font-semibold leading-none tracking-[.06em] text-bordeaux">発見</h1>
        <button type="button" aria-label="通知を見る" onClick={() => notify("新しい通知はありません")} className="relative inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted transition hover:bg-surface-muted active:scale-95">
          <Icon name="bell" size={22} strokeWidth={1.45} />
          <span className="absolute right-[9px] top-[9px] h-1.5 w-1.5 rounded-full bg-bordeaux ring-2 ring-canvas" aria-hidden="true" />
        </button>
      </header>

      <SearchField
        aria-label="ワインや産地を検索"
        placeholder="ワインや産地を検索"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className="mb-3 min-h-10 rounded-[22px] bg-canvas"
        trailing={query ? <button type="button" aria-label="検索をクリア" onClick={() => setQuery("")} className="-mr-2 inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted"><Icon name="close" size={13} /></button> : null}
      />

      <div role="group" className="scrollbar-none -mx-4 mb-[18px] flex items-center gap-1.5 overflow-x-auto px-4 pb-0.5" aria-label="ワインフィルター">
        {discoveryFilters.map((filter) => (
          <Chip key={filter.id} active={activeFilter === filter.id} onClick={() => setActiveFilter(filter.id)} className="shrink-0 px-2 text-[9px]">
            {filter.label}
          </Chip>
        ))}
        <button type="button" aria-label="詳細フィルター" onClick={() => notify("詳細フィルターは準備中です")} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-muted transition hover:bg-surface-muted">
          <Icon name="filter" size={17} />
        </button>
      </div>

      {isSearching ? (
        <section aria-labelledby="search-results-title" className="mb-6">
          <SectionHeader title="検索結果" action={<span>{filteredWines.length + filteredRegions.length}件</span>} />
          {filteredWines.length + filteredRegions.length ? (
            <div className="space-y-2">
              {filteredWines.map((wine) => (
                <Card key={wine.id} className="flex items-center gap-3 p-2.5">
                  {wine.image ? <img src={wine.image} alt="" className="h-[70px] w-[70px] rounded-[10px] object-cover" /> : <span className="flex h-[70px] w-[70px] items-center justify-center rounded-[10px] bg-surface-muted"><BottleSilhouette tone={wine.type} /></span>}
                  <span className="min-w-0 flex-1">
                    <strong className="block truncate font-display text-[14px] font-semibold text-ink">{wine.name}</strong>
                    <span className="mt-1 block text-[9px] text-ink-muted">{wine.country} / {wine.region}</span>
                    <StarScore value={wine.rating} count={wine.ratingCount} compact />
                  </span>
                </Card>
              ))}
              {filteredRegions.map((region) => (
                <Card key={region.id} className="flex items-center gap-3 p-2.5">
                  {region.image ? <img src={region.image} alt="" className="h-[70px] w-[70px] rounded-[10px] object-cover" /> : <span className={`h-[70px] w-[70px] rounded-[10px] bg-gradient-to-br ${region.gradient}`} aria-hidden="true" />}
                  <span><strong className="block font-display text-[14px] text-ink">{region.name}</strong><span className="text-[9px] text-ink-muted">{region.country}</span></span>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="px-5 py-8 text-center">
              <p className="font-display text-sm text-ink">条件に合うワインが見つかりませんでした</p>
              <p className="mt-1.5 text-[10px] leading-5 text-ink-muted">ワイン名・産地・香りの言葉で検索してください。<br />ユーザー名は検索対象外です。</p>
              <Button variant="secondary" size="sm" className="mt-4" onClick={() => { setQuery(""); setActiveFilter("all"); }}>条件をリセット</Button>
            </Card>
          )}
        </section>
      ) : (
        <>
          <section className="mb-[18px]" aria-labelledby="featured-title">
            <SectionHeader title="あなたへのおすすめ" action={<button type="button" onClick={() => notify("おすすめをすべて表示します")} className="py-1">すべて見る</button>} />
            <Card as="article" elevated className="grid min-h-[184px] grid-cols-[46%_54%] overflow-hidden">
              <img src={recommendedWine.image} alt="赤ワインのボトルとグラス" className="h-full min-h-[184px] w-full object-cover object-[47%_center]" />
              <div className="flex min-w-0 flex-col px-3 py-3">
                <h3 id="featured-title" className="font-display text-[15px] font-semibold leading-[1.38] text-ink">{recommendedWine.name}</h3>
                <p className="mt-0.5 text-[8.5px] text-ink-muted">{recommendedWine.country} / {recommendedWine.region}</p>
                <div className="mt-2"><StarScore value={recommendedWine.rating} count={recommendedWine.ratingCount} /></div>
                <p className="mt-2 line-clamp-3 font-display text-[10px] leading-[1.6] text-ink">{recommendedWine.description}</p>
                <div className="mt-auto flex flex-wrap gap-1 pt-2">
                  {recommendedWine.tags.map((tag) => <span key={tag} className="rounded-pill bg-surface-muted px-2 py-1 text-[8px] text-ink-muted">{tag}</span>)}
                </div>
              </div>
            </Card>
          </section>

          <section className="mb-[18px]" aria-labelledby="moods-title">
            <SectionHeader title="今夜の気分から探す" />
            <div className="scrollbar-none -mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1">
              {moodCards.map((mood) => (
                <button key={mood.id} type="button" onClick={() => setActiveFilter(mood.filter)} className="group relative h-[144px] w-[108px] shrink-0 snap-start overflow-hidden rounded-[11px] bg-ink text-left shadow-sm transition active:scale-[.98]">
                  <img src={mood.image} alt="" className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]" />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" aria-hidden="true" />
                  <span className="absolute inset-x-2 bottom-2 text-surface">
                    <strong className="whitespace-pre-line font-display text-[11px] font-semibold leading-[1.35]">{mood.title}</strong>
                    <small className="mt-1 block text-[7px] text-surface/80">{mood.subtitle}</small>
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="mb-[18px]" aria-labelledby="ranking-title">
            <SectionHeader title="人気のワイン" action={<button type="button" onClick={() => notify("人気のワインをすべて表示します")} className="py-1">すべて見る</button>} />
            <div className="grid grid-cols-3 gap-1.5">
              {popularWines.map((wine, index) => (
                <Card as="article" key={wine.id} className="relative min-w-0 p-2">
                  <span className={`absolute left-1.5 top-1.5 z-10 inline-flex h-[18px] w-[18px] items-center justify-center rounded-full text-[9px] font-semibold text-surface ${index === 0 ? "bg-champagne" : index === 1 ? "bg-[#a9a6a1]" : "bg-[#8b5b3f]"}`}>{index + 1}</span>
                  <div className="flex h-[70px] items-center justify-center overflow-hidden rounded-[8px] bg-surface-muted">
                    {wine.image ? <img src={wine.image} alt="" className="h-full w-full object-cover" /> : <BottleSilhouette tone={wine.type} />}
                  </div>
                  <h3 className="mt-1.5 line-clamp-2 min-h-7 font-display text-[9px] font-semibold leading-[1.35] text-ink">{wine.name}</h3>
                  <p className="truncate text-[7px] text-ink-muted">{wine.country} / {wine.region}</p>
                  <div className="mt-1"><StarScore value={wine.rating} count={wine.ratingCount} compact /></div>
                </Card>
              ))}
            </div>
          </section>

          <section className="mb-[18px]" aria-labelledby="regions-title">
            <SectionHeader title="注目の産地" action={<button type="button" onClick={() => notify("産地をすべて表示します")} className="py-1">すべて見る</button>} />
            <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
              {regionCards.map((region) => (
                <button key={region.id} type="button" onClick={() => setQuery(region.name)} className={`group relative h-[78px] w-[112px] shrink-0 overflow-hidden rounded-[10px] bg-gradient-to-br text-left text-surface shadow-sm transition active:scale-[.98] ${region.gradient}`}>
                  {region.image ? <img src={region.image} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]" /> : null}
                  <span className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" aria-hidden="true" />
                  <span className="absolute inset-x-2 bottom-2"><strong className="block font-display text-[11px]">{region.name}</strong><small className="text-[7px] text-surface/80">{region.country}</small></span>
                </button>
              ))}
            </div>
          </section>
        </>
      )}

      <section aria-labelledby="people-title" className="mb-3">
        <Card className="flex items-center gap-3 bg-gradient-to-r from-surface to-surface-muted/60 p-3.5">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-bordeaux/8 text-bordeaux"><Icon name="users" size={21} /></span>
          <span className="min-w-0 flex-1"><h2 id="people-title" className="font-display text-[13px] font-semibold text-ink">感性でつながる</h2><p className="mt-0.5 text-[9px] leading-4 text-ink-muted">記録と香りの共鳴から、ワイン仲間を探す</p></span>
          <Button variant="secondary" size="sm" className="shrink-0 px-3 text-[10px]" onClick={openPeople}>探す</Button>
        </Card>
      </section>

      <section aria-labelledby="business-title">
        <Card className="flex items-center gap-3 bg-gradient-to-r from-surface to-surface-muted/60 p-3.5">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-bordeaux/8 text-bordeaux"><Icon name="wine" size={21} /></span>
          <span className="min-w-0 flex-1"><h2 id="business-title" className="font-display text-[13px] font-semibold text-ink">事業者を探す</h2><p className="mt-0.5 text-[9px] leading-4 text-ink-muted">取扱品種・産地の相性から、認証済み事業者を探す</p></span>
          <Button variant="secondary" size="sm" className="shrink-0 px-3 text-[10px]" onClick={() => setSheet({ type: "business" })}>探す</Button>
        </Card>
      </section>

      <Sheet open={sheet?.type === "people"} onClose={() => setSheet(null)} labelledBy="people-sheet-title" className="pb-7">
        <div className="mb-4 flex items-center justify-between">
          <div><h2 id="people-sheet-title" className="font-display text-xl font-semibold text-bordeaux">感性でつながる</h2><p className="mt-1 text-[10px] text-ink-muted">好きな品種・産地・香りの重なりから並んでいます</p></div>
          <button type="button" aria-label="閉じる" onClick={() => setSheet(null)} className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted"><Icon name="close" size={18} /></button>
        </div>

        <SearchField
          aria-label="名前やユーザーネームで検索"
          placeholder="名前やユーザーネームで検索"
          value={peopleQuery}
          onChange={(event) => setPeopleQuery(event.target.value)}
          className="mb-3.5"
        />

        <div className="space-y-2.5">
          {rankedPeople.length === 0 && (
            <p className="px-1 py-6 text-center text-[11px] text-ink-muted">該当するユーザーが見つかりませんでした</p>
          )}
          {rankedPeople.map((person) => {
            const following = followingUserIds.includes(person.id);
            const name = person.displayName || person.username || "名前未設定";
            const preferenceTags = [...(person.favoriteVarietals || []), ...(person.favoriteRegions || [])].slice(0, 4);
            return (
              <Card as="article" key={person.id} className="p-3.5">
                <div className="flex items-start gap-3">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-bordeaux/8 font-display text-sm text-bordeaux">{name.slice(0, 1)}</span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-[14px] font-semibold text-ink">{name}{person.location && <span className="ml-2 font-ui text-[9px] font-normal text-ink-muted">{person.location}</span>}</h3>
                    {person.comment && <p className="mt-1 line-clamp-2 text-[10px] leading-[1.65] text-ink-muted">「{person.comment}」</p>}
                    {preferenceTags.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{preferenceTags.map((tag) => <span key={tag} className="rounded-pill bg-bordeaux/8 px-2 py-0.5 text-[8px] text-bordeaux">{tag}</span>)}</div>}
                  </div>
                  <span className="shrink-0 text-right"><strong className="block font-display text-[18px] text-bordeaux">{person.score}</strong><small className="text-[8px] text-ink-muted">% 相性</small></span>
                </div>
                <div className="mt-3 flex gap-2">
                  <Button variant={following ? "muted" : "secondary"} size="sm" className="flex-1 text-[10px]" onClick={() => onToggleFollow(person)}>{following ? "フォロー中" : "フォロー"}</Button>
                  <Button size="sm" className="flex-1 text-[10px]" onClick={() => { setSheet(null); onOpenProfile(person.id); }}>プロフィールを見る</Button>
                </div>
              </Card>
            );
          })}
        </div>
      </Sheet>

      <Sheet open={sheet?.type === "business"} onClose={() => setSheet(null)} labelledBy="business-sheet-title" className="pb-7">
        <div className="mb-4 flex items-center justify-between">
          <div><h2 id="business-sheet-title" className="font-display text-xl font-semibold text-bordeaux">事業者を探す</h2><p className="mt-1 text-[10px] text-ink-muted">取扱品種・産地・タイプの重なりから並んでいます</p></div>
          <button type="button" aria-label="閉じる" onClick={() => setSheet(null)} className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted"><Icon name="close" size={18} /></button>
        </div>

        <SearchField
          aria-label="事業者名・所在地・品種・産地で検索"
          placeholder="事業者名・所在地・品種・産地で検索"
          value={businessQuery}
          onChange={(event) => setBusinessQuery(event.target.value)}
          className="mb-3"
        />

        <div className="mb-3.5 flex flex-wrap gap-1.5">
          <Chip active={!businessCategoryFilter} onClick={() => setBusinessCategoryFilter("")}>すべて</Chip>
          {BUSINESS_CATEGORIES.map((category) => (
            <Chip key={category} active={businessCategoryFilter === category} onClick={() => setBusinessCategoryFilter(businessCategoryFilter === category ? "" : category)}>{category}</Chip>
          ))}
        </div>

        <div className="space-y-2.5">
          {rankedBusinesses.length === 0 && (
            <p className="px-1 py-6 text-center text-[11px] text-ink-muted">該当する事業者が見つかりませんでした</p>
          )}
          {rankedBusinesses.map((business) => {
            const name = business.businessName || "事業者";
            const matchedTags = [...(business.handledVarietals || []), ...(business.handledRegions || [])].slice(0, 4);
            return (
              <Card as="article" key={business.id} className="p-3.5">
                <div className="flex items-start gap-3">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-bordeaux/8 font-display text-sm text-bordeaux">{name.slice(0, 1)}</span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-[14px] font-semibold text-ink">{name}<span className="ml-2 inline-flex items-center gap-1 font-ui text-[9px] font-normal text-champagne"><Icon name="check" size={10} />認証済み</span></h3>
                    <p className="mt-0.5 font-ui text-[9px] text-ink-muted">{business.businessCategory}{business.businessLocation ? ` ・ ${business.businessLocation}` : ""}</p>
                    {matchedTags.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{matchedTags.map((tag) => <span key={tag} className="rounded-pill bg-bordeaux/8 px-2 py-0.5 text-[8px] text-bordeaux">{tag}</span>)}</div>}
                  </div>
                  <span className="shrink-0 text-right"><strong className="block font-display text-[18px] text-bordeaux">{business.score}</strong><small className="text-[8px] text-ink-muted">% 相性</small></span>
                </div>
                <div className="mt-3">
                  <Button size="sm" className="w-full text-[10px]" onClick={() => { setSheet(null); onOpenProfile(business.id); }}>プロフィールを見る</Button>
                </div>
              </Card>
            );
          })}
        </div>
      </Sheet>
    </div>
  );
}

export default Discover;
