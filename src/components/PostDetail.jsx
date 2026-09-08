import React, { useState } from "react";
import { Button, Icon, Modal } from "./ui/index.js";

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

export default function PostDetail({ post, currentUser, onBack, onToggleLike, onOpenProfile, onEdit, onDelete }) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const photo = post.photoUrl || post.image || post.photo;
  const liked = Boolean(currentUser && (post.likedBy || []).includes(currentUser.id));
  const likeCount = (post.likedBy || []).length;
  const date = post.createdAt?.toDate ? post.createdAt.toDate().toLocaleDateString("ja-JP", { year: "numeric", month: "long", day: "numeric" }) : "";
  const aromas = post.aromas || post.aroma || [];
  const tastes = post.tastes || post.flavors || [];
  const pairings = post.pairings || [];
  const isOwner = Boolean(currentUser && currentUser.id === post.userId);

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(post);
    } finally {
      setDeleting(false);
      setConfirmingDelete(false);
    }
  };

  return (
    <div className="-mx-4 -mt-5 min-h-full bg-canvas">
      <header className="sticky top-0 z-10 flex min-h-[58px] items-center gap-2 border-b border-line bg-surface/95 px-3 backdrop-blur-md">
        <button type="button" onClick={onBack} aria-label="前の画面へ戻る" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink transition hover:bg-surface-muted active:scale-95">
          <Icon name="chevronRight" size={20} className="rotate-180" />
        </button>
        <h1 className="min-w-0 flex-1 truncate font-display text-[18px] font-semibold text-bordeaux">投稿詳細</h1>
        {isOwner && (
          <div className="flex shrink-0 gap-0.5">
            <button type="button" onClick={() => onEdit(post)} aria-label="投稿を編集" className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted transition hover:bg-surface-muted hover:text-bordeaux">
              <Icon name="edit" size={18} />
            </button>
            <button type="button" onClick={() => setConfirmingDelete(true)} aria-label="投稿を削除" className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted transition hover:bg-red-50 hover:text-red-700">
              <Icon name="trash" size={18} />
            </button>
          </div>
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

        <button
          type="button"
          onClick={onToggleLike}
          aria-pressed={liked}
          className={`inline-flex min-h-11 items-center gap-2 rounded-pill border px-4 font-ui text-[13px] transition active:scale-95 ${liked ? "border-bordeaux bg-bordeaux/5 text-bordeaux" : "border-line text-ink-muted"}`}
        >
          <Icon name="heart" size={19} filled={liked} />
          {liked ? "いいね済み" : "いいね"}{likeCount > 0 ? `（${likeCount}）` : ""}
        </button>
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
    </div>
  );
}
