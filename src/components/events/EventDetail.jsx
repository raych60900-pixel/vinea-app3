import React, { useEffect, useMemo, useState } from "react";
import { db } from "../../firebase";
import { doc, getDoc, onSnapshot, collection, query, where } from "firebase/firestore";
import { Button, Icon, Sheet, StatePanel, Card } from "../ui/index.js";
import { eventMatchScore } from "../../utils/matching.js";
import { EVENT_PAYMENT_OPTIONS } from "../../data/constants.js";
import {
  applyToEvent,
  cancelEventApplication,
  leaveEvent,
  respondToEventApplication,
  removeParticipant,
  cancelEvent,
  joinOfficialEvent,
} from "../../services/events.js";
import { blockUser, reportContent } from "../../services/social.js";
import EventForm from "./EventForm.jsx";

const REPORT_REASONS = ["スパム・迷惑行為", "誹謗中傷・嫌がらせ", "不適切な内容", "開催後のトラブル", "その他"];
const inputClass = "mt-1.5 w-full rounded-control border border-line bg-surface px-3.5 py-3 text-[13px] text-ink outline-none placeholder:text-ink-muted/65 focus:border-bordeaux";
const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

function formatDateTime(startAt) {
  const date = startAt?.toDate ? startAt.toDate() : null;
  if (!date) return "日程未定";
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日(${WEEKDAYS[date.getDay()]}) ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function Avatar({ image, name, size = 36 }) {
  return (
    <span
      style={{ width: size, height: size }}
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-champagne/70 bg-[radial-gradient(circle_at_35%_25%,#f8e9e3,transparent_64%),#f4ece7] font-display text-bordeaux"
    >
      {image ? <img src={image} alt="" className="h-full w-full object-cover" /> : (name || "宵").slice(0, 1)}
    </span>
  );
}

function Field({ label, value }) {
  if (!value) return null;
  return (
    <div>
      <p className="mb-1 font-ui text-[9px] tracking-[.05em] text-ink-muted">{label}</p>
      <p className="font-ui text-[12px] leading-[1.7] text-ink">{value}</p>
    </div>
  );
}

const KIND_LABEL = { official: "公式ワイン会", community: "コミュニティ発のワイン会", user: "ユーザー主催のワイン会" };

export default function EventDetail({ eventId, currentUser, onBack, onOpenProfile, onOpenEventChat = () => {}, onToast = () => {} }) {
  const [event, setEvent] = useState(null);
  const [loadingEvent, setLoadingEvent] = useState(true);
  const [profiles, setProfiles] = useState({});
  const [pendingApplications, setPendingApplications] = useState([]);
  const [myApplication, setMyApplication] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [applyOpen, setApplyOpen] = useState(false);
  const [applyMessage, setApplyMessage] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [reportOpen, setReportOpen] = useState(false);

  const isHost = Boolean(currentUser && event && currentUser.id === event.hostId);
  const participantIds = event?.participantIds || [];
  const isParticipant = Boolean(currentUser && participantIds.includes(currentUser.id));
  const isBanned = Boolean(currentUser && (event?.bannedIds || []).includes(currentUser.id));
  const isFull = Boolean(event?.capacity) && participantIds.length >= event.capacity;
  const isCancelled = event?.status === "cancelled";
  const isPast = event?.startAt?.toDate ? event.startAt.toDate().getTime() < Date.now() : false;
  const score = useMemo(() => (event ? eventMatchScore(currentUser, event) : 0), [currentUser, event]);
  const paymentLabel = EVENT_PAYMENT_OPTIONS.find((option) => option.value === event?.paymentMethod)?.label;

  useEffect(() => {
    setLoadingEvent(true);
    const unsubscribe = onSnapshot(
      doc(db, "events", eventId),
      (snap) => { setEvent(snap.exists() ? { ...snap.data(), id: snap.id } : null); setLoadingEvent(false); },
      (error) => { console.error("ワイン会の読み込みに失敗しました:", error); setLoadingEvent(false); }
    );
    return unsubscribe;
  }, [eventId]);

  useEffect(() => {
    const missing = participantIds.filter((id) => !profiles[id]);
    if (missing.length === 0) return;
    missing.forEach((id) => {
      getDoc(doc(db, "users", id))
        .then((snap) => { if (snap.exists()) setProfiles((current) => ({ ...current, [id]: snap.data() })); })
        .catch((error) => console.error("参加者情報の取得に失敗しました:", error));
    });
  }, [participantIds, profiles]);

  useEffect(() => {
    if (!isHost) { setPendingApplications([]); return; }
    const q = query(collection(db, "eventApplications"), where("eventId", "==", eventId), where("hostId", "==", currentUser.id), where("status", "==", "pending"));
    const unsubscribe = onSnapshot(q, (snapshot) => setPendingApplications(snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))), (error) => console.error("参加申請の読み込みに失敗しました:", error));
    return unsubscribe;
  }, [isHost, eventId, currentUser?.id]);

  useEffect(() => {
    if (!currentUser?.id || isHost) { setMyApplication(null); return; }
    const q = query(collection(db, "eventApplications"), where("eventId", "==", eventId), where("userId", "==", currentUser.id), where("status", "==", "pending"));
    const unsubscribe = onSnapshot(q, (snapshot) => setMyApplication(snapshot.docs[0] ? { ...snapshot.docs[0].data(), id: snapshot.docs[0].id } : null), (error) => console.error("申請状況の読み込みに失敗しました:", error));
    return unsubscribe;
  }, [currentUser?.id, isHost, eventId]);

  const handleApply = async () => {
    if (!currentUser || !event) return;
    try {
      if (event.kind === "official") {
        await joinOfficialEvent(event, currentUser.id);
        onToast(`「${event.title}」に参加しました`);
      } else {
        await applyToEvent({ event, user: currentUser, message: applyMessage.trim() });
        onToast("参加を申請しました");
      }
      setApplyOpen(false);
      setApplyMessage("");
    } catch (error) {
      console.error("参加申請に失敗しました:", error);
      onToast("参加を申請できませんでした");
    }
  };

  const handleCancelApplication = async () => {
    if (!myApplication) return;
    try {
      await cancelEventApplication(myApplication.id);
      onToast("参加申請を取り消しました");
    } catch (error) {
      console.error("参加申請の取り消しに失敗しました:", error);
      onToast("操作できませんでした");
    }
  };

  const handleLeave = async () => {
    if (!currentUser || !event) return;
    try {
      await leaveEvent(event.id, currentUser.id);
      onToast("参加を取り消しました");
    } catch (error) {
      console.error("参加の取り消しに失敗しました:", error);
      onToast("操作できませんでした");
    }
  };

  const handleRespond = async (application, approve) => {
    try {
      await respondToEventApplication(application, event, approve);
      onToast(approve ? `${application.userName || "参加希望者"}さんを承認しました` : "参加申請を見送りました");
    } catch (error) {
      console.error("参加申請への応答に失敗しました:", error);
      onToast("操作できませんでした");
    }
  };

  const handleRemove = async (participantId, ban = false) => {
    try {
      await removeParticipant(event.id, participantId, { ban });
      onToast(ban ? "参加者を強制退出させ、再参加を制限しました" : "参加者を強制退出させました");
    } catch (error) {
      console.error("強制退出に失敗しました:", error);
      onToast("操作できませんでした");
    }
  };

  const handleCancelEvent = async () => {
    try {
      await cancelEvent(event.id, cancelReason.trim());
      onToast("ワイン会をキャンセルしました");
      setCancelOpen(false);
      setMenuOpen(false);
    } catch (error) {
      console.error("キャンセルに失敗しました:", error);
      onToast("キャンセルできませんでした");
    }
  };

  const handleBlockHost = async () => {
    if (!currentUser || !event) return;
    try {
      await blockUser(currentUser.id, event.hostId);
      onToast("主催者をブロックしました");
      onBack();
    } catch (error) {
      console.error("ブロックに失敗しました:", error);
      onToast("ブロックできませんでした");
    }
  };

  const submitReport = async (reason, targetType) => {
    if (!currentUser || !event) return;
    try {
      await reportContent({ reporterId: currentUser.id, targetType, targetId: targetType === "event" ? event.id : event.hostId, reason });
      onToast("報告を受け付けました");
    } catch (error) {
      console.error("報告に失敗しました:", error);
      onToast("報告できませんでした");
    } finally {
      setReportOpen(false);
      setMenuOpen(false);
    }
  };

  if (loadingEvent) {
    return (
      <div className="-mx-4 -mt-5 flex min-h-full items-center justify-center bg-canvas">
        <Icon name="spinner" size={26} className="animate-spin text-champagne" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="-mx-4 -mt-5 min-h-full bg-canvas">
        <header className="sticky top-0 z-10 flex min-h-[58px] items-center gap-2 border-b border-line bg-surface/95 px-3 backdrop-blur-md">
          <button type="button" onClick={onBack} aria-label="前の画面へ戻る" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink transition hover:bg-surface-muted active:scale-95">
            <Icon name="chevronRight" size={20} className="rotate-180" />
          </button>
        </header>
        <StatePanel state="empty" title="このワイン会は見つかりませんでした" className="mx-4 mt-4" />
      </div>
    );
  }

  const otherParticipants = participantIds.filter((id) => id !== event.hostId);

  return (
    <div className="-mx-4 -mt-5 min-h-full bg-canvas pb-8">
      <header className="sticky top-0 z-10 flex min-h-[58px] items-center gap-2 border-b border-line bg-surface/95 px-3 backdrop-blur-md">
        <button type="button" onClick={onBack} aria-label="前の画面へ戻る" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink transition hover:bg-surface-muted active:scale-95">
          <Icon name="chevronRight" size={20} className="rotate-180" />
        </button>
        <h1 className="min-w-0 flex-1 truncate font-display text-[16px] font-semibold text-bordeaux">ワイン会</h1>
        <button type="button" onClick={() => setMenuOpen(true)} aria-label="その他の操作" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-muted transition hover:bg-surface-muted">
          <Icon name="more" size={18} />
        </button>
      </header>

      <div className="space-y-5 px-4 pb-4 pt-5">
        {isCancelled && (
          <div role="alert" className="rounded-card border border-bordeaux/25 bg-bordeaux/5 px-4 py-3 text-[11px] leading-[1.75] text-bordeaux">
            <span className="mb-1 flex items-center gap-2 font-medium"><Icon name="error" size={16} />このワイン会は中止されました</span>
            {event.cancelReason && <span>{event.cancelReason}</span>}
          </div>
        )}

        <div>
          <p className="mb-1.5 text-[9px] font-medium uppercase tracking-[.18em] text-ink-muted">{KIND_LABEL[event.kind] || KIND_LABEL.user}</p>
          <h2 className="font-display text-[20px] font-semibold leading-[1.4] text-ink">{event.title}</h2>
          <p className="mt-2 whitespace-pre-wrap font-ui text-[12.5px] leading-[1.8] text-ink-muted">{event.description}</p>
        </div>

        <div className="flex items-center gap-3 rounded-card border border-line bg-surface-muted/60 px-3.5 py-3">
          <Avatar image={event.hostPhoto} name={event.hostName} size={38} />
          <div className="min-w-0 flex-1">
            <p className="font-ui text-[9px] text-ink-muted">主催者</p>
            <button type="button" onClick={() => event.hostId !== "vinea-official" && onOpenProfile(event.hostId)} className="truncate text-left font-ui text-[12.5px] text-ink">{event.hostName || "主催者"}</button>
          </div>
          {!isHost && (
            <span className="shrink-0 rounded-pill border border-champagne/40 bg-champagne/10 px-2.5 py-1 text-[9px] font-medium text-bordeaux">相性 {score}%</span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3.5 rounded-card border border-line bg-surface px-4 py-4">
          <Field label="開催日時" value={formatDateTime(event.startAt)} />
          <Field label="定員" value={event.capacity ? `${participantIds.length}/${event.capacity}人` : `${participantIds.length}人参加中`} />
          <Field label="エリア" value={event.area} />
          <Field label="会場" value={event.venue} />
          <Field label="参加条件" value={event.requirements} />
          <Field label="持ち込み条件" value={event.byoRules} />
          <Field label="予算目安" value={event.budget} />
          <Field label="支払い方法" value={[paymentLabel, event.paymentNote].filter(Boolean).join("・")} />
        </div>

        {event.theme?.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {event.theme.map((tag) => <span key={tag} className="rounded-pill border border-line bg-canvas px-2.5 py-1 text-[9px] text-ink-muted">#{tag}</span>)}
          </div>
        )}

        {otherParticipants.length > 0 && (
          <div>
            <h3 className="mb-2.5 font-display text-[14px] font-semibold text-ink">参加者（誰と飲むのか）</h3>
            <div className="space-y-2">
              {otherParticipants.map((id) => {
                const person = profiles[id];
                const name = id === currentUser?.id ? "あなた" : (person?.displayName || person?.username || "読み込み中…");
                return (
                  <button key={id} type="button" onClick={() => onOpenProfile(id)} className="flex w-full items-center gap-3 rounded-control border border-line bg-surface px-3.5 py-2.5 text-left">
                    <Avatar image={person?.profileImage} name={name} size={32} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-ui text-[12px] text-ink">{name}</span>
                      {person?.comment && <span className="block truncate font-ui text-[10px] text-ink-muted">{person.comment}</span>}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {!isCancelled && (
          <div className="space-y-2 pt-1">
            {isHost && (
              <>
                <Button className="w-full" onClick={() => onOpenEventChat(event.id)}><Icon name="mail" size={16} />イベント専用チャットを開く</Button>
                <Button variant="secondary" className="w-full" onClick={() => setManageOpen(true)}>
                  参加者を管理{pendingApplications.length > 0 ? `（申請${pendingApplications.length}件）` : ""}
                </Button>
                <Button variant="secondary" className="w-full" onClick={() => setEditOpen(true)}><Icon name="edit" size={16} />編集する</Button>
                <Button variant="danger" className="w-full" onClick={() => setCancelOpen(true)}>このワイン会をキャンセルする</Button>
              </>
            )}
            {!isHost && isParticipant && (
              <>
                <Button className="w-full" onClick={() => onOpenEventChat(event.id)}><Icon name="mail" size={16} />イベント専用チャットを開く</Button>
                <Button variant="secondary" className="w-full" onClick={handleLeave}>参加を取り消す</Button>
              </>
            )}
            {!isHost && !isParticipant && myApplication && (
              <>
                <Button variant="muted" className="w-full" disabled>承認待ちです</Button>
                <Button variant="secondary" className="w-full" onClick={handleCancelApplication}>申請を取り消す</Button>
              </>
            )}
            {!isHost && !isParticipant && !myApplication && (
              <Button
                className="w-full"
                disabled={isBanned || isFull || event.status !== "open"}
                onClick={() => event.kind === "official" ? handleApply() : setApplyOpen(true)}
              >
                {isBanned ? "参加できません" : isFull || event.status !== "open" ? "満員・受付終了" : event.kind === "official" ? "参加する" : "参加を申請する"}
              </Button>
            )}
          </div>
        )}

        {isPast && !isHost && (
          <Button variant="ghost" className="w-full border border-line" onClick={() => submitReport("開催後のトラブル", "event")}>
            開催後の問題を報告する
          </Button>
        )}
      </div>

      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} labelledBy="event-menu-title">
        <h2 id="event-menu-title" className="font-display text-lg font-semibold text-bordeaux">その他の操作</h2>
        <div className="mt-4 space-y-2">
          <Button variant="secondary" className="w-full" onClick={() => setReportOpen(true)}>ワイン会を通報する</Button>
          {!isHost && (
            <>
              <Button variant="secondary" className="w-full" onClick={() => submitReport("その他", "user")}>主催者を通報する</Button>
              <Button variant="danger" className="w-full" onClick={handleBlockHost}>主催者をブロックする</Button>
            </>
          )}
        </div>
      </Sheet>

      <Sheet open={applyOpen} onClose={() => setApplyOpen(false)} labelledBy="apply-event-title">
        <h2 id="apply-event-title" className="font-display text-lg font-semibold text-bordeaux">参加を申請する</h2>
        <p className="mt-1 text-[10px] text-ink-muted">主催者の承認後に参加確定となります。ひとこと添えると伝わりやすくなります。</p>
        <textarea value={applyMessage} onChange={(event) => setApplyMessage(event.target.value)} maxLength={140} rows={3} placeholder="自己紹介やきっかけ（任意）" className={`${inputClass} resize-none`} />
        <Button onClick={handleApply} className="mt-4 w-full">申請を送る</Button>
      </Sheet>

      <Sheet open={manageOpen} onClose={() => setManageOpen(false)} labelledBy="manage-event-title" className="max-h-[88%]">
        <h2 id="manage-event-title" className="font-display text-lg font-semibold text-bordeaux">参加者を管理</h2>
        {pendingApplications.length > 0 && (
          <div className="mt-4">
            <p className="mb-1.5 font-ui text-[9px] tracking-[.1em] text-ink-muted">承認待ち</p>
            <div className="space-y-2.5">
              {pendingApplications.map((application) => (
                <Card key={application.id} className="p-3.5">
                  <div className="flex items-center gap-3">
                    <Avatar image={application.userPhoto} name={application.userName} size={32} />
                    <span className="min-w-0 flex-1 truncate font-ui text-[12px] text-ink">{application.userName || "名前未設定"}</span>
                  </div>
                  {application.message && <p className="mt-2 font-ui text-[11px] leading-[1.6] text-ink-muted">{application.message}</p>}
                  <div className="mt-3 flex gap-2">
                    <Button size="sm" className="flex-1" onClick={() => handleRespond(application, true)}>承認する</Button>
                    <Button size="sm" variant="secondary" className="flex-1" onClick={() => handleRespond(application, false)}>見送る</Button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}
        <div className="mt-4">
          <p className="mb-1.5 font-ui text-[9px] tracking-[.1em] text-ink-muted">参加者（{participantIds.length}人）</p>
          <div className="space-y-2">
            {participantIds.map((id) => {
              const person = profiles[id];
              const name = id === currentUser?.id ? "あなた" : (person?.displayName || person?.username || "読み込み中…");
              return (
                <div key={id} className="flex items-center gap-3 border-b border-line/70 py-2.5 last:border-0">
                  <button type="button" onClick={() => { setManageOpen(false); onOpenProfile(id); }} className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
                    <Avatar image={person?.profileImage} name={name} size={32} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-ui text-[12px] text-ink">{name}</span>
                      {id === event.hostId && <span className="text-[9px] text-champagne">主催者</span>}
                    </span>
                  </button>
                  {id !== event.hostId && (
                    <div className="flex shrink-0 gap-1.5">
                      <Button size="sm" variant="ghost" className="border border-line px-2 text-[9px]" onClick={() => handleRemove(id, false)}>退出させる</Button>
                      <Button size="sm" variant="danger" className="px-2 text-[9px]" onClick={() => handleRemove(id, true)}>再参加禁止</Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </Sheet>

      <Sheet open={cancelOpen} onClose={() => setCancelOpen(false)} labelledBy="cancel-event-title">
        <h2 id="cancel-event-title" className="font-display text-lg font-semibold text-bordeaux">ワイン会をキャンセルする</h2>
        <p className="mt-1 text-[10px] text-ink-muted">参加者に伝わる理由を入力してください（任意）</p>
        <textarea value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} maxLength={140} rows={3} placeholder="例：会場都合により中止します" className={`${inputClass} resize-none`} />
        <Button variant="danger" onClick={handleCancelEvent} className="mt-4 w-full">キャンセルを確定する</Button>
      </Sheet>

      <Sheet open={reportOpen} onClose={() => setReportOpen(false)} labelledBy="report-event-title">
        <h2 id="report-event-title" className="font-display text-lg font-semibold text-bordeaux">ワイン会を報告する</h2>
        <p className="mt-1 text-[10px] text-ink-muted">理由を選んでください</p>
        <div className="mt-4 space-y-2">
          {REPORT_REASONS.map((reason) => (
            <Button key={reason} variant="secondary" className="w-full justify-start" onClick={() => submitReport(reason, "event")}>{reason}</Button>
          ))}
        </div>
      </Sheet>

      <EventForm
        open={editOpen}
        onClose={() => setEditOpen(false)}
        currentUser={currentUser}
        editingEvent={event}
        onSaved={() => setEditOpen(false)}
        onToast={onToast}
      />
    </div>
  );
}
