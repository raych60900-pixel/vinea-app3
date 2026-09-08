import React, { useEffect, useState } from "react";
import { db } from "../firebase";
import { collection, query, orderBy, onSnapshot, doc, updateDoc, arrayUnion, arrayRemove } from "firebase/firestore";
import { Icon, StatePanel } from "./ui/index.js";
import PostDetail from "./PostDetail";
import UserProfile from "./UserProfile";
import MessageList from "./MessageList";

const VINE_LEAVES = [
  { x: 78, y: 26, rotate: -20 },
  { x: 138, y: 42, rotate: 22 },
  { x: 198, y: 22, rotate: -24 },
  { x: 258, y: 40, rotate: 18 },
];

function VineNotification({ count, onOpen }) {
  const leaves = VINE_LEAVES.slice(0, Math.min(count, VINE_LEAVES.length));
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`メッセージ付き乾杯が${count}件届いています。タップして確認する`}
      className="vine-notification group relative block w-full overflow-hidden rounded-card border border-line bg-gradient-to-r from-surface to-surface-muted/70 px-4 py-3.5 text-left shadow-card transition active:scale-[.99]"
    >
      <style>{`
        .vine-notification .vine-stem { stroke-dasharray: 340; stroke-dashoffset: 340; animation: vine-grow 1.1s ease-out forwards; }
        .vine-notification .vine-leaf { opacity: 0; transform-box: fill-box; transform-origin: center; animation: vine-leaf-pop .5s ease-out forwards; }
        @keyframes vine-grow { to { stroke-dashoffset: 0; } }
        @keyframes vine-leaf-pop { from { opacity: 0; transform: scale(.3); } to { opacity: 1; transform: scale(1); } }
      `}</style>
      <div className="flex items-center gap-3">
        <svg viewBox="0 0 300 60" className="h-[42px] w-[140px] shrink-0" aria-hidden="true">
          <path d="M4 50 C50 44 70 20 110 26 C150 32 170 50 210 40 C240 32 260 18 292 12" fill="none" stroke="#768271" strokeWidth="2.4" strokeLinecap="round" className="vine-stem" />
          {leaves.map((leaf, i) => (
            <ellipse key={i} cx={leaf.x} cy={leaf.y} rx="9" ry="4.2" transform={`rotate(${leaf.rotate} ${leaf.x} ${leaf.y})`} fill="#8a9a6e" className="vine-leaf" style={{ animationDelay: `${650 + i * 140}ms` }} />
          ))}
        </svg>
        <span className="min-w-0 flex-1">
          <strong className="block font-display text-[13px] font-semibold text-bordeaux">メッセージ付き乾杯が届いています</strong>
          <span className="mt-0.5 block text-[10px] text-ink-muted">{count}件の新着 ・ 葉をタップして確認</span>
        </span>
        <Icon name="chevronRight" size={18} className="shrink-0 text-champagne transition group-hover:translate-x-0.5" />
      </div>
    </button>
  );
}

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

function formatDate(post) {
  const date = post.createdAt?.toDate ? post.createdAt.toDate() : null;
  if (!date) return "";
  return date.toLocaleDateString("ja-JP", { month: "long", day: "numeric" });
}

function PostCard({ post, isLiked, likeCount, onOpenPost, onOpenProfile, onToggleLike }) {
  const photo = post.photoUrl || post.image || post.photo;
  return (
    <article className="overflow-hidden rounded-card border border-line bg-surface shadow-card">
      <button type="button" onClick={() => onOpenProfile(post.userId)} className="flex w-full items-center gap-2.5 px-4 pt-3.5 text-left">
        <Avatar image={post.authorPhoto} name={post.authorName} size={34} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-[13px] font-semibold text-ink">{post.authorName || "名称未設定"}</span>
          <span className="block text-[9px] text-ink-muted">{formatDate(post)}</span>
        </span>
      </button>

      <button type="button" onClick={() => onOpenPost(post.id)} className="block w-full text-left">
        {photo && <img src={photo} alt={post.name} className="mt-3 h-[220px] w-full object-cover" />}
        <div className="px-4 py-3">
          <h3 className="font-display text-[15px] font-semibold text-ink">{post.name || "名称未設定のワイン"}</h3>
          <div className="mt-1 flex items-center gap-1 font-ui text-[11px]">
            <Icon name="star" size={13} filled className="text-champagne" />
            <strong className="font-medium text-ink">{Number(post.rating || 0).toFixed(1)}</strong>
          </div>
          {post.note && <p className="mt-2 line-clamp-2 font-ui text-[11px] leading-[1.6] text-ink-muted">{post.note}</p>}
        </div>
      </button>

      <div className="flex items-center gap-1 border-t border-line px-3 py-2">
        <button
          type="button"
          onClick={() => onToggleLike(post)}
          aria-pressed={isLiked}
          aria-label={isLiked ? "いいねを解除する" : "いいねする"}
          className="tap-target inline-flex min-h-11 items-center gap-1.5 rounded-pill px-2.5 text-[12px] transition active:scale-95"
        >
          <Icon name="heart" size={19} filled={isLiked} className={isLiked ? "text-bordeaux" : "text-ink-muted"} />
          <span className={isLiked ? "font-medium text-bordeaux" : "text-ink-muted"}>{likeCount > 0 ? likeCount : "いいね"}</span>
        </button>
      </div>
    </article>
  );
}

export default function Home({ currentUser, onToast, onEditPost = () => {}, onDeletePost = async () => {}, onMarkMessagesRead = () => {} }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openPostId, setOpenPostId] = useState(null);
  const [openUserId, setOpenUserId] = useState(null);
  const [showMessages, setShowMessages] = useState(false);

  const receivedCheers = currentUser?.receivedCheers || [];
  const unreadMessageCount = receivedCheers.filter((message) => !message.read).length;

  const openMessages = () => {
    setShowMessages(true);
    if (unreadMessageCount > 0) onMarkMessagesRead();
  };

  useEffect(() => {
    const q = query(collection(db, "posts"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setPosts(snapshot.docs.map((item) => ({ ...item.data(), id: item.id })));
        setLoading(false);
      },
      (error) => {
        console.error("投稿の読み込みに失敗しました:", error);
        setLoading(false);
      }
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (openPostId && !posts.some((post) => post.id === openPostId)) setOpenPostId(null);
  }, [openPostId, posts]);

  const toggleLike = async (post) => {
    if (!currentUser) return;
    const liked = (post.likedBy || []).includes(currentUser.id);
    try {
      await updateDoc(doc(db, "posts", post.id), {
        likedBy: liked ? arrayRemove(currentUser.id) : arrayUnion(currentUser.id),
      });
    } catch (error) {
      console.error("いいねの更新に失敗しました:", error);
      onToast?.("いいねを更新できませんでした");
    }
  };

  if (showMessages) {
    return <MessageList messages={receivedCheers} onBack={() => setShowMessages(false)} />;
  }

  if (openUserId) {
    return (
      <UserProfile
        userId={openUserId}
        currentUser={currentUser}
        onBack={() => setOpenUserId(null)}
        onOpenPost={(postId) => { setOpenUserId(null); setOpenPostId(postId); }}
        onToast={onToast}
      />
    );
  }

  if (openPostId) {
    const post = posts.find((item) => item.id === openPostId);
    if (post) {
      return (
        <PostDetail
          post={post}
          currentUser={currentUser}
          onBack={() => setOpenPostId(null)}
          onToggleLike={() => toggleLike(post)}
          onOpenProfile={(userId) => { setOpenPostId(null); setOpenUserId(userId); }}
          onEdit={onEditPost}
          onDelete={onDeletePost}
        />
      );
    }
  }

  return (
    <div className="-mx-1 space-y-4 text-ink">
      <header className="flex min-h-10 items-center justify-between border-b border-line pb-3">
        <h2 className="font-display text-[24px] font-semibold tracking-[.04em] text-bordeaux">ホーム</h2>
        <button type="button" onClick={openMessages} aria-label={unreadMessageCount > 0 ? `メッセージ一覧を見る（未読${unreadMessageCount}件）` : "メッセージ一覧を見る"} className="relative -mr-2 inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted transition hover:bg-surface-muted active:scale-95">
          <Icon name="mail" size={21} strokeWidth={1.5} />
          {unreadMessageCount > 0 && <span className="absolute right-[9px] top-[9px] h-1.5 w-1.5 rounded-full bg-bordeaux ring-2 ring-canvas" aria-hidden="true" />}
        </button>
      </header>

      {unreadMessageCount > 0 && <VineNotification count={unreadMessageCount} onOpen={openMessages} />}

      {loading && <StatePanel state="loading" title="読み込み中…" />}

      {!loading && posts.length === 0 && (
        <StatePanel state="empty" title="まだ投稿がありません" description="誰かがワインを記録すると、ここに表示されます。" />
      )}

      {!loading && posts.length > 0 && (
        <div className="space-y-4">
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              isLiked={Boolean(currentUser && (post.likedBy || []).includes(currentUser.id))}
              likeCount={(post.likedBy || []).length}
              onOpenPost={setOpenPostId}
              onOpenProfile={setOpenUserId}
              onToggleLike={toggleLike}
            />
          ))}
        </div>
      )}
    </div>
  );
}
