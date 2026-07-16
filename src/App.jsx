import React, { useEffect, useState, useMemo } from "react";
import { INITIAL_RECORDS } from "./data/constants";
import Onboarding from "./components/Onboarding";
import Cellar from "./components/Cellar";
import Discover from "./components/Discover";
import Post from "./components/Post";
import Community from "./components/Community";
import Profile from "./components/Profile";
import LabelScan from "./components/LabelScan";
import Auth, { getStoredSession, updateStoredCredentials, updateStoredNotifications, updateStoredProfile, updateStoredProfileDetails } from "./components/Auth";
import { AppFrame, BottomNavigation, PageScrollArea, SafeAreaHeader } from "./components/layout";
import { Toast } from "./components/ui/index.js";
import { useVineaData } from "./hooks/index.js";

const tabs = [
  { id: "cellar", label: "セラー", icon: "wine" },
  { id: "discover", label: "探す", icon: "search" },
  { id: "post", label: "投稿", icon: "plus" },
  { id: "community", label: "集う", icon: "users" },
  { id: "profile", label: "私", icon: "profile" },
];

const TYPE_TO_LEGACY = { red: "赤", white: "白", rose: "ロゼ", orange: "オレンジ", sparkling: "泡" };
const TYPE_TO_COLOR = { red: "#4A1220", white: "#D8C46A", rose: "#D98A94", orange: "#C97B3D", sparkling: "#E8DDA8" };

const canonicalRecordToLegacy = (record) => {
  const wine = record.wineSnapshot || {};
  const drankAt = record.drankAt ? new Date(record.drankAt) : null;
  const date = drankAt && !Number.isNaN(drankAt.getTime())
    ? `${drankAt.getMonth() + 1}月${drankAt.getDate()}日`
    : "今日";
  return {
    id: record.id,
    name: wine.name || "名称未設定のワイン",
    color: TYPE_TO_COLOR[wine.type] || "#4A1220",
    type: TYPE_TO_LEGACY[wine.type] || wine.type || "赤",
    aroma: record.aromas || wine.aromas || [],
    flavors: record.tastes || wine.styles || [],
    pairing: (record.pairings || wine.pairings || []).join("・") || "—",
    pairings: record.pairings || wine.pairings || [],
    location: record.location || "",
    note: record.note || "—",
    finish: record.finish || 5,
    rating: record.rating ?? wine.rating,
    visibility: record.visibility || "public",
    photo: record.photoUrl || wine.image || "",
    date,
  };
};

const canonicalCellarToView = (item) => {
  const wine = item.wineSnapshot || {};
  return {
    ...item,
    name: wine.name || "名称未設定のワイン",
    image: wine.image || "",
    rating: wine.rating,
    reviews: wine.ratingCount,
    region: [wine.country, wine.region].filter(Boolean).join(" / ") || "産地未設定",
    type: TYPE_TO_LEGACY[wine.type] || wine.type || "赤",
    price: item.purchasePrice,
    purchaseDate: item.purchasedAt || "—",
    ready: item.status === "ready" || Boolean(item.drinkFrom),
    wishlist: item.status === "wishlist",
    status: item.status === "consumed" ? "finished" : item.status,
    tags: item.status === "ready" ? ["自宅セラー", "飲み頃"] : item.status === "wishlist" ? ["飲みたいリスト"] : ["自宅セラー"],
  };
};

export default function VineaApp() {
  const [user, setUser] = useState(() => getStoredSession());
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [tab, setTab] = useState("cellar");
  const [scanOpen, setScanOpen] = useState(false);
  const [isPremium, setIsPremium] = useState(false);
  const [toast, setToast] = useState(null);
  const vineaData = useVineaData(user?.id);
  const isSafetyRestricted = (user?.blockedByCount || 0) >= 5;
  const hasScreenHeader = tab === "cellar" || tab === "discover" || tab === "post";

  useEffect(() => {
    if (user?.id) vineaData.refresh();
  }, [user?.id, vineaData.refresh]);

  const records = useMemo(
    () => vineaData.records.length ? vineaData.records.map(canonicalRecordToLegacy) : INITIAL_RECORDS,
    [vineaData.records],
  );
  const cellarItems = useMemo(() => vineaData.cellarItems.map(canonicalCellarToView), [vineaData.cellarItems]);
  const postScanDraft = useMemo(() => vineaData.scanDraft ? {
    ...vineaData.scanDraft,
    name: vineaData.scanDraft.wine?.name || "",
    type: TYPE_TO_LEGACY[vineaData.scanDraft.wine?.type] || "赤",
    photo: vineaData.scanDraft.photoUrl || vineaData.scanDraft.wine?.image || "",
    flavors: vineaData.scanDraft.tastes || vineaData.scanDraft.wine?.styles || [],
  } : null, [vineaData.scanDraft]);
  const myTags = useMemo(() => [...new Set(records.flatMap((r) => r.aroma))], [records]);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 2600); };

  return (
    <AppFrame>
        {!user && (
          <Auth onAuthenticated={(account, isNewAccount) => {
            setUser(account);
            setShowOnboarding(isNewAccount);
          }} />
        )}

        {user && showOnboarding && (
          <Onboarding onComplete={() => setShowOnboarding(false)} />
        )}

        {user && !showOnboarding && scanOpen && (
          <LabelScan
            onClose={() => setScanOpen(false)}
            onCreateRecord={(draft) => {
              vineaData.saveScanDraft(draft);
              setScanOpen(false);
              setTab("post");
            }}
            onAddToCellar={(wine, overrides) => {
              const result = vineaData.addToCellar(wine, overrides);
              if (!result) throw new Error("cellar-save-failed");
              showToast(`「${wine.name}」をセラーに追加しました`);
              return result;
            }}
          />
        )}

        {user && !showOnboarding && !scanOpen && <>
        {!hasScreenHeader && <SafeAreaHeader />}

        <PageScrollArea>
          {tab === "cellar" && <Cellar records={records} cellarItems={cellarItems} onAddWine={() => setScanOpen(true)} />}
          {tab === "discover" && <Discover myTags={myTags} onToast={showToast} messagingDisabled={isSafetyRestricted} followingUserIds={user?.followingUserIds || []} onToggleFollow={(person) => {
            if (!user) return;
            const following = user.followingUserIds || [];
            const isFollowing = following.includes(person.id);
            const followingUserIds = isFollowing ? following.filter((id) => id !== person.id) : [...following, person.id];
            if (updateStoredProfileDetails(user.id, { followingUserIds })) {
              setUser((current) => ({ ...current, followingUserIds }));
              showToast(isFollowing ? `${person.name}さんのフォローを解除しました` : `${person.name}さんをフォローしました`);
            }
          }} />}
          {tab === "post" && <Post scanDraft={postScanDraft} onClose={() => setTab("cellar")} onAdd={(record) => {
            const result = vineaData.savePost({
              ...record,
              image: record.photo,
              photoUrl: record.photo,
              aromas: record.aroma,
              tastes: record.flavors,
            });
            if (!result) throw new Error("post-save-failed");
            setTab("cellar");
          }} onToast={showToast} />}
          {tab === "community" && <Community
            isPremium={isPremium && !isSafetyRestricted}
            isSafetyRestricted={isSafetyRestricted}
            joinedOpenChatIds={user?.joinedOpenChatIds || []}
            createdOpenChats={user?.createdOpenChats || []}
            hiddenOpenChatIds={user?.hiddenOpenChatIds || []}
            blockedUserIds={user?.blockedUserIds || []}
            followingUserIds={user?.followingUserIds || []}
            followerUserIds={user?.followerUserIds || []}
            onJoin={(chat) => {
              if (!user) return;
              const joinedOpenChatIds = [...new Set([...(user.joinedOpenChatIds || []), chat.id])];
              if (updateStoredProfileDetails(user.id, { joinedOpenChatIds })) {
                setUser((current) => ({ ...current, joinedOpenChatIds }));
                showToast(`「${chat.name}」に参加しました`);
              }
            }}
            onHide={(chat) => {
              if (!user) return;
              const hiddenOpenChatIds = [...new Set([...(user.hiddenOpenChatIds || []), chat.id])];
              if (updateStoredProfileDetails(user.id, { hiddenOpenChatIds })) {
                setUser((current) => ({ ...current, hiddenOpenChatIds }));
                showToast(`「${chat.name}」を非表示にしました`);
              }
            }}
            onCreate={(chat) => {
              if (!user) return false;
              const createdOpenChats = [...(user.createdOpenChats || []), chat];
              const joinedOpenChatIds = [...new Set([...(user.joinedOpenChatIds || []), chat.id])];
              if (!updateStoredProfileDetails(user.id, { createdOpenChats, joinedOpenChatIds })) return false;
              setUser((current) => ({ ...current, createdOpenChats, joinedOpenChatIds }));
              showToast(`「${chat.name}」を作成しました`);
              return true;
            }}
            onBlockUser={(person) => {
              if (!user) return;
              const blockedUserIds = [...new Set([...(user.blockedUserIds || []), person.id])];
              if (updateStoredProfileDetails(user.id, { blockedUserIds })) {
                setUser((current) => ({ ...current, blockedUserIds }));
                showToast(`${person.name}さんをブロックしました`);
              }
            }}
            onUpgrade={() => { setIsPremium(true); showToast("月額プランに加入しました ✨"); }}
            onToast={showToast}
          />}
          {tab === "profile" && <Profile records={records} isPremium={isPremium && !isSafetyRestricted} user={user}
            onReplayOnboarding={() => setShowOnboarding(true)}
            onUpdateProfile={(profile) => {
              if (!user) return { ok: false, reason: "not-found" };
              const result = updateStoredProfile(user.id, profile);
              if (result.ok) {
                setUser((current) => ({ ...current, ...profile }));
                showToast("プロフィールを更新しました");
              }
              return result;
            }}
            onUpdateNotifications={(notifications) => {
              if (!user || !updateStoredNotifications(user.id, notifications)) return false;
              setUser((current) => ({ ...current, notifications }));
              return true;
            }}
            onUpdateCredentials={async (credentials) => {
              if (!user) return { ok: false, reason: "not-found" };
              const result = await updateStoredCredentials(user.id, credentials);
              if (result.ok) {
                setUser((current) => ({ ...current, email: credentials.email }));
                showToast("ログイン情報を更新しました");
              }
              return result;
            }}
            onUpdateProfileDetails={(profile) => {
              if (!user || !updateStoredProfileDetails(user.id, profile)) return false;
              setUser((current) => ({ ...current, ...profile }));
              showToast("プロフィールを更新しました");
              return true;
            }}
            onUpdateSafetyLists={(updates) => {
              if (!user || !updateStoredProfileDetails(user.id, updates)) return false;
              setUser((current) => ({ ...current, ...updates }));
              return true;
            }}
          />}
        </PageScrollArea>

        <Toast>{toast}</Toast>
        <BottomNavigation items={tabs} activeId={tab} onChange={setTab} />
        </>}
    </AppFrame>
  );
}
