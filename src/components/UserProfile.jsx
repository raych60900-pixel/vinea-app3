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

function formatEventDateTime(startAt) {
  const date = startAt?.toDate ? startAt.toDate() : null;
  if (!date) return "日程未定";
  return `${date.getMonth() + 1}月${date.getDate()}日 ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export default function UserProfile({ userId, currentUser, onBack, onOpenPost, onOpenEvent = () => {}, onToast }) {
  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [posts, setPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [businessPosts, setBusinessPosts] = useState([]);
  const [businessEvents, setBusinessEvents] = useState([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const isSelf = currentUser?.id === userId;
  const isBusiness = profile?.accountType === "business";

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
    if (isBusiness) { setLoadingPosts(false); return; }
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
  }, [userId, isBusiness]);

  useEffect(() => {
    if (!isBusiness) { setBusinessPosts([]); setBusinessEvents([]); return; }

    const unsubscribePosts = onSnapshot(
      query(collection(db, "businessPosts"), where("businessId", "==", userId)),
      (snapshot) => {
        const items = snapshot.docs.map((item) => ({ ...item.data(), id: item.id }));
        items.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        setBusinessPosts(items);
      },
      (error) => console.error("事業者投稿の読み込みに失敗しました:", error)
    );

    const unsubscribeEvents = onSnapshot(
      query(collection(db, "events"), where("hostId", "==", userId)),
      (snapshot) => {
        const items = snapshot.docs
          .map((item) => ({ ...item.data(), id: item.id }))
          .filter((event) => event.status === "open");
        items.sort((a, b) => (a.startAt?.toMillis?.() || 0) - (b.startAt?.toMillis?.() || 0));
        setBusinessEvents(items);
      },
      (error) => console.error("開催予定イベントの読み込みに失敗しました:", error)
    );

    return () => { unsubscribePosts(); unsubscribeEvents(); };
  }, [userId, isBusiness]);

  const displayName = isBusiness ? (profile?.businessName || profile?.displayName || "事業者") : (profile?.displayName || profile?.username || "名前未設定");
  const comment = isBusiness ? (profile?.businessDescription || "") : (profile?.comment || "");
  const profileImage = profile?.profileImage || "";
  const location = isBusiness ? (profile?.businessLocation || "") : (profile?.location || "");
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
              {isBusiness && (
                <p className="mt-0.5 font-ui text-[11px] text-ink-muted">
                  {profile?.businessCategory || "業種未設定"}
                  {profile?.verificationStatus === "verified" && (
                    <span className="ml-2 inline-flex items-center gap-1 text-champagne"><Icon name="check" size={11} />認証済み事業者</span>
                  )}
                </p>
              )}
              {location && (
                <p className="mt-0.5 inline-flex items-center gap-1 font-ui text-[11px] text-ink-muted">
                  <Icon name="location" size={12} />{location}
                </p>
              )}
              {comment && <p className="mt-1.5 font-ui text-[12px] leading-[1.6] text-ink">{comment}</p>}
              {isBusiness && profile?.businessWebsite && (
                <a href={profile.businessWebsite} target="_blank" rel="noreferrer" className="mt-1.5 inline-block font-ui text-[10.5px] text-bordeaux underline-offset-2 hover:underline">{profile.businessWebsite}</a>
              )}
            </div>
          </div>
        )}

        {!loadingProfile && isBusiness && (profile?.handledVarietals?.length || profile?.handledRegions?.length || profile?.handledWineTypes?.length) && (
          <div className="space-y-3 rounded-card border border-line bg-surface-muted/60 p-3.5">
            <PreferenceRow label="取扱・得意な品種" items={profile?.handledVarietals} />
            <PreferenceRow label="得意な産地" items={profile?.handledRegions} />
            <PreferenceRow label="取扱ワインタイプ" items={profile?.handledWineTypes} />
          </div>
        )}

        {!loadingProfile && !isBusiness && (profile?.favoriteVarietals?.length || profile?.favoriteRegions?.length || profile?.favoriteTypes?.length || profile?.enjoymentStyles?.length || wineHistoryLabel) && (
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

        {isBusiness ? (
          <>
            <div>
              <h3 className="mb-2.5 font-display text-[15px] font-semibold text-ink">開催予定のワイン会</h3>
              {businessEvents.length === 0 && <StatePanel state="empty" title="開催予定のワイン会はありません" />}
              {businessEvents.length > 0 && (
                <div className="space-y-2">
                  {businessEvents.map((event) => (
                    <button key={event.id} type="button" onClick={() => onOpenEvent(event.id)} className="block w-full rounded-card border border-line bg-surface px-4 py-3.5 text-left shadow-card transition hover:border-bordeaux/25">
                      <h4 className="font-display text-[13px] font-semibold text-ink">{event.title}</h4>
                      <p className="mt-1 text-[10px] text-ink-muted">{formatEventDateTime(event.startAt)} ・ {event.area}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="mb-2.5 font-display text-[15px] font-semibold text-ink">投稿</h3>
              {businessPosts.length === 0 && <StatePanel state="empty" title="まだ投稿がありません" />}
              {businessPosts.length > 0 && (
                <div className="space-y-2.5">
                  {businessPosts.map((post) => (
                    <div key={post.id} className="rounded-card border border-line bg-surface px-4 py-3.5">
                      <h4 className="font-display text-[13px] font-semibold text-ink">{post.title}</h4>
                      <p className="mt-1.5 whitespace-pre-line text-[10.5px] leading-[1.75] text-ink-muted">{post.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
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
        )}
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
