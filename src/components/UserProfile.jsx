import React, { useEffect, useState } from "react";
import { db } from "../firebase";
import { doc, getDoc, collection, query, where, onSnapshot } from "firebase/firestore";
import { Button, Icon, Sheet, StatePanel } from "./ui/index.js";
import { WINE_HISTORY_OPTIONS } from "../data/constants.js";
import { blockUser, reportContent } from "../services/social.js";

const REPORT_REASONS = ["スパム・迷惑行為", "誹謗中傷・嫌がらせ", "不適切な内容", "その他"];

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

function PreferenceRow({ label, items }) {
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

export default function UserProfile({ userId, currentUser, onBack, onOpenPost, onToast }) {
  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [posts, setPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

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
  const wineHistoryLabel = WINE_HISTORY_OPTIONS.find((option) => option.value === profile?.wineHistory)?.label;

  const handleBlock = async () => {
    if (!currentUser) return;
    setMenuOpen(false);
    try {
      await blockUser(currentUser.id, userId);
      onToast?.(`${displayName}さんをブロックしました`);
      onBack();
    } catch (error) {
      console.error("ブロックに失敗しました:", error);
      onToast?.("ブロックできませんでした");
    }
  };

  const submitReport = async (reason) => {
    if (!currentUser) return;
    try {
      await reportContent({ reporterId: currentUser.id, targetType: "user", targetId: userId, reason });
      onToast?.("報告を受け付けました");
    } catch (error) {
      console.error("報告に失敗しました:", error);
      onToast?.("報告できませんでした");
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
        <h1 className="min-w-0 flex-1 truncate font-display text-[18px] font-semibold text-bordeaux">プロフィール</h1>
        {!isSelf && (
          <button type="button" onClick={() => setMenuOpen(true)} aria-label="その他の操作" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-muted transition hover:bg-surface-muted">
            <Icon name="more" size={18} />
          </button>
        )}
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

        {!loadingProfile && (profile?.favoriteVarietals?.length || profile?.favoriteRegions?.length || profile?.favoriteTypes?.length || profile?.enjoymentStyles?.length || wineHistoryLabel) && (
          <div className="space-y-3 rounded-card border border-line bg-surface-muted/60 p-3.5">
            <PreferenceRow label="好きな品種" items={profile?.favoriteVarietals} />
            <PreferenceRow label="好きな産地" items={profile?.favoriteRegions} />
            <PreferenceRow label="好きなワインタイプ" items={profile?.favoriteTypes} />
            <PreferenceRow label="飲み方・楽しみ方" items={profile?.enjoymentStyles} />
            {wineHistoryLabel && (
              <div>
                <p className="mb-1.5 font-ui text-[10px] tracking-[.05em] text-ink-muted">ワイン歴</p>
                <span className="rounded-pill border border-line bg-surface-muted px-2.5 py-1 font-ui text-[11px] text-ink">{wineHistoryLabel}</span>
              </div>
            )}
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

      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} labelledBy="profile-menu-title">
        <h2 id="profile-menu-title" className="font-display text-lg font-semibold text-bordeaux">その他の操作</h2>
        <div className="mt-4 space-y-2">
          <Button variant="secondary" className="w-full" onClick={() => setReportOpen(true)}>このユーザーを報告する</Button>
          <Button variant="danger" className="w-full" onClick={handleBlock}>{displayName}さんをブロックする</Button>
        </div>
      </Sheet>

      <Sheet open={reportOpen} onClose={() => setReportOpen(false)} labelledBy="report-user-title">
        <h2 id="report-user-title" className="font-display text-lg font-semibold text-bordeaux">ユーザーを報告する</h2>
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
