import React, { useEffect, useState } from "react";
import { db } from "../firebase";
import { doc, getDoc, collection, query, where, onSnapshot } from "firebase/firestore";
import { Icon, StatePanel } from "./ui/index.js";

function Avatar({ image, name, size = 82 }) {
  return (
    <span
      style={{ width: size, height: size }}
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-champagne/70 bg-[radial-gradient(circle_at_35%_25%,#f8e9e3,transparent_64%),#f4ece7] font-display text-[27px] text-bordeaux"
    >
      {image ? <img src={image} alt="" className="h-full w-full object-cover" /> : (name || "宵").slice(0, 1)}
    </span>
  );
}

export default function UserProfile({ userId, currentUser, onBack, onOpenPost, onToast }) {
  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [posts, setPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(true);

  const isSelf = currentUser?.id === userId;

  useEffect(() => {
    if (isSelf) {
      setProfile(currentUser);
      setLoadingProfile(false);
      return;
    }
    let active = true;
    setLoadingProfile(true);
    getDoc(doc(db, "users", userId))
      .then((snap) => { if (active) setProfile(snap.exists() ? snap.data() : null); })
      .catch((error) => {
        console.error("プロフィールの取得に失敗しました:", error);
        onToast?.("プロフィールを取得できませんでした");
      })
      .finally(() => { if (active) setLoadingProfile(false); });
    return () => { active = false; };
  }, [userId, isSelf, currentUser, onToast]);

  useEffect(() => {
    setLoadingPosts(true);
    const q = query(collection(db, "posts"), where("userId", "==", userId));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((item) => ({ ...item.data(), id: item.id }));
        items.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        setPosts(items);
        setLoadingPosts(false);
      },
      (error) => {
        console.error("投稿の読み込みに失敗しました:", error);
        setLoadingPosts(false);
      }
    );
    return unsubscribe;
  }, [userId]);

  const displayName = profile?.displayName || profile?.username || "名前未設定";
  const comment = profile?.comment || "";
  const profileImage = profile?.profileImage || "";
  const location = profile?.location || "";

  return (
    <div className="-mx-4 -mt-5 min-h-full bg-canvas">
      <header className="sticky top-0 z-10 flex min-h-[58px] items-center gap-2 border-b border-line bg-surface/95 px-3 backdrop-blur-md">
        <button type="button" onClick={onBack} aria-label="前の画面へ戻る" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink transition hover:bg-surface-muted active:scale-95">
          <Icon name="chevronRight" size={20} className="rotate-180" />
        </button>
        <h1 className="min-w-0 flex-1 truncate font-display text-[18px] font-semibold text-bordeaux">プロフィール</h1>
      </header>

      <div className="space-y-5 px-4 pb-8 pt-5">
        {loadingProfile ? (
          <StatePanel state="loading" title="読み込み中…" />
        ) : (
          <div className="flex items-center gap-4">
            <Avatar image={profileImage} name={displayName} />
            <div className="min-w-0">
              <h2 className="truncate font-display text-[19px] font-semibold text-ink">{displayName}</h2>
              {location && (
                <p className="mt-0.5 inline-flex items-center gap-1 font-ui text-[11px] text-ink-muted">
                  <Icon name="location" size={12} />{location}
                </p>
              )}
              {comment && <p className="mt-1.5 font-ui text-[12px] leading-[1.6] text-ink">{comment}</p>}
            </div>
          </div>
        )}

        <div>
          <h3 className="mb-2.5 font-display text-[15px] font-semibold text-ink">投稿一覧</h3>
          {loadingPosts && <StatePanel state="loading" title="読み込み中…" />}
          {!loadingPosts && posts.length === 0 && (
            <StatePanel state="empty" title="まだ投稿がありません" />
          )}
          {!loadingPosts && posts.length > 0 && (
            <div className="grid grid-cols-3 gap-1.5">
              {posts.map((post) => {
                const photo = post.photoUrl || post.image || post.photo;
                return (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => onOpenPost(post.id)}
                    aria-label={post.name || "投稿を開く"}
                    className="aspect-square overflow-hidden rounded-[10px] border border-line bg-surface-muted"
                  >
                    {photo ? <img src={photo} alt={post.name} className="h-full w-full object-cover" /> : null}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
