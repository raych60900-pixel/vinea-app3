import React, { useEffect, useMemo, useState } from "react";
import { db } from "../../firebase";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { Icon, SearchField, Chip } from "../ui/index.js";
import { eventMatchScore } from "../../utils/matching.js";
import { OFFICIAL_EVENTS, GROUP_THEME_TAGS, EVENT_KIND_LABELS } from "../../data/constants.js";
import { ensureOfficialEvents, cancelEventApplication } from "../../services/events.js";

const normalize = (value) => String(value || "").normalize("NFKC").toLowerCase().trim();
const QUICK_THEMES = ["初心者歓迎", "ナチュール", "ワインバー巡り", "産地研究", "泡好き", "1万円以下のワイン"];
const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

function Eyebrow({ children, tone = "muted" }) {
  return <p className={`m-0 text-[9px] font-medium uppercase tracking-[.18em] ${tone === "gold" ? "text-champagne" : "text-ink-muted"}`}>{children}</p>;
}

function formatDateTime(startAt) {
  const date = startAt?.toDate ? startAt.toDate() : null;
  if (!date) return "日程未定";
  return `${date.getMonth() + 1}月${date.getDate()}日(${WEEKDAYS[date.getDay()]}) ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function ThemeChips({ theme = [] }) {
  if (!theme.length) return null;
  return (
    <div className="mb-3 flex flex-wrap gap-1.5">
      {theme.map((tag) => <span key={tag} className="rounded-pill border border-line bg-canvas px-2.5 py-1 text-[9px] text-ink-muted">#{tag}</span>)}
    </div>
  );
}

function EventCard({ event, score, onOpen, statusLabel }) {
  const count = (event.participantIds || []).length;
  return (
    <button type="button" onClick={onOpen} className="mb-3 block w-full animate-vinea-card rounded-card border border-line bg-surface px-4 py-4 text-left shadow-card transition hover:border-bordeaux/25">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Eyebrow tone={event.kind === "official" || event.kind === "business" ? "gold" : "muted"}>
            {EVENT_KIND_LABELS[event.kind] || "ユーザー主催"}
          </Eyebrow>
          <h3 className="mt-1.5 font-display text-[16px] font-semibold leading-[1.45] tracking-[.02em] text-ink">{event.title}</h3>
        </div>
        {typeof score === "number" && (
          <span className="shrink-0 rounded-pill border border-champagne/40 bg-champagne/10 px-2.5 py-1 text-[9px] font-medium text-bordeaux">相性 {score}%</span>
        )}
      </div>
      <p className="my-2 flex items-center gap-1.5 text-[10.5px] text-ink-muted"><Icon name="calendar" size={13} />{formatDateTime(event.startAt)}</p>
      <p className="mb-2.5 flex items-center gap-1.5 text-[10.5px] text-ink-muted"><Icon name="location" size={13} />{event.area}{event.venue ? `・${event.venue}` : ""}</p>
      <ThemeChips theme={event.theme} />
      <div className="flex items-center justify-between">
        <span className="text-[9px] text-ink-muted">{event.capacity ? `定員${event.capacity}人（${count}人参加）` : `${count}人参加中`}</span>
        {statusLabel && <span className="text-[9px] font-medium text-bordeaux">{statusLabel}</span>}
      </div>
    </button>
  );
}

export default function EventsPanel({ currentUser, view, onOpenEvent = () => {}, onToast = () => {} }) {
  const [events, setEvents] = useState([]);
  const [myApplications, setMyApplications] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [areaFilter, setAreaFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("all");
  const [themeFilters, setThemeFilters] = useState([]);

  useEffect(() => {
    ensureOfficialEvents(OFFICIAL_EVENTS).catch((error) => console.error("公式ワイン会の準備に失敗しました:", error));
  }, []);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "events"),
      (snapshot) => setEvents(snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))),
      (error) => console.error("ワイン会一覧の読み込みに失敗しました:", error)
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!currentUser?.id) { setMyApplications([]); return; }
    const q = query(collection(db, "eventApplications"), where("userId", "==", currentUser.id), where("status", "==", "pending"));
    const unsubscribe = onSnapshot(q, (snapshot) => setMyApplications(snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))), (error) => console.error("参加申請の読み込みに失敗しました:", error));
    return unsubscribe;
  }, [currentUser?.id]);

  const appliedEventIds = useMemo(() => new Set(myApplications.map((application) => application.eventId)), [myApplications]);

  const hostingEvents = useMemo(
    () => events.filter((event) => event.hostId === currentUser?.id && event.status !== "cancelled").sort((a, b) => (a.startAt?.toMillis?.() || 0) - (b.startAt?.toMillis?.() || 0)),
    [events, currentUser?.id]
  );
  const joiningEvents = useMemo(
    () => events.filter((event) => event.hostId !== currentUser?.id && (event.participantIds || []).includes(currentUser?.id)).sort((a, b) => (a.startAt?.toMillis?.() || 0) - (b.startAt?.toMillis?.() || 0)),
    [events, currentUser?.id]
  );

  const officialEvents = useMemo(() => events.filter((event) => event.kind === "official" && event.status !== "cancelled"), [events]);

  const searchTerm = normalize(searchText);
  const now = Date.now();
  const toggleThemeFilter = (tag) => setThemeFilters((current) => current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag]);

  const discoverEvents = useMemo(() => {
    return events
      .filter((event) => event.kind !== "official")
      .filter((event) => event.status === "open")
      .filter((event) => event.hostId !== currentUser?.id)
      .filter((event) => !(event.participantIds || []).includes(currentUser?.id))
      .filter((event) => !(event.bannedIds || []).includes(currentUser?.id))
      .filter((event) => !areaFilter || normalize(event.area).includes(normalize(areaFilter)))
      .filter((event) => {
        if (dateFilter === "all") return true;
        const time = event.startAt?.toMillis?.();
        if (!time) return false;
        const days = dateFilter === "week" ? 7 : 30;
        return time >= now && time <= now + days * 86400000;
      })
      .filter((event) => !themeFilters.length || themeFilters.some((tag) => (event.theme || []).includes(tag)))
      .filter((event) => !searchTerm || [event.title, event.description, event.area, ...(event.theme || [])].some((value) => normalize(value).includes(searchTerm)))
      .map((event) => ({ ...event, score: eventMatchScore(currentUser, event), applied: appliedEventIds.has(event.id) }))
      .sort((a, b) => b.score - a.score);
  }, [events, currentUser, areaFilter, dateFilter, themeFilters, searchTerm, appliedEventIds, now]);

  const cancelApplication = async (application) => {
    try {
      await cancelEventApplication(application.id);
      onToast("参加申請を取り消しました");
    } catch (error) {
      console.error("参加申請の取り消しに失敗しました:", error);
      onToast("操作できませんでした");
    }
  };

  if (view === "mine") {
    return (
      <>
        {myApplications.length > 0 && (
          <section aria-labelledby="my-event-requests-title" className="mb-5">
            <div className="mb-2.5 border-b border-line pb-2"><Eyebrow><span id="my-event-requests-title">申請中のワイン会</span></Eyebrow></div>
            {myApplications.map((application) => {
              const event = events.find((item) => item.id === application.eventId);
              return (
                <div key={application.id} className="mb-2 flex items-center justify-between rounded-control border border-line bg-surface px-3.5 py-3">
                  <span className="min-w-0 flex-1 truncate text-[11px] text-ink">{event?.title || "ワイン会"}</span>
                  <button type="button" onClick={() => cancelApplication(application)} className="shrink-0 text-[9px] text-bordeaux">取り消す</button>
                </div>
              );
            })}
          </section>
        )}

        <section aria-labelledby="hosting-events-title" className="mb-6">
          <div className="mb-2.5 border-b border-line pb-2"><Eyebrow><span id="hosting-events-title">主催中のワイン会</span></Eyebrow></div>
          {hostingEvents.length ? hostingEvents.map((event) => <EventCard key={event.id} event={event} onOpen={() => onOpenEvent(event.id)} />) : (
            <div className="rounded-card border border-dashed border-line bg-surface px-5 py-8 text-center">
              <Icon name="calendar" size={22} className="mx-auto mb-2 text-ink-muted" />
              <p className="text-[11px] text-ink-muted">まだ主催しているワイン会はありません</p>
            </div>
          )}
        </section>

        <section aria-labelledby="joining-events-title">
          <div className="mb-2.5 border-b border-line pb-2"><Eyebrow><span id="joining-events-title">参加予定のワイン会</span></Eyebrow></div>
          {joiningEvents.length ? joiningEvents.map((event) => <EventCard key={event.id} event={event} onOpen={() => onOpenEvent(event.id)} />) : (
            <div className="rounded-card border border-dashed border-line bg-surface px-5 py-8 text-center">
              <Icon name="calendar" size={22} className="mx-auto mb-2 text-ink-muted" />
              <p className="text-[11px] text-ink-muted">参加予定のワイン会はまだありません</p>
            </div>
          )}
        </section>
      </>
    );
  }

  return (
    <>
      <section aria-label="ワイン会を探す" className="mb-5">
        <SearchField value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="タイトル・エリアで検索" className="mb-3" />
        <input
          value={areaFilter}
          onChange={(event) => setAreaFilter(event.target.value)}
          placeholder="エリアで絞り込み（例：東京）"
          className="mb-3 w-full rounded-control border border-line bg-surface px-3.5 py-2.5 text-[12px] text-ink outline-none placeholder:text-ink-muted/65 focus:border-bordeaux"
        />
        <div className="mb-3 flex gap-2">
          {[{ id: "all", label: "指定なし" }, { id: "week", label: "今週" }, { id: "month", label: "今月" }].map((option) => (
            <Chip key={option.id} active={dateFilter === option.id} onClick={() => setDateFilter(option.id)}>{option.label}</Chip>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_THEMES.map((tag) => <Chip key={tag} active={themeFilters.includes(tag)} onClick={() => toggleThemeFilter(tag)}>{tag}</Chip>)}
        </div>
      </section>

      {officialEvents.length > 0 && (
        <section aria-labelledby="official-events-title" className="mb-6">
          <div className="mb-2.5 flex items-center gap-2 border-b border-line pb-2"><Icon name="star" size={14} className="text-champagne" /><Eyebrow tone="gold"><span id="official-events-title">公式ワイン会</span></Eyebrow></div>
          <p className="mb-3 text-[10px] leading-[1.7] text-ink-muted">まずは公式のワイン会から。安心して参加できます。</p>
          {officialEvents.map((event) => (
            <EventCard key={event.id} event={event} onOpen={() => onOpenEvent(event.id)} />
          ))}
        </section>
      )}

      <section aria-labelledby="discover-events-title">
        <div className="mb-2.5 border-b border-line pb-2"><Eyebrow><span id="discover-events-title">{searchText || areaFilter || themeFilters.length ? "検索結果" : "あなたに合いそうなワイン会"}</span></Eyebrow></div>
        {discoverEvents.length === 0 && (
          <div className="rounded-card border border-dashed border-line bg-surface px-5 py-8 text-center">
            <Icon name="search" size={22} className="mx-auto mb-2 text-ink-muted" />
            <p className="text-[11px] text-ink-muted">該当するワイン会はありません</p>
          </div>
        )}
        {discoverEvents.map((event) => (
          <EventCard
            key={event.id}
            event={event}
            score={event.score}
            statusLabel={event.applied ? "承認待ち" : undefined}
            onOpen={() => onOpenEvent(event.id)}
          />
        ))}
      </section>
    </>
  );
}
