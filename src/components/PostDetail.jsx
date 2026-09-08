import React, { useEffect, useMemo, useState } from "react";
import { db } from "../firebase";
import { doc, onSnapshot, collection, query, where } from "firebase/firestore";
import { Button, Icon, Modal, Sheet } from "./ui/index.js";
import { isBlockedRelationship } from "../utils/matching.js";
import { togglePostLike, sendMessageRequest, blockUser, reportContent } from "../services/social.js";

const REPORT_REASONS = ["スパム・迷惑行為", "誹謗中傷・嫌がらせ", "不適切な内容", "その他"];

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

function Stars({ value = 0 }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`評価 ${value}`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Icon key={n} name="star" size={16} filled={n <= Math.round(value)} className={n <= Math.round(value) ? "text-champagne" : "text-line"} />
      ))}
    </span>
  );
}

function ChipRow({ label, items }) {
  if (!items || items.length === 0) return null;
  return (
    <div>
      <p className="mb-1.5 font-ui text-[10px] tracking-[.05em] text-ink-muted">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {items.map((item) => (
          <span key={item} className="rounded-pill border border-line bg-surface-muted px-2.5 py-1 font-ui text-[11px] text-ink">{item}</span>
        ))}
      </div>
    </div>
  );
}

export default function PostDetail({ postId, currentUser, onBack, onOpenProfile, onOpenChat = () => {}, onEdit, onDelete, onToast = () => {} }) {
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [messageText, setMessageText] = useState("");
  const [sending, setSending] = useState(false);
  const [myRequest, setMyRequest] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  useEffect(() => {
    setLoading(true);
    const unsubscribe = onSnapshot(
      doc(db, "posts", postId),
      (snap) => {
        setPost(snap.exists() ? { ...snap.data(), id: snap.id } : null);
        setLoading(false);
      },
      (error) => {
        console.error("投稿の読み込みに失敗しました:", error);
        setLoading(false);
      }
    );
    return unsubscribe;
  }, [postId]);

  useEffect(() => {
    if (!currentUser?.id || !postId) return;
    const q = query(
      collection(db, "messageRequests"),
      where("postId", "==", postId),
      where("senderId", "==", currentUser.id)
    );
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const requests = snapshot.docs.map((item) => ({ ...item.data(), id: item.id }));
        requests.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        setMyRequest(requests[0] || null);
      },
      (error) => console.error("リクエスト状況の読み込みに失敗しました:", error)
    );
    return unsubscribe;
  }, [postId, currentUser?.id]);

  const isOwner = Boolean(currentUser && post && currentUser.id === post.userId);
  const blocked = useMemo(() => post && !isOwner && isBlockedRelationship(currentUser, post.userId), [currentUser, post, isOwner]);

  if (loading) {
    return (
      <div className="-mx-4 -mt-5 flex min-h-full items-center justify-center bg-canvas">
        <Icon name="spinner" size={26} className="animate-spin text-champagne" />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="-mx-4 -mt-5 min-h-full bg-canvas">
        <header className="sticky top-0 z-10 flex min-h-[58px] items-center gap-2 border-b border-line bg-surface/95 px-3 backdrop-blur-md">
          <button type="button" onClick={onBack} aria-label="前の画面へ戻る" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink transition hover:bg-surface-muted active:scale-95">
            <Icon name="chevronRight" size={20} className="rotate-180" />
          </button>
          <h1 className="min-w-0 flex-1 truncate font-display text-[18px] font-semibold text-bordeaux">投稿詳細</h1>
        </header>
        <p className="px-4 py-8 text-center font-ui text-[12px] text-ink-muted">この投稿は見つかりませんでした。</p>
      </div>
    );
  }

  const photo = post.photoUrl || post.image || post.photo;
  const liked = Boolean(currentUser && (post.likedBy || []).includes(currentUser.id));
  const likeCount = (post.likedBy || []).length;
  const date = post.createdAt?.toDate ? post.createdAt.toDate().toLocaleDateString("ja-JP", { year: "numeric", month: "long", day: "numeric" }) : "";
  const aromas = post.aromas || post.aroma || [];
  const tastes = post.tastes || post.flavors || [];
  const pairings = post.pairings || [];

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(post);
      onBack();
    } finally {
      setDeleting(false);
      setConfirmingDelete(false);
    }
  };

  const toggleLike = async () => {
    if (!currentUser) return;
    try {
      await togglePostLike(post.id, currentUser.id, liked);
    } catch (error) {
      console.error("いいねの更新に失敗しました:", error);
      onToast("いいねを更新できませんでした");
    }
  };

  const submitMessage = async (event) => {
    event.preventDefault();
    const text = messageText.trim();
    if (!text || !currentUser) return;
    setSending(true);
    try {
      await sendMessageRequest({ post, sender: currentUser, message: text });
      if (!liked) await togglePostLike(post.id, currentUser.id, false);
      setMessageText("");
      onToast("メッセージリクエストを送りました");
    } catch (error) {
      console.error("メッセージリクエストの送信に失敗しました:", error);
      onToast("送信できませんでした");
    } finally {
      setSending(false);
    }
  };

  const handleBlock = async () => {
    if (!currentUser) return;
    setMenuOpen(false);
    try {
      await blockUser(currentUser.id, post.userId);
      onToast(`${post.authorName || "このユーザー"}さんをブロックしました`);
    } catch (error) {
      console.error("ブロックに失敗しました:", error);
      onToast("ブロックできませんでした");
    }
  };

  const submitReport = async (reason) => {
    if (!currentUser) return;
    try {
      await reportContent({ reporterId: currentUser.id, targetType: "post", targetId: post.id, reason });
      onToast("報告を受け付けました");
    } catch (error) {
      console.error("報告に失敗しました:", error);
      onToast("報告できませんでした");
    } finally {
      setReportOpen(false);
      setMenuOpen(false);
    }
  };

  return (
    <div className="-mx-4 -mt-5 min-h-full bg-canvas">
      <header className="sticky top-0 z-10 flex min-h-[58px] items-center gap-2 border-b border-line bg-surface/95 px-3 backdrop-blur-md">
        <button type="button" onClick={onBack} aria-label="前の画面へ戻る" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink transition hover:bg-surface-muted active:scale-95">
          <Icon name="chevronRight" size={20} className="rotate-180" />
        </button>
        <h1 className="min-w-0 flex-1 truncate font-display text-[18px] font-semibold text-bordeaux">投稿詳細</h1>
        {isOwner ? (
          <div className="flex shrink-0 gap-0.5">
            <button type="button" onClick={() => onEdit(post)} aria-label="投稿を編集" className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted transition hover:bg-surface-muted hover:text-bordeaux">
              <Icon name="edit" size={18} />
            </button>
            <button type="button" onClick={() => setConfirmingDelete(true)} aria-label="投稿を削除" className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted transition hover:bg-red-50 hover:text-red-700">
              <Icon name="trash" size={18} />
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => setMenuOpen(true)} aria-label="その他の操作" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-muted transition hover:bg-surface-muted">
            <Icon name="more" size={18} />
          </button>
        )}
      </header>

      <div className="space-y-4 px-4 pb-8 pt-4">
        <button type="button" onClick={() => onOpenProfile(post.userId)} className="flex items-center gap-3 text-left">
          <Avatar image={post.authorPhoto} name={post.authorName} />
          <span className="min-w-0">
            <span className="block truncate font-display text-[14px] font-semibold text-ink">{post.authorName || "名称未設定"}</span>
            {date && <span className="block text-[10px] text-ink-muted">{date}</span>}
          </span>
        </button>

        {photo && <img src={photo} alt={post.name} className="w-full rounded-card object-cover" style={{ maxHeight: 340 }} />}

        <div>
          <h2 className="font-display text-[21px] font-semibold text-ink">{post.name || "名称未設定のワイン"}</h2>
          <div className="mt-1.5"><Stars value={Number(post.rating) || 0} /></div>
        </div>

        {post.note && <p className="whitespace-pre-wrap font-ui text-[13px] leading-[1.8] text-ink">{post.note}</p>}

        <ChipRow label="香り" items={aromas} />
        <ChipRow label="味わい" items={tastes} />
        <ChipRow label="ペアリング" items={pairings} />

        {!blocked && (
          <button
            type="button"
            onClick={toggleLike}
            disabled={!currentUser || isOwner}
            aria-pressed={liked}
            className={`inline-flex min-h-11 items-center gap-2 rounded-pill border px-4 font-ui text-[13px] transition active:scale-95 disabled:active:scale-100 ${liked ? "border-bordeaux bg-bordeaux/5 text-bordeaux" : "border-line text-ink-muted"}`}
          >
            <Icon name="heart" size={19} filled={liked} />
            {liked ? "いいね済み" : "いいね"}{isOwner && likeCount > 0 ? `（${likeCount}）` : ""}
          </button>
        )}

        {!isOwner && !blocked && currentUser && (
          <div className="rounded-card border border-line bg-surface-muted/60 p-3.5">
            {myRequest?.status === "accepted" && myRequest.chatId ? (
              <Button type="button" size="sm" className="w-full" onClick={() => onOpenChat(myRequest.chatId)}>チャットを開く</Button>
            ) : myRequest?.status === "pending" ? (
              <p className="text-center font-ui text-[11px] text-ink-muted">メッセージリクエスト送信済み・相手の承認をお待ちください</p>
            ) : myRequest?.status === "rejected" ? (
              <p className="text-center font-ui text-[11px] text-ink-muted">今回はリクエストが承認されませんでした</p>
            ) : (
              <form onSubmit={submitMessage} className="space-y-2">
                <label className="block font-ui text-[10px] tracking-[.05em] text-ink-muted">ひとこと添えて送る</label>
                <textarea
                  value={messageText}
                  onChange={(event) => setMessageText(event.target.value)}
                  maxLength={200}
                  rows={2}
                  placeholder="この投稿について気になったことを書いてみましょう"
                  className="w-full resize-none rounded-[10px] border border-line bg-surface px-3 py-2.5 font-ui text-[12px] text-ink outline-none focus:border-bordeaux/50"
                />
                <Button type="submit" size="sm" className="w-full" disabled={!messageText.trim() || sending}>{sending ? "送信しています…" : "メッセージリクエストを送る"}</Button>
                <p className="text-[9px] leading-4 text-ink-muted">メッセージは投稿者本人だけに届きます。相手が承認すると1対1の会話が始まります。</p>
              </form>
            )}
          </div>
        )}
      </div>

      {confirmingDelete && (
        <Modal open onClose={() => setConfirmingDelete(false)} labelledBy="delete-post-title">
          <h2 id="delete-post-title" className="font-display text-[16px] font-semibold text-bordeaux">投稿を削除しますか？</h2>
          <p className="mt-2 text-[11px] leading-5 text-ink-muted">この操作は取り消せません。投稿は完全に削除されます。</p>
          <div className="mt-5 flex gap-2">
            <Button type="button" variant="ghost" onClick={() => setConfirmingDelete(false)} disabled={deleting} className="flex-1 border border-line">キャンセル</Button>
            <Button type="button" variant="danger" onClick={confirmDelete} disabled={deleting} className="flex-[1.4]">{deleting ? "削除しています…" : "削除する"}</Button>
          </div>
        </Modal>
      )}

      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} labelledBy="post-menu-title">
        <h2 id="post-menu-title" className="font-display text-lg font-semibold text-bordeaux">その他の操作</h2>
        <div className="mt-4 space-y-2">
          <Button variant="secondary" className="w-full" onClick={() => setReportOpen(true)}>この投稿を報告する</Button>
          <Button variant="danger" className="w-full" onClick={handleBlock}>{post.authorName || "このユーザー"}さんをブロックする</Button>
        </div>
      </Sheet>

      <Sheet open={reportOpen} onClose={() => setReportOpen(false)} labelledBy="report-title">
        <h2 id="report-title" className="font-display text-lg font-semibold text-bordeaux">投稿を報告する</h2>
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
