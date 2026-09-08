import React, { useEffect, useRef, useState } from "react";
import { db } from "../firebase";
import { doc, getDoc, onSnapshot, collection, query, orderBy } from "firebase/firestore";
import { Button, Icon, Sheet, StatePanel } from "./ui/index.js";
import { sendChatMessage, markChatRead, blockUser, reportContent } from "../services/social.js";

const REPORT_REASONS = ["スパム・迷惑行為", "誹謗中傷・嫌がらせ", "不適切な内容", "その他"];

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

function formatTime(value) {
  const date = value?.toDate ? value.toDate() : null;
  if (!date) return "";
  return date.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" });
}

export default function Chat({ chatId, currentUser, onBack, onOpenProfile, onOpenPost, onToast = () => {} }) {
  const [chat, setChat] = useState(null);
  const [loadingChat, setLoadingChat] = useState(true);
  const [otherProfile, setOtherProfile] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const bottomRef = useRef(null);

  const otherId = chat?.participantIds?.find((id) => id !== currentUser?.id);

  useEffect(() => {
    setLoadingChat(true);
    const unsubscribe = onSnapshot(
      doc(db, "chats", chatId),
      (snap) => {
        setChat(snap.exists() ? { ...snap.data(), id: snap.id } : null);
        setLoadingChat(false);
      },
      (error) => {
        console.error("チャットの読み込みに失敗しました:", error);
        setLoadingChat(false);
      }
    );
    return unsubscribe;
  }, [chatId]);

  useEffect(() => {
    if (!otherId) return;
    getDoc(doc(db, "users", otherId))
      .then((snap) => { if (snap.exists()) setOtherProfile(snap.data()); })
      .catch((error) => console.error("相手プロフィールの取得に失敗しました:", error));
  }, [otherId]);

  useEffect(() => {
    const q = query(collection(db, "chats", chatId, "messages"), orderBy("createdAt", "asc"));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => setMessages(snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))),
      (error) => console.error("メッセージの読み込みに失敗しました:", error)
    );
    return unsubscribe;
  }, [chatId]);

  useEffect(() => {
    if (currentUser?.id) markChatRead(chatId, currentUser.id).catch((error) => console.error("既読の更新に失敗しました:", error));
  }, [chatId, currentUser?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  const submit = async (event) => {
    event.preventDefault();
    const value = text.trim();
    if (!value || !currentUser) return;
    setSending(true);
    try {
      await sendChatMessage(chatId, currentUser.id, value);
      setText("");
    } catch (error) {
      console.error("メッセージの送信に失敗しました:", error);
      onToast("送信できませんでした");
    } finally {
      setSending(false);
    }
  };

  const handleBlock = async () => {
    if (!currentUser || !otherId) return;
    setMenuOpen(false);
    try {
      await blockUser(currentUser.id, otherId);
      onToast(`${otherProfile?.displayName || "このユーザー"}さんをブロックしました`);
      onBack();
    } catch (error) {
      console.error("ブロックに失敗しました:", error);
      onToast("ブロックできませんでした");
    }
  };

  const submitReport = async (reason) => {
    if (!currentUser || !otherId) return;
    try {
      await reportContent({ reporterId: currentUser.id, targetType: "user", targetId: otherId, reason });
      onToast("報告を受け付けました");
    } catch (error) {
      console.error("報告に失敗しました:", error);
      onToast("報告できませんでした");
    } finally {
      setReportOpen(false);
      setMenuOpen(false);
    }
  };

  if (loadingChat) {
    return (
      <div className="-mx-4 -mt-5 flex min-h-full items-center justify-center bg-canvas">
        <Icon name="spinner" size={26} className="animate-spin text-champagne" />
      </div>
    );
  }

  if (!chat) {
    return (
      <div className="-mx-4 -mt-5 min-h-full bg-canvas">
        <header className="sticky top-0 z-10 flex min-h-[58px] items-center gap-2 border-b border-line bg-surface/95 px-3 backdrop-blur-md">
          <button type="button" onClick={onBack} aria-label="前の画面へ戻る" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink transition hover:bg-surface-muted active:scale-95">
            <Icon name="chevronRight" size={20} className="rotate-180" />
          </button>
        </header>
        <StatePanel state="empty" title="この会話は見つかりませんでした" className="mx-4 mt-4" />
      </div>
    );
  }

  const otherName = otherProfile?.displayName || otherProfile?.username || "名前未設定";

  return (
    <div className="-mx-4 -mt-5 flex min-h-full flex-col bg-canvas">
      <header className="sticky top-0 z-10 flex min-h-[58px] items-center gap-2 border-b border-line bg-surface/95 px-3 backdrop-blur-md">
        <button type="button" onClick={onBack} aria-label="前の画面へ戻る" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink transition hover:bg-surface-muted active:scale-95">
          <Icon name="chevronRight" size={20} className="rotate-180" />
        </button>
        <button type="button" onClick={() => onOpenProfile(otherId)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
          <Avatar image={otherProfile?.profileImage} name={otherName} />
          <span className="truncate font-display text-[15px] font-semibold text-ink">{otherName}</span>
        </button>
        <button type="button" onClick={() => setMenuOpen(true)} aria-label="その他の操作" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-muted transition hover:bg-surface-muted">
          <Icon name="more" size={18} />
        </button>
      </header>

      {chat.contextPost?.id && (
        <button type="button" onClick={() => onOpenPost(chat.contextPost.id)} className="flex items-center gap-2.5 border-b border-line bg-surface-muted/60 px-4 py-2.5 text-left">
          {chat.contextPost.photo && <img src={chat.contextPost.photo} alt="" className="h-9 w-9 shrink-0 rounded-[8px] object-cover" />}
          <span className="min-w-0 flex-1">
            <span className="block text-[9px] text-ink-muted">きっかけになった投稿</span>
            <span className="block truncate font-ui text-[11.5px] text-ink">{chat.contextPost.name || "名称未設定のワイン"}</span>
          </span>
          <Icon name="chevronRight" size={16} className="shrink-0 text-ink-muted" />
        </button>
      )}

      <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-4">
        {messages.map((message) => {
          const mine = message.senderId === currentUser?.id;
          return (
            <div key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[78%] rounded-[16px] px-3.5 py-2.5 ${mine ? "bg-bordeaux text-surface" : "border border-line bg-surface text-ink"}`}>
                <p className="whitespace-pre-wrap font-ui text-[13px] leading-[1.6]">{message.text}</p>
                <p className={`mt-1 text-[8.5px] ${mine ? "text-surface/70" : "text-ink-muted"}`}>{formatTime(message.createdAt)}</p>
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
          placeholder="メッセージを送る"
          className="min-h-11 flex-1 resize-none rounded-[18px] border border-line bg-surface-muted/60 px-3.5 py-2.5 font-ui text-[13px] text-ink outline-none focus:border-bordeaux/50"
        />
        <Button type="submit" size="icon" disabled={!text.trim() || sending} aria-label="送信"><Icon name="chevronRight" size={18} /></Button>
      </form>

      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} labelledBy="chat-menu-title">
        <h2 id="chat-menu-title" className="font-display text-lg font-semibold text-bordeaux">その他の操作</h2>
        <div className="mt-4 space-y-2">
          <Button variant="secondary" className="w-full" onClick={() => setReportOpen(true)}>{otherName}さんを報告する</Button>
          <Button variant="danger" className="w-full" onClick={handleBlock}>{otherName}さんをブロックする</Button>
        </div>
      </Sheet>

      <Sheet open={reportOpen} onClose={() => setReportOpen(false)} labelledBy="report-chat-title">
        <h2 id="report-chat-title" className="font-display text-lg font-semibold text-bordeaux">ユーザーを報告する</h2>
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
