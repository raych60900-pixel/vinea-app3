import { auth, db } from "./firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  addDoc,
  serverTimestamp,
  query,
  where,
  orderBy,
  onSnapshot,
} from "firebase/firestore";
import React, { useEffect, useState, useMemo } from "react";
import { INITIAL_RECORDS } from "./data/constants";
import Onboarding from "./components/Onboarding";
import Home from "./components/Home";
import Discover from "./components/Discover";
import Post from "./components/Post";
import Community from "./components/Community";
import Profile from "./components/Profile";
import BusinessProfile from "./components/BusinessProfile";
import LabelScan from "./components/LabelScan";
import PostDetail from "./components/PostDetail";
import UserProfile from "./components/UserProfile";
import Inbox from "./components/MessageList";
import Chat from "./components/Chat";
import GroupChat from "./components/GroupChat";
import EventDetail from "./components/events/EventDetail.jsx";
import EventChat from "./components/events/EventChat.jsx";
import EventForm from "./components/events/EventForm.jsx";
import Auth, { ensureStoredAccount, updateStoredCredentials, updateStoredNotifications, updateStoredProfile, updateStoredProfileDetails } from "./components/Auth";
import { AppFrame, BottomNavigation, PageScrollArea, SafeAreaHeader } from "./components/layout";
import { Toast } from "./components/ui/index.js";
import { useVineaData } from "./hooks/index.js";


const tabs = [
  { id: "home", label: "ホーム", icon: "home" },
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
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [tab, setTab] = useState("home");
  const [scanOpen, setScanOpen] = useState(false);
  const [isPremium, setIsPremium] = useState(false);
  const [toast, setToast] = useState(null);
  const [drinkDraft, setDrinkDraft] = useState(null);
  const [editingPost, setEditingPost] = useState(null);
  const [firestorePosts, setFirestorePosts] = useState([]);
  const [overlay, setOverlay] = useState(null);
  const [overlayHistory, setOverlayHistory] = useState([]);
  const [eventFormRequest, setEventFormRequest] = useState(null);
  const vineaData = useVineaData(user?.id);
  const isSafetyRestricted = (user?.blockedByCount || 0) >= 5;
  const hasScreenHeader = tab === "home" || tab === "discover" || tab === "post";

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setAuthChecked(true);
        return;
      }

      const localAccount = ensureStoredAccount(firebaseUser);

      try {
        const snapshot = await getDoc(doc(db, "users", firebaseUser.uid));
        if (snapshot.exists()) {
          const firestoreProfile = snapshot.data();
          updateStoredProfileDetails(firebaseUser.uid, firestoreProfile);
          setUser({ ...localAccount, ...firestoreProfile, id: firebaseUser.uid });
        } else {
          setUser(localAccount);
        }
      } catch (error) {
        console.error("プロフィールの取得に失敗しました:", error);
        setUser(localAccount);
      }

      setAuthChecked(true);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (user?.id) vineaData.refresh();
  }, [user?.id, vineaData.refresh]);
  useEffect(() => {
    if (!user?.id) {
      setFirestorePosts([]);
      return;
    }

    const postsQuery = query(collection(db, "posts"), where("userId", "==", user.id));
    const unsubscribe = onSnapshot(
      postsQuery,
      (snapshot) => {
        const posts = snapshot.docs.map((postDoc) => ({
          ...postDoc.data(),
          id: postDoc.id,
        }));

        posts.sort((a, b) => {
          const aTime = a.createdAt?.toMillis?.() || 0;
          const bTime = b.createdAt?.toMillis?.() || 0;
          return bTime - aTime;
        });

        setFirestorePosts(posts);
      },
      (error) => {
        console.error("Firestore投稿の読み込みに失敗しました:", error);
        setFirestorePosts([]);
      }
    );

    return unsubscribe;
  }, [user?.id]);

  const records = useMemo(() => {
    if (firestorePosts.length > 0) {
      return firestorePosts.map((post) => ({
        id: post.id,
        name: post.name || "名称未設定のワイン",
        color: post.color || "#4A1220",
        type: post.type || "赤",

        status: post.status || "finished",

        aroma: post.aromas || post.aroma || [],
        flavors: post.tastes || post.flavors || [],
        pairings: post.pairings || [],
        location: post.location || "",
        note: post.note || "",
        finish: Number(post.finish) || 0,
        rating: Number(post.rating) || 0,
        visibility: post.visibility || "public",
        photo: post.photoUrl || post.image || post.photo || "",
        image: post.photoUrl || post.image || post.photo || "",
        date: post.createdAt?.toDate
          ? post.createdAt.toDate().toLocaleDateString("ja-JP")
          : "今日",
      }));
    }

    if (vineaData.records.length > 0) {
      return vineaData.records.map(canonicalRecordToLegacy);
    }

    return INITIAL_RECORDS;
  }, [firestorePosts, vineaData.records]);
  const cellarItems = useMemo(() => vineaData.cellarItems.map(canonicalCellarToView), [vineaData.cellarItems]);
  const postScanDraft = useMemo(() => vineaData.scanDraft ? {
    ...vineaData.scanDraft,
    name: vineaData.scanDraft.wine?.name || "",
    type: TYPE_TO_LEGACY[vineaData.scanDraft.wine?.type] || "赤",
    photo: vineaData.scanDraft.photoUrl || vineaData.scanDraft.wine?.image || "",
    flavors: vineaData.scanDraft.tastes || vineaData.scanDraft.wine?.styles || [],
  } : null, [vineaData.scanDraft]);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 2600); };

  const pushOverlay = (entry) => {
    setOverlayHistory((history) => (overlay ? [...history, overlay] : history));
    setOverlay(entry);
  };
  const popOverlay = () => {
    setOverlayHistory((history) => {
      if (history.length === 0) {
        setOverlay(null);
        return history;
      }
      const next = [...history];
      const previous = next.pop();
      setOverlay(previous);
      return next;
    });
  };
  const closeOverlay = () => { setOverlay(null); setOverlayHistory([]); };
  const changeTab = (nextTab) => { closeOverlay(); setTab(nextTab); };

  const onOpenPost = (postId) => pushOverlay({ type: "post", postId });
  const onOpenProfile = (userId) => pushOverlay({ type: "profile", userId });
  const onOpenInbox = () => pushOverlay({ type: "inbox" });
  const onOpenChat = (chatId) => pushOverlay({ type: "chat", chatId });
  const onOpenGroup = (groupId) => pushOverlay({ type: "groupChat", groupId });
  const onOpenEvent = (eventId) => pushOverlay({ type: "event", eventId });
  const onOpenEventChat = (eventId) => pushOverlay({ type: "eventChat", eventId });
  const openEventForm = (sourceGroup = null) => setEventFormRequest({ sourceGroup });

  const handleDrink = (item) => {
    setDrinkDraft({
      sourceCellarItemId: item.id,
      sourceWineId: item.wineId || item.id,
      name: item.name || "",
      type: item.type || "赤",
      photo: item.image || item.photo || "",
      location: "",
      aromas: item.aroma || item.aromas || [],
      flavors: item.flavors || item.tastes || [],
      pairings: item.pairings || [],
    });

    setTab("post");
  };

  const handleEditPost = (post) => {
    setDrinkDraft(null);
    setEditingPost(post);
    closeOverlay();
    setTab("post");
  };

  const handleUpdatePost = async (postId, record) => {
    await updateDoc(doc(db, "posts", postId), {
      name: record.name,
      color: record.color,
      type: record.type,
      aroma: record.aroma,
      aromas: record.aroma || [],
      flavors: record.flavors,
      tastes: record.flavors || [],
      pairing: record.pairing,
      pairings: record.pairings,
      location: record.location,
      note: record.note,
      finish: record.finish,
      rating: record.rating,
      visibility: record.visibility,
      photo: record.photo || "",
      image: record.photo || "",
      photoUrl: record.photo || "",
      updatedAt: serverTimestamp(),
    });
    setEditingPost(null);
    setTab("profile");
  };

  const handleDeletePost = async (post) => {
    try {
      await deleteDoc(doc(db, "posts", post.id));
      showToast("投稿を削除しました");
    } catch (error) {
      console.error("投稿の削除に失敗しました:", error);
      showToast("投稿を削除できませんでした");
    }
  };

  const updateAccountFields = async (updates) => {
    if (!user) return false;
    try {
      await setDoc(doc(db, "users", user.id), updates, { merge: true });
    } catch (error) {
      console.error("プロフィールの同期に失敗しました:", error);
    }
    if (!updateStoredProfileDetails(user.id, updates)) return false;
    setUser((current) => ({ ...current, ...updates }));
    return true;
  };

  const handleToggleFollow = async (person) => {
    if (!user) return;
    const following = user.followingUserIds || [];
    const isFollowing = following.includes(person.id);
    const followingUserIds = isFollowing ? following.filter((id) => id !== person.id) : [...following, person.id];
    if (await updateAccountFields({ followingUserIds })) {
      const personName = person.name || person.displayName || person.username || "相手";
      showToast(isFollowing ? `${personName}さんのフォローを解除しました` : `${personName}さんをフォローしました`);
    }
  };

  if (!authChecked) {
    return <AppFrame />;
  }

  return (
    <AppFrame>
      {!user && (
        <Auth onSignUpSuccess={(accountType) => setShowOnboarding(accountType !== "business")} />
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
        {!overlay && !hasScreenHeader && <SafeAreaHeader />}

        <PageScrollArea>
          {overlay?.type === "post" && (
            <PostDetail
              postId={overlay.postId}
              currentUser={user}
              onBack={popOverlay}
              onOpenProfile={onOpenProfile}
              onOpenChat={onOpenChat}
              onEdit={handleEditPost}
              onDelete={handleDeletePost}
              onToast={showToast}
            />
          )}
          {overlay?.type === "profile" && (
            <UserProfile
              userId={overlay.userId}
              currentUser={user}
              onBack={popOverlay}
              onOpenPost={onOpenPost}
              onOpenEvent={onOpenEvent}
              onToast={showToast}
            />
          )}
          {overlay?.type === "inbox" && (
            <Inbox currentUser={user} onBack={closeOverlay} onOpenChat={onOpenChat} onToast={showToast} />
          )}
          {overlay?.type === "chat" && (
            <Chat
              chatId={overlay.chatId}
              currentUser={user}
              onBack={popOverlay}
              onOpenProfile={onOpenProfile}
              onOpenPost={onOpenPost}
              onOpenGroup={onOpenGroup}
              onToast={showToast}
            />
          )}
          {overlay?.type === "groupChat" && (
            <GroupChat
              groupId={overlay.groupId}
              currentUser={user}
              onBack={popOverlay}
              onOpenProfile={onOpenProfile}
              onCreateEvent={(group) => openEventForm(group)}
              onToast={showToast}
            />
          )}
          {overlay?.type === "event" && (
            <EventDetail
              eventId={overlay.eventId}
              currentUser={user}
              onBack={popOverlay}
              onOpenProfile={onOpenProfile}
              onOpenEventChat={onOpenEventChat}
              onToast={showToast}
            />
          )}
          {overlay?.type === "eventChat" && (
            <EventChat
              eventId={overlay.eventId}
              currentUser={user}
              onBack={popOverlay}
              onOpenProfile={onOpenProfile}
              onToast={showToast}
            />
          )}

          {!overlay && tab === "home" && <Home currentUser={user} onToast={showToast} onOpenPost={onOpenPost} onOpenProfile={onOpenProfile} onOpenInbox={onOpenInbox} />}
          {!overlay && tab === "discover" && <Discover currentUser={user} onToast={showToast} followingUserIds={user?.followingUserIds || []} onToggleFollow={handleToggleFollow} onOpenProfile={onOpenProfile} />}
          {!overlay && tab === "post" && (
            <Post
              draft={drinkDraft}
              scanDraft={postScanDraft}
              editingPost={editingPost}
              onUpdate={handleUpdatePost}
              onClose={() => {
                setDrinkDraft(null);
                setEditingPost(null);
                setTab("profile");
              }} onAdd={async (record) => {
                if (!user) {
                  throw new Error("ログイン情報がありません");
                }

                await addDoc(collection(db, "posts"), {
                  ...record,
                  userId: user.id,
                  authorName: user.displayName || user.username || "",
                  authorPhoto: user.profileImage || "",
                  status: "finished",
                  ready: false,
                  image: record.photo || "",
                  photoUrl: record.photo || "",
                  aromas: record.aroma || "",
                  tastes: record.flavors || [],
                  likedBy: [],
                  createdAt: serverTimestamp(),
                });

                const localResult = vineaData.savePost({
                  ...record,
                  status: "finished",
                });

                if (!localResult) {
                  console.warn("セラー状態の更新に失敗しました");
                }
                setDrinkDraft(null);
                setTab("profile");
              }}
              onToast={showToast}
            />
          )}

          {!overlay && tab === "community" && <Community
            currentUser={user}
            isSafetyRestricted={isSafetyRestricted}
            onOpenGroup={onOpenGroup}
            onOpenEvent={onOpenEvent}
            onOpenEventForm={() => openEventForm(null)}
            onToast={showToast}
          />}
          {!overlay && tab === "profile" && user?.accountType === "business" && (
            <BusinessProfile
              user={user}
              onUpdateBusinessProfile={(updates) => updateAccountFields(updates)}
              onOpenEvent={onOpenEvent}
              onOpenEventForm={() => openEventForm(null)}
              onToast={showToast}
              onLogout={() => {
                setUser(null);
                setTab("home");
              }}
            />
          )}
          {!overlay && tab === "profile" && user?.accountType !== "business" && <Profile records={records} cellarItems={cellarItems} isPremium={isPremium && !isSafetyRestricted} user={user}
            onAddWine={() => setScanOpen(true)}
            onDrink={handleDrink}
            onEditPost={handleEditPost}
            onDeletePost={handleDeletePost}
            onToggleFollow={handleToggleFollow}
            onLogout={() => {
              setUser(null);
              setTab("home");
            }}

            onReplayOnboarding={() => setShowOnboarding(true)}
            onUpdateProfile={async (profile) => {
              if (!user) return { ok: false, reason: "not-found" };
              const result = updateStoredProfile(user.id, profile);
              if (result.ok) {
                try {
                  await setDoc(doc(db, "users", user.id), profile, { merge: true });
                } catch (error) {
                  console.error("ユーザーネームの同期に失敗しました:", error);
                }
                setUser((current) => ({ ...current, ...profile }));
                showToast("プロフィールを更新しました");
              }
              return result;
            }}
            onUpdateNotifications={async (notifications) => {
              if (!user || !updateStoredNotifications(user.id, notifications)) return false;
              try {
                await setDoc(doc(db, "users", user.id), { notifications }, { merge: true });
              } catch (error) {
                console.error("通知設定の同期に失敗しました:", error);
              }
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
            onUpdateProfileDetails={async (profile) => {
              if (!user) return false;

              try {
                await setDoc(doc(db, "users", user.id), profile, { merge: true });
                updateStoredProfileDetails(user.id, profile);
                setUser((current) => ({
                  ...current,
                  ...profile,
                }));

                showToast("プロフィールを更新しました");
                return true;
              } catch (error) {
                console.error("プロフィールの更新に失敗しました:", error);
                return false;
              }
            }}
            onUpdateSafetyLists={(updates) => updateAccountFields(updates)}
          />}
        </PageScrollArea>

        <Toast>{toast}</Toast>
        <BottomNavigation items={tabs} activeId={tab} onChange={changeTab} />

        <EventForm
          open={Boolean(eventFormRequest)}
          sourceGroup={eventFormRequest?.sourceGroup || null}
          currentUser={user}
          onClose={() => setEventFormRequest(null)}
          onCreated={(eventId) => { setEventFormRequest(null); onOpenEvent(eventId); }}
          onToast={showToast}
        />
      </>}
    </AppFrame>
  );
}
