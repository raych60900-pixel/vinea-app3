import React, { useEffect, useRef, useState } from "react";
import { db } from "../../firebase";
import { doc, getDoc, onSnapshot, collection, query, orderBy } from "firebase/firestore";
import { Button, Icon, Sheet, StatePanel } from "../ui/index.js";
import { sendEventMessage, markEventRead, leaveEvent, removeParticipant } from "../../services/events.js";
import { blockUser, reportContent } from "../../services/social.js";

const REPORT_REASONS = ["スパム・迷惑行為", "誹謗中傷・嫌がらせ", "不適切な内容", "開催後のトラブル", "その他"];
const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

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

function formatMessageTime(value) {
  const date = value?.toDate ? value.toDate() : null;
  if (!date) return "";
  return date.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" });
}

function formatEventDate(startAt) {
  const date = startAt?.toDate ? startAt.toDate() : null;
  if (!date) return "";
  return `${date.getMonth() + 1}月${date.getDate()}日(${WEEKDAYS[date.getDay()]}) ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export default function EventChat({ eventId, currentUser, onBack, onOpenProfile, onToast = () => {} }) {
  const [event, setEvent] = useState(null);
  const [loadingEvent, setLoadingEvent] = useState(true);
  const [profiles, setProfiles] = useState({});
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const bottomRef = useRef(null);

  const participantIds = event?.participantIds || [];
  const isHost = Boolean(currentUser && event && currentUser.id === event.hostId);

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
    const q = query(collection(db, "events", eventId, "messages"), orderBy("createdAt", "asc"));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => setMessages(snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))),
      (error) => console.error("メッセージの読み込みに失敗しました:", error)
    );
    return unsubscribe;
  }, [eventId]);

  useEffect(() => {
    if (currentUser?.id) markEventRead(eventId, currentUser.id).catch((error) => console.error("既読の更新に失敗しました:", error));
  }, [eventId, currentUser?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  const submit = async (event) => {
    event.preventDefault();
    const value = text.trim();
    if (!value || !currentUser) return;
    setSending(true);
    try {
      await sendEventMessage(eventId, currentUser.id, value);
      setText("");
    } catch (error) {
      console.error("メッセージの送信に失敗しました:", error);
      onToast("送信できませんでした");
    } finally {
      setSending(false);
    }
  };

  const handleLeave = async () => {
    if (!currentUser) return;
    setMenuOpen(false);
    try {
      await leaveEvent(eventId, currentUser.id);
      onToast("参加を取り消しました");
      onBack();
    } catch (error) {
      console.error("参加の取り消しに失敗しました:", error);
      onToast("操作できませんでした");
    }
  };

  const handleRemove = async (participantId, ban = false) => {
    try {
      await removeParticipant(eventId, participantId, { ban });
      onToast(ban ? "参加者を強制退出させ、再参加を制限しました" : "参加者を強制退出させました");
    } catch (error) {
      console.error("強制退出に失敗しました:", error);
      onToast("操作できませんでした");
    }
  };

  const handleBlock = async (participantId) => {
    if (!currentUser) return;
    try {
      await blockUser(currentUser.id, participantId);
      onToast("ブロックしました");
    } catch (error) {
      console.error("ブロックに失敗しました:", error);
      onToast("ブロックできませんでした");
    }
  };

  const submitReport = async (reason) => {
    if (!currentUser) return;
    try {
      await reportContent({ reporterId: currentUser.id, targetType: "event", targetId: eventId, reason });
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

  return (
    <div className="-mx-4 -mt-5 flex min-h-full flex-col bg-canvas">
      <header className="sticky top-0 z-10 flex min-h-[58px] items-center gap-2 border-b border-line bg-surface/95 px-3 backdrop-blur-md">
        <button type="button" onClick={onBack} aria-label="前の画面へ戻る" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink transition hover:bg-surface-muted active:scale-95">
          <Icon name="chevronRight" size={20} className="rotate-180" />
        </button>
        <button type="button" onClick={() => setMembersOpen(true)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bordeaux/8 text-bordeaux"><Icon name="calendar" size={17} /></span>
          <span className="min-w-0">
            <span className="block truncate font-display text-[15px] font-semibold text-ink">{event.title}</span>
            <span className="block truncate font-ui text-[9px] text-ink-muted">{formatEventDate(event.startAt)}</span>
          </span>
        </button>
        <button type="button" onClick={() => setMenuOpen(true)} aria-label="その他の操作" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-muted transition hover:bg-surface-muted">
          <Icon name="more" size={18} />
        </button>
      </header>

      <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <StatePanel state="empty" title="まだメッセージがありません" description="当日の連絡や持参ワインの相談を始めましょう" />
        )}
        {messages.map((message) => {
          const mine = message.senderId === currentUser?.id;
          const sender = profiles[message.senderId];
          const senderName = sender?.displayName || sender?.username || "";
          return (
            <div key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[78%] rounded-[16px] px-3.5 py-2.5 ${mine ? "bg-bordeaux text-surface" : "border border-line bg-surface text-ink"}`}>
                {!mine && <p className="mb-0.5 font-ui text-[9px] font-medium text-bordeaux">{senderName}</p>}
                <p className="whitespace-pre-wrap font-ui text-[13px] leading-[1.6]">{message.text}</p>
                <p className={`mt-1 text-[8.5px] ${mine ? "text-surface/70" : "text-ink-muted"}`}>{formatMessageTime(message.createdAt)}</p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={submit} className="flex items-end gap-2 border-t border-line bg-surface px-3 py-2.5">
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={500}
          rows={1}
          placeholder="当日の連絡・持参ワインの相談など"
          className="min-h-11 flex-1 resize-none rounded-[18px] border border-line bg-surface-muted/60 px-3.5 py-2.5 font-ui text-[13px] text-ink outline-none focus:border-bordeaux/50"
        />
        <Button type="submit" size="icon" disabled={!text.trim() || sending} aria-label="送信"><Icon name="chevronRight" size={18} /></Button>
      </form>

      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} labelledBy="event-chat-menu-title">
        <h2 id="event-chat-menu-title" className="font-display text-lg font-semibold text-bordeaux">その他の操作</h2>
        <div className="mt-4 space-y-2">
          <Button variant="secondary" className="w-full" onClick={() => { setMenuOpen(false); setMembersOpen(true); }}><Icon name="users" size={16} />参加者一覧</Button>
          <Button variant="secondary" className="w-full" onClick={() => setReportOpen(true)}>ワイン会を通報する</Button>
          {!isHost && <Button variant="danger" className="w-full" onClick={handleLeave}>参加を取り消す</Button>}
        </div>
      </Sheet>

      <Sheet open={membersOpen} onClose={() => setMembersOpen(false)} labelledBy="event-members-title" className="max-h-[85%]">
        <h2 id="event-members-title" className="font-display text-lg font-semibold text-bordeaux">参加者（{participantIds.length}人）</h2>
        <div className="mt-4 space-y-2">
          {participantIds.map((id) => {
            const person = profiles[id];
            const name = id === currentUser?.id ? "あなた" : (person?.displayName || person?.username || "読み込み中…");
            return (
              <div key={id} className="flex items-center gap-3 border-b border-line/70 py-2.5 last:border-0">
                <button type="button" onClick={() => { setMembersOpen(false); onOpenProfile(id); }} className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
                  <Avatar image={person?.profileImage} name={name} size={34} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-ui text-[12px] text-ink">{name}</span>
                    {id === event.hostId && <span className="text-[9px] text-champagne">主催者</span>}
                  </span>
                </button>
                {id !== currentUser?.id && (
                  <div className="flex shrink-0 gap-1.5">
                    {isHost && id !== event.hostId && (
                      <>
                        <Button size="sm" variant="ghost" className="border border-line px-2 text-[9px]" onClick={() => handleRemove(id, false)}>退出させる</Button>
                        <Button size="sm" variant="danger" className="px-2 text-[9px]" onClick={() => handleRemove(id, true)}>再参加禁止</Button>
                      </>
                    )}
                    {!isHost && <Button size="sm" variant="ghost" className="border border-line px-2 text-[9px]" onClick={() => handleBlock(id)}>ブロック</Button>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Sheet>

      <Sheet open={reportOpen} onClose={() => setReportOpen(false)} labelledBy="report-event-chat-title">
        <h2 id="report-event-chat-title" className="font-display text-lg font-semibold text-bordeaux">ワイン会を報告する</h2>
        <p className="mt-1 text-[10px] text-ink-muted">理由を選んでください</p>
        <div className="mt-4 space-y-2">
          {REPORT_REASONS.map((reason) => (
            <Button key={reason} variant="secondary" className="w-full justify-start" onClick={() => submitReport(reason)}>{reason}</Button>
          ))}
        </div>
      </Sheet>
    </div>
  );
}
