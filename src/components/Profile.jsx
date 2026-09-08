import { useEffect, useMemo, useState } from "react";
import { auth, db } from "../firebase";
import { signOut } from "firebase/auth";
import { doc, getDoc, collection, query, where, onSnapshot } from "firebase/firestore";
import { COMMUNITIES, OPEN_CHATS, SAMPLE_USERS, FAVORITE_VARIETALS, FAVORITE_REGIONS, WINE_TYPE_OPTIONS, ENJOYMENT_STYLES, WINE_HISTORY_OPTIONS } from "../data/constants";
import TasteProfile from "./TasteProfile.jsx";
import Cellar from "./Cellar.jsx";
import PostDetail from "./PostDetail.jsx";
import { EditableChips } from "./post/EditableChips.jsx";
import { Button, Card, Chip, Icon } from "./ui/index.js";

const PROFILE_TABS = [
  { id: "posts", label: "投稿", icon: "grid" },
  { id: "cellar", label: "セラー", icon: "wine" },
  { id: "taste", label: "香り", icon: "star" },
];

const inputClass = "w-full rounded-[10px] border border-line bg-surface px-3.5 py-3 text-[13px] text-ink outline-none transition placeholder:text-ink-muted/60 focus:border-bordeaux/50 focus:ring-2 focus:ring-bordeaux/10";

function ProfileHeader({ title = "プロフィール", onBack, actions }) {
  return (
    <header className="-mx-4 -mt-4 mb-4 flex min-h-[58px] items-center gap-2 border-b border-line/70 bg-canvas/95 px-3 backdrop-blur-md">
      {onBack ? (
        <button type="button" onClick={onBack} aria-label="前の画面へ戻る" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink transition hover:bg-surface-muted active:scale-95">
          <Icon name="chevronRight" size={20} className="rotate-180" />
        </button>
      ) : null}
      <h1 className={`min-w-0 flex-1 truncate font-display font-semibold tracking-[.035em] text-bordeaux ${onBack ? "text-[18px]" : "text-[23px]"}`}>{title}</h1>
      {actions}
    </header>
  );
}

function PageIntro({ title, caption }) {
  return (
    <div className="mb-4">
      <h2 className="font-display text-[19px] font-semibold text-ink">{title}</h2>
      {caption ? <p className="mt-1 text-[10px] leading-5 text-ink-muted">{caption}</p> : null}
    </div>
  );
}

function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="mb-2 block text-[11px] font-medium tracking-[.05em] text-ink">{label}</span>
      {children}
      {hint ? <span className="mt-1.5 block text-[9px] leading-4 text-ink-muted">{hint}</span> : null}
    </label>
  );
}

function ErrorMessage({ children }) {
  return children ? <p role="alert" className="rounded-[10px] border border-red-200 bg-red-50 px-3 py-2.5 text-[10px] leading-5 text-red-700">{children}</p> : null;
}

function SettingRow({ title, caption, danger = false, onClick }) {
  return (
    <button type="button" onClick={onClick} className="group flex min-h-[60px] w-full items-center gap-3 border-t border-line px-4 py-3 text-left first:border-t-0 transition hover:bg-surface-muted active:bg-line/50">
      <span className="min-w-0 flex-1">
        <span className={`block text-[12px] font-medium ${danger ? "text-red-700" : "text-ink"}`}>{title}</span>
        {caption ? <span className="mt-1 block truncate text-[9px] leading-4 text-ink-muted">{caption}</span> : null}
      </span>
      <Icon name="chevronRight" size={16} className="text-ink-muted transition group-hover:translate-x-0.5" />
    </button>
  );
}

function Switch({ checked, label, onChange }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={`${label}を${checked ? "オフ" : "オン"}にする`} onClick={onChange} className="relative flex h-11 w-12 shrink-0 items-center rounded-pill transition active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100">
      <span className={`relative block h-7 w-12 rounded-pill border p-0.5 transition duration-200 ${checked ? "border-bordeaux bg-bordeaux" : "border-line bg-surface-muted"}`}><span className={`block h-[22px] w-[22px] rounded-full bg-surface shadow-sm transition-transform duration-200 ${checked ? "translate-x-5" : "translate-x-0"}`} /></span>
    </button>
  );
}

function Avatar({ image, name, size = "large" }) {
  const classes = size === "large" ? "h-[82px] w-[82px] text-[27px]" : "h-[70px] w-[70px] text-[24px]";
  return (
    <div className={`${classes} flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-champagne/70 bg-[radial-gradient(circle_at_35%_25%,#f8e9e3,transparent_64%),#f4ece7] font-display text-bordeaux shadow-sm`}>
      {image ? <img src={image} alt="プロフィール画像" className="h-full w-full object-cover" /> : (name || "宵").slice(0, 1)}
    </div>
  );
}

function Profile({
  records = [],
  cellarItems = [],
  isPremium = false,
  user = {},
  onLogout = () => { },
  onAddWine = () => { },
  onDrink = () => { },
  onUpdateProfile = () => ({ ok: false }),
  onUpdateNotifications = () => { },
  onUpdateCredentials = async () => ({ ok: false }),
  onUpdateProfileDetails = () => false,
  onUpdateSafetyLists = () => { },
  onReplayOnboarding = () => { },
  onEditPost = () => { },
  onDeletePost = async () => { },
  onToggleFollow = () => { },
}) {
  const [activeTab, setActiveTab] = useState("posts");
  const [connectionsTab, setConnectionsTab] = useState("followers");
  const [ownPosts, setOwnPosts] = useState([]);
  const [openPostId, setOpenPostId] = useState(null);

  useEffect(() => {
    if (openPostId && !ownPosts.some((post) => post.id === openPostId)) setOpenPostId(null);
  }, [openPostId, ownPosts]);

  useEffect(() => {
    if (!user?.id) { setOwnPosts([]); return; }
    const q = query(collection(db, "posts"), where("userId", "==", user.id));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((item) => ({ ...item.data(), id: item.id }));
        items.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        setOwnPosts(items);
      },
      (error) => console.error("投稿の読み込みに失敗しました:", error)
    );
    return unsubscribe;
  }, [user?.id]);

  useEffect(() => {
    const loadProfile = async () => {
      const user = auth.currentUser;

      if (!user) {
        console.log("ログイン中のユーザーが見つかりません");
        return;
      }

      const userRef = doc(db, "users", user.uid);
      const userSnap = await getDoc(userRef);

      if (userSnap.exists()) {
        setProfileForm((prev) => ({
          ...prev,
          ...userSnap.data(),
        }));
      } else {
        console.log("プロフィールデータが見つかりません");
      }
    };

    loadProfile();
  }, []);
  const [settingsPage, setSettingsPage] = useState(null);
  const [username, setUsername] = useState(user?.username || "");
  const [error, setError] = useState("");
  const [securityForm, setSecurityForm] = useState({ email: user?.email || "", currentPassword: "", newPassword: "", confirmPassword: "" });
  const [securityLoading, setSecurityLoading] = useState(false);
  const [profileForm, setProfileForm] = useState({
    username: user?.username || "",
    displayName: user?.displayName || user?.username || "",
    location: user?.location || "",
    comment: user?.comment || "",
    memorableWine: user?.memorableWine || "",
    birthMonth: user?.birthMonth || "",
    profileImage: user?.profileImage || "",
    favoriteVarietals: user?.favoriteVarietals || [],
    favoriteRegions: user?.favoriteRegions || [],
    favoriteTypes: user?.favoriteTypes || [],
    enjoymentStyles: user?.enjoymentStyles || [],
    wineHistory: user?.wineHistory || "",
  });

  useEffect(() => {
    setUsername(user?.username || "");
    setSecurityForm((current) => ({
      ...current, email: user?.email || ""
    }));
  }, [user?.username, user?.email]);
  const tagCount = useMemo(() => {
    const count = {};
    ownPosts.forEach((post) => (post.aromas || post.aroma || []).forEach((aroma) => { count[aroma] = (count[aroma] || 0) + 1; }));
    return Object.entries(count).sort((a, b) => b[1] - a[1]);
  }, [ownPosts]);

  const joinedCommunities = COMMUNITIES.filter((community) => (user?.joinedCommunityIds || []).includes(community.id));
  const allOpenChats = [...OPEN_CHATS, ...(user?.createdOpenChats || [])];
  const joinedOpenChats = allOpenChats.filter((chat) => (user?.joinedOpenChatIds || []).includes(chat.id));
  const displayName = user?.displayName || user?.username || "宵子";

  const navigate = async (page) => {
    setError("");

    if (page === "logout") {
      await handleLogout();
      return;
    }

    setSettingsPage(page);
  };
  const saveUsername = async (event) => {
    event.preventDefault();
    const nextUsername = username.trim();
    if (!/^[A-Za-z0-9]{2,}$/.test(nextUsername)) return setError("ユーザーネームは英数字のみ、2文字以上で入力してください。");
    const result = await onUpdateProfile({ displayName: user?.displayName || nextUsername, username: nextUsername });
    if (!result?.ok) return setError(result?.reason === "duplicate" ? "このユーザーネームはすでに使われています。" : "プロフィールを保存できませんでした。");
    navigate("menu");
  };

  const updateProfileField = (key) => (event) => { setProfileForm((current) => ({ ...current, [key]: event.target.value })); setError(""); };
  const selectProfileImage = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("画像ファイルを選択してください。");
    if (file.size > 2 * 1024 * 1024) return setError("画像は2MB以下を選択してください。");
    const reader = new FileReader();
    reader.onload = () => { setProfileForm((current) => ({ ...current, profileImage: String(reader.result || "") })); setError(""); };
    reader.onerror = () => setError("画像を読み込めませんでした。");
    reader.readAsDataURL(file);
  };

  const saveProfileDetails = async (event) => {
    event.preventDefault();
    const nextName = profileForm.displayName.trim();
    if (!nextName) return setError("名前を入力してください。");
    if (!/^[\p{Script=Han}\p{Script=Hiragana}A-Za-z0-9]+$/u.test(nextName)) return setError("名前には漢字、ひらがな、アルファベット、数字のみ使用できます。");
    const nextProfile = { ...profileForm, displayName: nextName, location: profileForm.location.trim(), comment: profileForm.comment.trim(), memorableWine: profileForm.memorableWine.trim() };
    if (!(await onUpdateProfileDetails(nextProfile))) return setError("プロフィールを保存できませんでした。");
    navigate(null);
  };

  const updateSecurityField = (key) => (event) => { setSecurityForm((current) => ({ ...current, [key]: event.target.value })); setError(""); };
  const saveCredentials = async (event) => {
    event.preventDefault();
    const email = securityForm.email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("有効なメールアドレスを入力してください。");
    if (!securityForm.currentPassword) return setError("現在のパスワードを入力してください。");
    if (securityForm.newPassword && securityForm.newPassword.length < 8) return setError("新しいパスワードは8文字以上で入力してください。");
    if (securityForm.newPassword !== securityForm.confirmPassword) return setError("新しいパスワードの確認入力が一致しません。");
    setSecurityLoading(true);
    const result = await onUpdateCredentials({ email, currentPassword: securityForm.currentPassword, newPassword: securityForm.newPassword });
    setSecurityLoading(false);
    if (!result?.ok) {
      const messages = { "incorrect-password": "現在のパスワードが違います。", "duplicate-email": "このメールアドレスはすでに登録されています。", "too-many-requests": "試行回数が多すぎます。しばらくしてからお試しください。", "invalid-email": "メールアドレスの形式が正しくありません。", "weak-password": "パスワードが弱すぎます。8文字以上で設定してください。" };
      return setError(messages[result?.reason] || "ログイン情報を保存できませんでした。");
    }
    setSecurityForm({ email, currentPassword: "", newPassword: "", confirmPassword: "" });
    navigate("menu");
  };

  const resetProfileForm = () => {
    setProfileForm({
      displayName, location: user?.location || "", comment: user?.comment || "", memorableWine: user?.memorableWine || "",
      birthMonth: user?.birthMonth || "", profileImage: user?.profileImage || "",
      favoriteVarietals: user?.favoriteVarietals || [], favoriteRegions: user?.favoriteRegions || [],
      favoriteTypes: user?.favoriteTypes || [], enjoymentStyles: user?.enjoymentStyles || [], wineHistory: user?.wineHistory || "",
    });
    navigate(null);
  };
  const handleLogout = async () => {
    try {
      await signOut(auth);
      onLogout();
    } catch (error) {
      console.error("ログアウトエラー:", error);
      alert("ログアウトに失敗しました。");
    }
  };
  const shell = (title, back, content) => (
    <div className="vinea-profile-page -mt-1 pb-3">
      <style>{`header:has(+ main .vinea-profile-page) { display: none; }`}</style>
      <ProfileHeader title={title} onBack={back} />
      {content}
    </div>
  );

  if (settingsPage === "menu") {
    const groups = [
      {
        label: "アカウント", items: [
          { id: "profile", title: "ユーザーネーム変更", caption: `@${user?.username || ""}` },
          { id: "security", title: "メールアドレス／パスワード変更", caption: user?.email || "ログイン情報の管理" },
        ]
      },
      { label: "通知", items: [{ id: "notifications", title: "通知設定", caption: "乾杯・メッセージ・運営からのお知らせ" }] },
      {
        label: "プライバシーと安全", items: [
          { id: "blocked-users", title: "ブロックしたユーザー", caption: `${user?.blockedUserIds?.length || 0}人` },
          { id: "hidden-chats", title: "非表示にしたチャット", caption: `${user?.hiddenOpenChatIds?.length || 0}件` },
        ]
      },
      {
        label: "サービスについて", items: [
          { id: "replay-onboarding", title: "オンボーディングをもう一度見る", caption: "Vinèaの世界観と香りの選択を振り返る" },
          { id: "pricing", title: "料金について" }, { id: "terms", title: "ご利用規約" }, { id: "privacy", title: "プライバシーポリシー" },
        ]
      },
      {
        label: "アカウント管理",
        items: [
          { id: "logout", title: "ログアウト" },
          { id: "account-status", title: "退会/休会", danger: true }
        ],
      },];
    return shell("設定", () => navigate(null), (
      <div className="space-y-5">
        {groups.map((group) => <section key={group.label}><h2 className="mb-2 px-1 text-[9px] font-medium tracking-[.15em] text-ink-muted">{group.label}</h2><Card className="overflow-hidden">{group.items.map((item) => <SettingRow key={item.id} {...item} onClick={() => item.id === "replay-onboarding" ? onReplayOnboarding() : navigate(item.id)} />)}</Card></section>)}
      </div>
    ));
  }

  if (settingsPage === "profile") {
    return shell("ユーザーネーム変更", () => { setUsername(user?.username || ""); navigate("menu"); }, (
      <><PageIntro title="ユーザーネーム" caption="ログインとアカウント識別に使うIDです。" /><Card as="form" onSubmit={saveUsername} className="space-y-5 p-4"><Field label="ユーザーネーム" hint="英数字のみ・2文字以上。ログインにも使用します"><div className="relative"><span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[13px] text-bordeaux">@</span><input value={username} onChange={(event) => { setUsername(event.target.value); setError(""); }} maxLength={24} autoComplete="username" pattern="[A-Za-z0-9]{2,}" className={`${inputClass} pl-8`} /></div></Field><ErrorMessage>{error}</ErrorMessage><Button type="submit" className="w-full">変更を保存</Button></Card></>
    ));
  }

  if (settingsPage === "edit-profile") {
    return shell("プロフィール編集", resetProfileForm, (
      <form onSubmit={saveProfileDetails} className="space-y-4">
        <Card className="flex flex-col items-center p-5 text-center"><Avatar image={profileForm.profileImage} name={profileForm.displayName} /><label className="mt-3 inline-flex min-h-11 cursor-pointer items-center rounded-pill border border-bordeaux/45 px-4 text-[10px] font-medium text-bordeaux transition hover:bg-bordeaux/5">プロフィール画像を変更<input type="file" accept="image/*" onChange={selectProfileImage} className="sr-only" /></label>{profileForm.profileImage ? <button type="button" onClick={() => setProfileForm((current) => ({ ...current, profileImage: "" }))} className="mt-2 min-h-11 px-3 text-[9px] text-ink-muted underline-offset-2 hover:underline">画像を削除</button> : null}</Card>
        <Card className="space-y-4 p-4">
          <Field label="名前"><input value={profileForm.displayName} onChange={updateProfileField("displayName")} maxLength={24} autoComplete="name" className={inputClass} /></Field>
          <Field label="住んでいる場所"><input value={profileForm.location} onChange={updateProfileField("location")} maxLength={30} placeholder="例：神戸" className={inputClass} /></Field>
          <Field label="現プラン"><div className={`${inputClass} flex items-center justify-between bg-surface-muted text-ink-muted`}><span>{isPremium ? "月額プラン" : "無料プラン"}</span><span className="text-[9px] font-medium text-bordeaux">利用中</span></div></Field>
          <Field label="一言コメント"><textarea value={profileForm.comment} onChange={updateProfileField("comment")} maxLength={80} rows={3} placeholder="あなたらしい一言を" className={`${inputClass} resize-none leading-6`} /><span className="mt-1 block text-right text-[9px] text-ink-muted">{profileForm.comment.length}/80</span></Field>
          <Field label="思い出のワイン"><input value={profileForm.memorableWine} onChange={updateProfileField("memorableWine")} maxLength={60} placeholder="例：初めて飲んだバローロ" className={inputClass} /></Field>
          <Field label="誕生月"><select value={profileForm.birthMonth} onChange={updateProfileField("birthMonth")} className={inputClass}><option value="">設定しない</option>{Array.from({ length: 12 }, (_, index) => <option key={index + 1} value={String(index + 1)}>{index + 1}月</option>)}</select></Field>
        </Card>
        <Card className="space-y-5 p-4">
          <PageIntro title="嗜好プロフィール" caption="人気や数ではなく、あなたらしさが伝わる情報です。" />
          <Field label="好きな品種"><EditableChips label="好きな品種" values={profileForm.favoriteVarietals} onChange={(values) => setProfileForm((current) => ({ ...current, favoriteVarietals: values }))} suggestions={FAVORITE_VARIETALS} limit={6} /></Field>
          <Field label="好きな産地"><EditableChips label="好きな産地" values={profileForm.favoriteRegions} onChange={(values) => setProfileForm((current) => ({ ...current, favoriteRegions: values }))} suggestions={FAVORITE_REGIONS} limit={6} /></Field>
          <Field label="好きなワインタイプ"><EditableChips label="好きなワインタイプ" values={profileForm.favoriteTypes} onChange={(values) => setProfileForm((current) => ({ ...current, favoriteTypes: values }))} suggestions={WINE_TYPE_OPTIONS} limit={5} /></Field>
          <Field label="飲み方・楽しみ方"><EditableChips label="飲み方・楽しみ方" values={profileForm.enjoymentStyles} onChange={(values) => setProfileForm((current) => ({ ...current, enjoymentStyles: values }))} suggestions={ENJOYMENT_STYLES} limit={5} /></Field>
          <Field label="ワイン歴"><select value={profileForm.wineHistory} onChange={updateProfileField("wineHistory")} className={inputClass}><option value="">設定しない</option>{WINE_HISTORY_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></Field>
        </Card>
        <ErrorMessage>{error}</ErrorMessage><Button type="submit" className="w-full">変更を保存</Button>
      </form>
    ));
  }

  if (settingsPage === "notifications") {
    const notifications = { messages: user?.notifications?.messages ?? true, announcements: user?.notifications?.announcements ?? true };
    const rows = [{ key: "messages", label: "メッセージ通知", caption: "メッセージリクエストや新着メッセージが届いたとき" }, { key: "announcements", label: "お知らせ通知", caption: "運営からのお知らせが届いたとき" }];
    return shell("通知設定", () => navigate("menu"), <><PageIntro title="受け取る通知" caption="必要な通知だけを選べます。" /><Card className="overflow-hidden">{rows.map((item) => <div key={item.key} className="flex min-h-[70px] items-center gap-3 border-t border-line px-4 py-3 first:border-t-0"><div className="min-w-0 flex-1"><p className="text-[12px] font-medium text-ink">{item.label}</p><p className="mt-1 text-[9px] leading-4 text-ink-muted">{item.caption}</p></div><Switch checked={notifications[item.key]} label={item.label} onChange={() => onUpdateNotifications({ ...notifications, [item.key]: !notifications[item.key] })} /></div>)}</Card></>);
  }

  if (settingsPage === "security") {
    const resetSecurity = () => { setSecurityForm({ email: user?.email || "", currentPassword: "", newPassword: "", confirmPassword: "" }); navigate("menu"); };
    return shell("ログイン情報", resetSecurity, <><PageIntro title="メール・パスワード変更" caption="変更の確定には現在のパスワードが必要です。" /><Card as="form" onSubmit={saveCredentials} className="space-y-4 p-4"><Field label="メールアドレス"><input type="email" autoComplete="email" value={securityForm.email} onChange={updateSecurityField("email")} className={inputClass} /></Field><div className="border-t border-line pt-4"><Field label="現在のパスワード" hint="変更を保存するために必要です"><input type="password" autoComplete="current-password" value={securityForm.currentPassword} onChange={updateSecurityField("currentPassword")} className={inputClass} /></Field></div><Field label="新しいパスワード" hint="変更する場合は8文字以上"><input type="password" autoComplete="new-password" value={securityForm.newPassword} onChange={updateSecurityField("newPassword")} placeholder="変更しない場合は空欄" className={inputClass} /></Field><Field label="新しいパスワード（確認）"><input type="password" autoComplete="new-password" value={securityForm.confirmPassword} onChange={updateSecurityField("confirmPassword")} placeholder="もう一度入力" className={inputClass} /></Field><ErrorMessage>{error}</ErrorMessage><Button type="submit" disabled={securityLoading} className="w-full">{securityLoading ? "確認しています…" : "変更を保存"}</Button></Card></>);
  }

  if (settingsPage === "connections") {
    const followerCount = (user?.followerUserIds || []).length;
    const followingCount = (user?.followingUserIds || []).length;
    const entries = (connectionsTab === "followers" ? user?.followerUserIds : user?.followingUserIds) || [];
    const people = SAMPLE_USERS.filter((person) => entries.includes(person.id));
    return shell("つながり", () => navigate(null), (
      <>
        <div role="tablist" aria-label="つながりの表示切り替え" className="mb-4 grid grid-cols-2 border-b border-line">
          <button type="button" role="tab" aria-selected={connectionsTab === "followers"} onClick={() => setConnectionsTab("followers")} className={`flex min-h-11 items-center justify-center gap-1 border-b-2 font-ui text-[11px] transition ${connectionsTab === "followers" ? "border-bordeaux text-bordeaux" : "border-transparent text-ink-muted"}`}>フォロワー<span className="opacity-70">（{followerCount}）</span></button>
          <button type="button" role="tab" aria-selected={connectionsTab === "following"} onClick={() => setConnectionsTab("following")} className={`flex min-h-11 items-center justify-center gap-1 border-b-2 font-ui text-[11px] transition ${connectionsTab === "following" ? "border-bordeaux text-bordeaux" : "border-transparent text-ink-muted"}`}>フォロー中<span className="opacity-70">（{followingCount}）</span></button>
        </div>
        {people.length ? (
          <div className="space-y-2">
            {people.map((person) => {
              const following = (user?.followingUserIds || []).includes(person.id);
              return (
                <Card key={person.id} className="flex items-center gap-3 p-3">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-bordeaux/8 font-display text-sm text-bordeaux">{person.name.slice(0, 1)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-[13px] font-semibold text-ink">{person.name}</p>
                    <p className="mt-0.5 truncate text-[9px] text-ink-muted">{person.region}</p>
                  </div>
                  <Button size="sm" variant={following ? "muted" : "secondary"} className="shrink-0 text-[10px]" onClick={() => onToggleFollow(person)}>{following ? "フォロー中" : "フォロー"}</Button>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card className="border-dashed px-4 py-8 text-center text-[9.5px] text-ink-muted">{connectionsTab === "followers" ? "まだフォロワーはいません" : "まだ誰もフォローしていません"}</Card>
        )}
      </>
    ));
  }

  if (settingsPage === "blocked-users" || settingsPage === "hidden-chats") {
    const blocked = settingsPage === "blocked-users";
    const entries = blocked ? SAMPLE_USERS.filter((person) => (user?.blockedUserIds || []).includes(person.id)) : allOpenChats.filter((chat) => (user?.hiddenOpenChatIds || []).includes(chat.id));
    return shell(blocked ? "ブロックしたユーザー" : "非表示にしたチャット", () => navigate("menu"), <><PageIntro title={blocked ? "接触しない相手" : "検索に表示しない部屋"} caption={blocked ? "会話やチャットで接触しない相手を管理します。" : "おすすめや検索結果から隠した部屋を管理します。"} /><Card className="overflow-hidden">{entries.length ? entries.map((entry) => <div key={entry.id} className="flex min-h-[58px] items-center gap-3 border-t border-line px-4 py-3 first:border-t-0"><span className="min-w-0 flex-1 truncate font-display text-[12px] text-ink">{entry.name}</span><Button size="sm" variant="secondary" onClick={() => blocked ? onUpdateSafetyLists({ blockedUserIds: (user?.blockedUserIds || []).filter((id) => id !== entry.id) }) : onUpdateSafetyLists({ hiddenOpenChatIds: (user?.hiddenOpenChatIds || []).filter((id) => id !== entry.id) })}>{blocked ? "解除" : "再表示"}</Button></div>) : <p className="px-5 py-8 text-center text-[10px] text-ink-muted">{blocked ? "ブロック中のユーザーはいません" : "非表示中のチャットはありません"}</p>}</Card>{!blocked ? <p className="mt-3 px-1 text-[9px] leading-5 text-ink-muted">チャット内では、相互フォローの相手にだけ名前が表示されます。</p> : null}</>);
  }

  if (["pricing", "terms", "privacy", "account-status"].includes(settingsPage)) {
    const info = {
      pricing: { title: "料金について", intro: "Vinèaの料金", body: <div className="space-y-3"><div className="flex justify-between"><span>乾杯・記録・探索</span><strong>無料</strong></div><div className="flex justify-between"><span>初回メッセージ</span><strong>¥480 / 通</strong></div><div className="flex justify-between border-t border-line pt-3"><span>月額プラン</span><strong className="text-bordeaux">¥1,480 / 月</strong></div><p className="text-[9px] leading-5 text-ink-muted">月額プランにはメッセージ無制限、コミュニティ参加、写真送信が含まれます。</p></div> },
      terms: { title: "ご利用規約", intro: "安心して楽しむために", body: <p className="text-[10px] leading-6 text-ink-muted">Vinèaでは、ワインを通じた穏やかな交流を大切にしています。迷惑行為、なりすまし、権利を侵害する投稿は禁止されています。公開前の正式な規約はサービス提供時にご確認いただけます。</p> },
      privacy: { title: "プライバシーポリシー", intro: "情報の取り扱い", body: <p className="text-[10px] leading-6 text-ink-muted">プロフィール、ワイン記録、利用状況は、サービス提供とおすすめの改善に利用します。公開範囲や通知は設定からいつでも見直せます。</p> },
      "account-status": { title: "退会／休会", intro: "アカウントの利用を止める", body: <div><p className="text-[10px] leading-6 text-ink-muted">休会中はプロフィールと記録を保持したまま利用を停止できます。退会すると記録やつながりを含むデータが削除されます。</p><div className="mt-4 grid gap-2"><Button variant="secondary" className="w-full">休会について確認</Button><Button variant="danger" className="w-full">退会について確認</Button></div></div> },
    }[settingsPage];
    return shell(info.title, () => navigate("menu"), <><PageIntro title={info.intro} caption="Vinèaを安心してご利用いただくためのご案内です。" /><Card className="p-5 text-[11px] text-ink">{info.body}</Card></>);
  }

  const mainActions = <button type="button" onClick={() => navigate("menu")} aria-label="プロフィール設定を開く" className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted transition hover:bg-surface-muted"><Icon name="settings" size={19} /></button>;

  const cellarOwnedCount = cellarItems.filter((item) => item.status === "owned" || item.status === "ready").length;

  if (openPostId) {
    return (
      <div className="vinea-profile-page -mt-1 pb-3">
        <style>{`header:has(+ main .vinea-profile-page) { display: none; }`}</style>
        <PostDetail
          postId={openPostId}
          currentUser={user}
          onBack={() => setOpenPostId(null)}
          onOpenProfile={() => setOpenPostId(null)}
          onEdit={onEditPost}
          onDelete={onDeletePost}
        />
      </div>
    );
  }

  return (
    <div className="vinea-profile-page -mt-1 pb-3">
      <style>{`header:has(+ main .vinea-profile-page) { display: none; }`}</style>
      <ProfileHeader title={`@${profileForm.username || "username"}`} actions={mainActions} />

      <section className="flex items-center gap-4 px-1 pb-4 pt-1">
        <Avatar image={user?.profileImage} name={displayName} />
        <div className="grid flex-1 grid-cols-3 gap-1 text-center">
          <button type="button" onClick={() => setActiveTab("posts")} className="rounded-[10px] py-1 transition active:scale-95"><strong className="block font-display text-[19px] font-semibold leading-none text-ink">{ownPosts.length}</strong><span className="mt-1.5 block text-[8.5px] tracking-[.06em] text-ink-muted">投稿</span></button>
          <button type="button" onClick={() => setActiveTab("cellar")} className="rounded-[10px] py-1 transition active:scale-95"><strong className="block font-display text-[19px] font-semibold leading-none text-ink">{cellarOwnedCount}</strong><span className="mt-1.5 block text-[8.5px] tracking-[.06em] text-ink-muted">セラー</span></button>
          <button type="button" onClick={() => { setConnectionsTab("followers"); navigate("connections"); }} className="rounded-[10px] py-1 transition active:scale-95"><strong className="block font-display text-[19px] font-semibold leading-none text-ink">{user?.followerUserIds?.length || 0}</strong><span className="mt-1.5 block text-[8.5px] tracking-[.06em] text-ink-muted">フォロワー</span></button>
        </div>
      </section>

      <section className="px-1 pb-4">
        <h2 className="font-display text-[16px] font-semibold text-ink">{profileForm.displayName}</h2>
        <p className="mt-1 text-[9.5px] text-ink-muted">{profileForm.location || "居住地未設定"} ・ {isPremium ? "月額プラン" : "無料プラン"}</p>
        {profileForm.comment ? <p className="mt-2 max-w-[280px] font-display text-[11.5px] leading-[1.6] text-ink/80">{profileForm.comment}</p> : null}
        {user?.memorableWine ? <p className="mt-1.5 text-[9.5px] text-ink-muted"><Icon name="wine" size={11} className="mr-1 inline -translate-y-px text-champagne" />思い出のワイン：{user.memorableWine}</p> : null}
      </section>

      <div className="mb-4 px-1">
        <Button variant="secondary" size="sm" onClick={() => navigate("edit-profile")} className="w-full">プロフィールを編集</Button>
      </div>

      {(joinedCommunities.length + joinedOpenChats.length > 0) && (
        <section className="mb-4 px-1">
          <h2 className="mb-2 font-display text-[12px] font-semibold text-ink">参加中のコミュニティ</h2>
          <div className="space-y-2">
            {joinedOpenChats.map((chat) => <Card key={chat.id} className="flex items-center gap-3 px-4 py-3"><span className="h-2 w-2 rounded-full bg-bordeaux" /><span className="min-w-0 flex-1 truncate font-display text-[11.5px] text-ink">{chat.name}</span><Chip className="min-h-6 px-2 text-[7.5px]">{chat.type === "official" ? "公式" : "個人枠"}</Chip></Card>)}
            {joinedCommunities.map((community) => <Card key={community.id} className="flex items-center gap-3 px-4 py-3"><span className="h-2 w-2 rounded-full bg-champagne" /><span className="min-w-0 flex-1 truncate font-display text-[11.5px] text-ink">{community.name}</span><span className="text-[8px] text-ink-muted">{community.members}人</span></Card>)}
          </div>
        </section>
      )}

      <div role="tablist" aria-label="プロフィールの表示切り替え" className="-mx-4 grid grid-cols-3 border-y border-line">
        {PROFILE_TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={activeTab === item.id}
            onClick={() => setActiveTab(item.id)}
            className={`flex min-h-11 flex-col items-center justify-center gap-1 py-2.5 font-ui text-[9px] tracking-[.05em] transition ${activeTab === item.id ? "border-b-2 border-bordeaux text-bordeaux" : "border-b-2 border-transparent text-ink-muted"}`}
          >
            <Icon name={item.icon} size={17} filled={item.id === "taste" && activeTab === item.id} />
            {item.label}
          </button>
        ))}
      </div>

      <div className="pt-4">
        {activeTab === "posts" && (
          ownPosts.length ? (
            <div className="-mx-1 grid grid-cols-3 gap-1">
              {ownPosts.map((post) => {
                const photo = post.photoUrl || post.image || post.photo;
                return (
                  <button key={post.id} type="button" onClick={() => setOpenPostId(post.id)} aria-label={post.name || "投稿を開く"} className="aspect-square overflow-hidden rounded-[10px] border border-line bg-surface-muted">
                    {photo ? <img src={photo} alt={post.name} className="h-full w-full object-cover" /> : null}
                  </button>
                );
              })}
            </div>
          ) : (
            <Card className="border-dashed px-4 py-8 text-center text-[9.5px] text-ink-muted">まだ投稿がありません</Card>
          )
        )}

        {activeTab === "cellar" && (
          <Cellar records={records} cellarItems={cellarItems} onAddWine={onAddWine} onDrink={onDrink} />
        )}

        {activeTab === "taste" && (
          <div className="space-y-5">
            <section><h2 className="mb-2.5 font-display text-[13px] font-semibold text-ink">あなたの香りの傾向</h2>{tagCount.length ? <div className="flex flex-wrap gap-2">{tagCount.map(([tag, count]) => <Chip key={tag} active={count > 1} className={count > 1 ? "border-bordeaux/35 bg-bordeaux/5 text-bordeaux" : ""}>{tag}<span className="ml-1 opacity-55">{count}</span></Chip>)}</div> : <Card className="border-dashed px-4 py-5 text-center text-[9.5px] text-ink-muted">記録が増えると、好みの香りが見えてきます</Card>}</section>
            <div className="profile-taste-embed -mx-4">
              <style>{`.profile-taste-embed .vinea-taste-page > header { display: none; } .profile-taste-embed .vinea-taste-page { margin-top: 0; }`}</style>
              <TasteProfile />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Profile;
