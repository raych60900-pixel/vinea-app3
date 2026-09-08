import React, { useEffect, useState } from "react";
import { db } from "../firebase";
import { collection, query, where, onSnapshot, doc, getDoc } from "firebase/firestore";
import { Button, Card, Icon, StatePanel } from "./ui/index.js";
import { acceptMessageRequest, rejectMessageRequest } from "../services/social.js";

function Avatar({ image, name, size = 40 }) {
  return (
    <span
      style={{ width: size, height: size }}
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-champagne/70 bg-[radial-gradient(circle_at_35%_25%,#f8e9e3,transparent_64%),#f4ece7] font-display text-bordeaux"
    >
      {image ? <img src={image} alt="" className="h-full w-full object-cover" /> : (name || "宵").slice(0, 1)}
    </span>
  );
}

function formatDate(value) {
  const date = value?.toDate ? value.toDate() : value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("ja-JP", { month: "long", day: "numeric" }) + " " + date.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" });
}

const STATUS_LABEL = { pending: "承認待ち", rejected: "見送り" };

export default function MessageList({ currentUser, onBack, onOpenChat, onToast = () => {} }) {
  const [incoming, setIncoming] = useState([]);
  const [sent, setSent] = useState([]);
  const [chats, setChats] = useState([]);
  const [profiles, setProfiles] = useState({});
  const [respondingId, setRespondingId] = useState(null);

  useEffect(() => {
    if (!currentUser?.id) return;
    const q = query(collection(db, "messageRequests"), where("receiverId", "==", currentUser.id), where("status", "==", "pending"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map((item) => ({ ...item.data(), id: item.id }));
      items.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
      setIncoming(items);
    }, (error) => console.error("受信リクエストの読み込みに失敗しました:", error));
    return unsubscribe;
  }, [currentUser?.id]);

  useEffect(() => {
    if (!currentUser?.id) return;
    const q = query(collection(db, "messageRequests"), where("senderId", "==", currentUser.id));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items = snapshot.docs
        .map((item) => ({ ...item.data(), id: item.id }))
        .filter((item) => item.status !== "accepted");
      items.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
      setSent(items);
    }, (error) => console.error("送信済みリクエストの読み込みに失敗しました:", error));
    return unsubscribe;
  }, [currentUser?.id]);

  useEffect(() => {
    if (!currentUser?.id) return;
    const q = query(collection(db, "chats"), where("participantIds", "array-contains", currentUser.id));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map((item) => ({ ...item.data(), id: item.id }));
      items.sort((a, b) => (b.lastMessageAt?.toMillis?.() || 0) - (a.lastMessageAt?.toMillis?.() || 0));
      setChats(items);
    }, (error) => console.error("チャット一覧の読み込みに失敗しました:", error));
    return unsubscribe;
  }, [currentUser?.id]);

  useEffect(() => {
    const otherIds = [...new Set(chats.map((chat) => chat.participantIds.find((id) => id !== currentUser?.id)).filter(Boolean))];
    const missing = otherIds.filter((id) => !profiles[id]);
    if (missing.length === 0) return;
    missing.forEach((id) => {
      getDoc(doc(db, "users", id))
        .then((snap) => {
          if (snap.exists()) setProfiles((current) => ({ ...current, [id]: snap.data() }));
        })
        .catch((error) => console.error("相手プロフィールの取得に失敗しました:", error));
    });
  }, [chats, currentUser?.id, profiles]);

  const respond = async (request, action) => {
    setRespondingId(request.id);
    try {
      if (action === "accept") {
        const chatRef = await acceptMessageRequest(request);
        onToast("承認しました。会話が始まります");
        onOpenChat(chatRef.id);
      } else {
        await rejectMessageRequest(request.id);
        onToast("リクエストを見送りました");
      }
    } catch (error) {
      console.error("リクエストへの応答に失敗しました:", error);
      onToast("操作できませんでした");
    } finally {
      setRespondingId(null);
    }
  };

  const isEmpty = incoming.length === 0 && chats.length === 0 && sent.length === 0;

  return (
    <div className="-mx-4 -mt-5 min-h-full bg-canvas">
      <header className="sticky top-0 z-10 flex min-h-[58px] items-center gap-2 border-b border-line bg-surface/95 px-3 backdrop-blur-md">
        <button type="button" onClick={onBack} aria-label="前の画面へ戻る" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink transition hover:bg-surface-muted active:scale-95">
          <Icon name="chevronRight" size={20} className="rotate-180" />
        </button>
        <h1 className="min-w-0 flex-1 truncate font-display text-[18px] font-semibold text-bordeaux">メッセージ</h1>
      </header>

      <div className="space-y-6 px-4 pb-8 pt-4">
        {isEmpty && (
          <StatePanel state="empty" title="メッセージはまだありません" description="投稿にいいね＋ひとことを送ると、ここにリクエストが表示されます。" />
        )}

        {incoming.length > 0 && (
          <section>
            <h2 className="mb-2 px-1 font-ui text-[10px] font-medium tracking-[.1em] text-ink-muted">メッセージリクエスト</h2>
            <div className="space-y-2.5">
              {incoming.map((request) => (
                <Card key={request.id} className="border-bordeaux/30 bg-bordeaux/5 p-3.5">
                  <div className="flex items-start gap-3">
                    <Avatar image={request.senderPhoto} name={request.senderName} />
                    <div className="min-w-0 flex-1">
                      <strong className="block truncate font-display text-[13px] font-semibold text-ink">{request.senderName || "名前未設定"}さんから</strong>
                      {request.postSnapshot?.name && <p className="mt-0.5 truncate text-[9px] text-ink-muted">投稿「{request.postSnapshot.name}」より</p>}
                      <p className="mt-1.5 whitespace-pre-wrap font-ui text-[11.5px] leading-[1.7] text-ink">{request.message}</p>
                      <p className="mt-1.5 text-[9px] text-ink-muted">{formatDate(request.createdAt)}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Button size="sm" className="flex-1" disabled={respondingId === request.id} onClick={() => respond(request, "accept")}>承認する</Button>
                    <Button variant="secondary" size="sm" className="flex-1" disabled={respondingId === request.id} onClick={() => respond(request, "reject")}>拒否する</Button>
                  </div>
                </Card>
              ))}
            </div>
          </section>
        )}

        {chats.length > 0 && (
          <section>
            <h2 className="mb-2 px-1 font-ui text-[10px] font-medium tracking-[.1em] text-ink-muted">会話</h2>
            <div className="space-y-2">
              {chats.map((chat) => {
                const otherId = chat.participantIds.find((id) => id !== currentUser?.id);
                const other = profiles[otherId];
                const unread = chat.lastMessageSenderId && chat.lastMessageSenderId !== currentUser?.id
                  && (!chat.readAt?.[currentUser?.id] || (chat.lastMessageAt?.toMillis?.() || 0) > (chat.readAt[currentUser.id]?.toMillis?.() || 0));
                return (
                  <button key={chat.id} type="button" onClick={() => onOpenChat(chat.id)} className="block w-full text-left">
                    <Card className={`flex items-center gap-3 p-3 ${unread ? "border-bordeaux/30 bg-bordeaux/5" : ""}`}>
                      <Avatar image={other?.profileImage} name={other?.displayName || other?.username} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <strong className="truncate font-display text-[13px] font-semibold text-ink">{other?.displayName || other?.username || "名前未設定"}</strong>
                          {unread && <span className="h-2 w-2 shrink-0 rounded-full bg-bordeaux" aria-label="未読" />}
                        </div>
                        {chat.contextPost?.name && <p className="truncate text-[9px] text-ink-muted">投稿「{chat.contextPost.name}」</p>}
                        <p className="mt-0.5 truncate font-ui text-[11px] text-ink-muted">{chat.lastMessageText}</p>
                      </div>
                    </Card>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {sent.length > 0 && (
          <section>
            <h2 className="mb-2 px-1 font-ui text-[10px] font-medium tracking-[.1em] text-ink-muted">送信したリクエスト</h2>
            <div className="space-y-2">
              {sent.map((request) => (
                <Card key={request.id} className="flex items-center justify-between p-3">
                  <span className="min-w-0 truncate font-ui text-[11px] text-ink-muted">{request.postSnapshot?.name ? `「${request.postSnapshot.name}」への送信` : "送信済み"}</span>
                  <span className="shrink-0 rounded-pill bg-surface-muted px-2 py-1 text-[9px] text-ink-muted">{STATUS_LABEL[request.status] || request.status}</span>
                </Card>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
