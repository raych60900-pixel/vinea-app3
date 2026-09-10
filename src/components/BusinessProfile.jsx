import { useEffect, useMemo, useState } from "react";
import { auth, db } from "../firebase";
import { signOut } from "firebase/auth";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { BUSINESS_CATEGORIES, BUSINESS_POST_TYPES, PROMO_WARNING_KEYWORDS, FAVORITE_VARIETALS, FAVORITE_REGIONS, WINE_TYPE_OPTIONS } from "../data/constants.js";
import { createBusinessPost, deleteBusinessPost } from "../services/businessPosts.js";
import { EditableChips } from "./post/EditableChips.jsx";
import { Button, Card, Chip, Icon } from "./ui/index.js";

const BUSINESS_TABS = [
  { id: "info", label: "事業者情報", icon: "star" },
  { id: "posts", label: "投稿", icon: "grid" },
  { id: "events", label: "開催予定", icon: "calendar" },
];

const inputClass = "w-full rounded-[10px] border border-line bg-surface px-3.5 py-3 text-[13px] text-ink outline-none transition placeholder:text-ink-muted/60 focus:border-bordeaux/50 focus:ring-2 focus:ring-bordeaux/10";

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

function ProfileHeader({ title, actions }) {
  return (
    <header className="-mx-4 -mt-4 mb-4 flex min-h-[58px] items-center gap-2 border-b border-line/70 bg-canvas/95 px-3 backdrop-blur-md">
      <h1 className="min-w-0 flex-1 truncate font-display text-[23px] font-semibold tracking-[.035em] text-bordeaux">{title}</h1>
      {actions}
    </header>
  );
}

function VerificationNote({ status }) {
  if (status === "verified") {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] text-champagne">
        <Icon name="check" size={12} />認証済み事業者
      </span>
    );
  }
  if (status === "rejected") {
    return <span className="text-[10px] text-red-700">審査が完了しませんでした。事業者情報を見直してください。</span>;
  }
  return <span className="text-[10px] text-ink-muted">審査中（数日かかる場合があります）</span>;
}

function formatDateTime(startAt) {
  const date = startAt?.toDate ? startAt.toDate() : null;
  if (!date) return "日程未定";
  return `${date.getMonth() + 1}月${date.getDate()}日 ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export default function BusinessProfile({
  user = {},
  onUpdateBusinessProfile = async () => false,
  onOpenEvent = () => {},
  onOpenEventForm = () => {},
  onToast = () => {},
  onLogout = () => {},
}) {
  const [activeTab, setActiveTab] = useState("info");
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [posts, setPosts] = useState([]);
  const [events, setEvents] = useState([]);
  const [postFormOpen, setPostFormOpen] = useState(false);
  const [postForm, setPostForm] = useState({ type: BUSINESS_POST_TYPES[0].value, title: "", body: "" });
  const [businessForm, setBusinessForm] = useState({
    businessName: user?.businessName || "",
    businessCategory: user?.businessCategory || "",
    businessLocation: user?.businessLocation || "",
    businessArea: user?.businessArea || "",
    businessWebsite: user?.businessWebsite || "",
    businessDescription: user?.businessDescription || "",
    businessHours: user?.businessHours || "",
    handledVarietals: user?.handledVarietals || [],
    handledRegions: user?.handledRegions || [],
    handledWineTypes: user?.handledWineTypes || [],
  });

  useEffect(() => {
    if (!user?.id) { setPosts([]); return; }
    const q = query(collection(db, "businessPosts"), where("businessId", "==", user.id));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((item) => ({ ...item.data(), id: item.id }));
        items.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        setPosts(items);
      },
      (error) => console.error("事業者投稿の読み込みに失敗しました:", error)
    );
    return unsubscribe;
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id) { setEvents([]); return; }
    const q = query(collection(db, "events"), where("hostId", "==", user.id));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((item) => ({ ...item.data(), id: item.id })).filter((event) => event.status !== "cancelled");
        items.sort((a, b) => (a.startAt?.toMillis?.() || 0) - (b.startAt?.toMillis?.() || 0));
        setEvents(items);
      },
      (error) => console.error("開催予定イベントの読み込みに失敗しました:", error)
    );
    return unsubscribe;
  }, [user?.id]);

  const postTypeLabel = useMemo(() => {
    const map = {};
    BUSINESS_POST_TYPES.forEach((item) => { map[item.value] = item.label; });
    return map;
  }, []);

  const updateBusinessField = (key) => (event) => { setBusinessForm((current) => ({ ...current, [key]: event.target.value })); setError(""); };

  const resetBusinessForm = () => {
    setBusinessForm({
      businessName: user?.businessName || "",
      businessCategory: user?.businessCategory || "",
      businessLocation: user?.businessLocation || "",
      businessArea: user?.businessArea || "",
      businessWebsite: user?.businessWebsite || "",
      businessDescription: user?.businessDescription || "",
      businessHours: user?.businessHours || "",
      handledVarietals: user?.handledVarietals || [],
      handledRegions: user?.handledRegions || [],
      handledWineTypes: user?.handledWineTypes || [],
    });
    setEditing(false);
    setError("");
  };

  const saveBusinessForm = async (event) => {
    event.preventDefault();
    const name = businessForm.businessName.trim();
    if (name.length < 2) return setError("事業者名は2文字以上で入力してください。");
    if (!businessForm.businessLocation.trim()) return setError("所在地を入力してください。");
    const ok = await onUpdateBusinessProfile({
      ...businessForm,
      businessName: name,
      businessLocation: businessForm.businessLocation.trim(),
      businessArea: businessForm.businessArea.trim(),
      businessWebsite: businessForm.businessWebsite.trim(),
      businessDescription: businessForm.businessDescription.trim(),
      businessHours: businessForm.businessHours.trim(),
      displayName: name,
    });
    if (!ok) return setError("保存できませんでした。");
    onToast("事業者情報を保存しました");
    setEditing(false);
  };

  const submitPost = async (event) => {
    event.preventDefault();
    const title = postForm.title.trim();
    const body = postForm.body.trim();
    if (title.length < 2) return setError("タイトルは2文字以上で入力してください。");
    if (!body) return setError("本文を入力してください。");
    try {
      await createBusinessPost({ business: user, type: postForm.type, title, body });
      const hasPromoTone = PROMO_WARNING_KEYWORDS.some((word) => `${title} ${body}`.toLowerCase().includes(word.toLowerCase()));
      onToast(hasPromoTone
        ? "投稿しました。販促表現よりワインや生産者の物語を中心にすると、Vinèaの雰囲気に合います"
        : "投稿しました");
      setPostForm({ type: BUSINESS_POST_TYPES[0].value, title: "", body: "" });
      setPostFormOpen(false);
      setError("");
    } catch (err) {
      console.error("事業者投稿の作成に失敗しました:", err);
      setError("投稿できませんでした。");
    }
  };

  const removePost = async (post) => {
    try {
      await deleteBusinessPost(post.id);
      onToast("投稿を削除しました");
    } catch (err) {
      console.error("事業者投稿の削除に失敗しました:", err);
      onToast("削除できませんでした");
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      onLogout();
    } catch (err) {
      console.error("ログアウトエラー:", err);
      onToast("ログアウトに失敗しました");
    }
  };

  const mainActions = (
    <button type="button" onClick={handleLogout} aria-label="ログアウト" className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted transition hover:bg-surface-muted">
      <Icon name="settings" size={19} />
    </button>
  );

  if (editing) {
    return (
      <div className="vinea-business-page -mt-1 pb-3">
        <style>{`header:has(+ main .vinea-business-page) { display: none; }`}</style>
        <ProfileHeader title="事業者情報を編集" />
        <form onSubmit={saveBusinessForm} className="space-y-4">
          <Card className="space-y-4 p-4">
            <Field label="事業者名"><input value={businessForm.businessName} onChange={updateBusinessField("businessName")} maxLength={40} className={inputClass} /></Field>
            <Field label="業種"><select value={businessForm.businessCategory} onChange={updateBusinessField("businessCategory")} className={inputClass}><option value="">選択してください</option>{BUSINESS_CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}</select></Field>
            <Field label="所在地"><input value={businessForm.businessLocation} onChange={updateBusinessField("businessLocation")} maxLength={60} className={inputClass} /></Field>
            <Field label="店舗エリア" hint="発見画面での絞り込みに使われます"><input value={businessForm.businessArea} onChange={updateBusinessField("businessArea")} maxLength={30} placeholder="例：東京・清澄白河" className={inputClass} /></Field>
            <Field label="公式サイト"><input type="url" value={businessForm.businessWebsite} onChange={updateBusinessField("businessWebsite")} placeholder="https://" className={inputClass} /></Field>
            <Field label="紹介・事業者情報"><textarea value={businessForm.businessDescription} onChange={updateBusinessField("businessDescription")} maxLength={300} rows={4} className={`${inputClass} resize-none`} /></Field>
            <Field label="営業情報" hint="営業時間・定休日など"><textarea value={businessForm.businessHours} onChange={updateBusinessField("businessHours")} maxLength={140} rows={2} className={`${inputClass} resize-none`} /></Field>
          </Card>
          <Card className="space-y-5 p-4">
            <Field label="取扱・得意な品種"><EditableChips label="品種" values={businessForm.handledVarietals} onChange={(values) => setBusinessForm((current) => ({ ...current, handledVarietals: values }))} suggestions={FAVORITE_VARIETALS} limit={8} /></Field>
            <Field label="得意な産地"><EditableChips label="産地" values={businessForm.handledRegions} onChange={(values) => setBusinessForm((current) => ({ ...current, handledRegions: values }))} suggestions={FAVORITE_REGIONS} limit={8} /></Field>
            <Field label="取扱ワインタイプ"><EditableChips label="タイプ" values={businessForm.handledWineTypes} onChange={(values) => setBusinessForm((current) => ({ ...current, handledWineTypes: values }))} suggestions={WINE_TYPE_OPTIONS} limit={5} /></Field>
          </Card>
          <ErrorMessage>{error}</ErrorMessage>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" className="flex-1" onClick={resetBusinessForm}>キャンセル</Button>
            <Button type="submit" className="flex-[1.4]">変更を保存</Button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="vinea-business-page -mt-1 pb-3">
      <style>{`header:has(+ main .vinea-business-page) { display: none; }`}</style>
      <ProfileHeader title={user?.businessName || "事業者プロフィール"} actions={mainActions} />

      <section className="px-1 pb-4">
        <p className="text-[9.5px] text-ink-muted">{user?.businessCategory || "業種未設定"}{user?.businessLocation ? ` ・ ${user.businessLocation}` : ""}</p>
        <div className="mt-1.5"><VerificationNote status={user?.verificationStatus || "unverified"} /></div>
        {user?.businessDescription ? <p className="mt-2 max-w-[320px] font-display text-[11.5px] leading-[1.7] text-ink/80">{user.businessDescription}</p> : null}
        {user?.businessWebsite ? <a href={user.businessWebsite} target="_blank" rel="noreferrer" className="mt-1.5 inline-block text-[9.5px] text-bordeaux underline-offset-2 hover:underline">{user.businessWebsite}</a> : null}
      </section>

      <div className="mb-4 px-1">
        <Button variant="secondary" size="sm" onClick={() => setEditing(true)} className="w-full">事業者情報を編集</Button>
      </div>

      <div role="tablist" aria-label="事業者プロフィールの表示切り替え" className="-mx-4 grid grid-cols-3 border-y border-line">
        {BUSINESS_TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={activeTab === item.id}
            onClick={() => setActiveTab(item.id)}
            className={`flex min-h-11 flex-col items-center justify-center gap-1 py-2.5 font-ui text-[9px] tracking-[.05em] transition ${activeTab === item.id ? "border-b-2 border-bordeaux text-bordeaux" : "border-b-2 border-transparent text-ink-muted"}`}
          >
            <Icon name={item.icon} size={17} />
            {item.label}
          </button>
        ))}
      </div>

      <div className="pt-4">
        {activeTab === "info" && (
          <div className="space-y-4 px-1">
            {["handledVarietals", "handledRegions", "handledWineTypes"].map((key) => {
              const labels = { handledVarietals: "取扱・得意な品種", handledRegions: "得意な産地", handledWineTypes: "取扱ワインタイプ" };
              const items = user?.[key] || [];
              return (
                <section key={key}>
                  <h2 className="mb-2 font-display text-[12px] font-semibold text-ink">{labels[key]}</h2>
                  {items.length ? <div className="flex flex-wrap gap-1.5">{items.map((tag) => <Chip key={tag}>{tag}</Chip>)}</div> : <p className="text-[9.5px] text-ink-muted">未設定</p>}
                </section>
              );
            })}
            {user?.businessHours ? (
              <section>
                <h2 className="mb-2 font-display text-[12px] font-semibold text-ink">営業情報</h2>
                <p className="text-[10.5px] leading-[1.8] text-ink-muted">{user.businessHours}</p>
              </section>
            ) : null}
          </div>
        )}

        {activeTab === "posts" && (
          <div className="space-y-3 px-1">
            {!postFormOpen ? (
              <Button size="sm" onClick={() => setPostFormOpen(true)} className="w-full"><Icon name="plus" size={15} />投稿を作る</Button>
            ) : (
              <Card as="form" onSubmit={submitPost} className="space-y-3 p-4">
                <Field label="カテゴリ"><select value={postForm.type} onChange={(event) => setPostForm((current) => ({ ...current, type: event.target.value }))} className={inputClass}>{BUSINESS_POST_TYPES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></Field>
                <Field label="タイトル"><input value={postForm.title} onChange={(event) => setPostForm((current) => ({ ...current, title: event.target.value }))} maxLength={50} className={inputClass} /></Field>
                <Field label="本文" hint="ワインや生産者、産地の物語を中心に書きましょう"><textarea value={postForm.body} onChange={(event) => setPostForm((current) => ({ ...current, body: event.target.value }))} maxLength={800} rows={5} className={`${inputClass} resize-none`} /></Field>
                <ErrorMessage>{error}</ErrorMessage>
                <div className="flex gap-2">
                  <Button type="button" variant="secondary" className="flex-1" onClick={() => { setPostFormOpen(false); setError(""); }}>キャンセル</Button>
                  <Button type="submit" className="flex-[1.4]">投稿する</Button>
                </div>
              </Card>
            )}

            {posts.length ? posts.map((post) => (
              <Card key={post.id} className="p-4">
                <span className="text-[9px] font-medium uppercase tracking-[.1em] text-champagne">{postTypeLabel[post.type] || "投稿"}</span>
                <h3 className="mt-1.5 font-display text-[14px] font-semibold text-ink">{post.title}</h3>
                <p className="mt-2 whitespace-pre-line text-[11px] leading-[1.8] text-ink-muted">{post.body}</p>
                <button type="button" onClick={() => removePost(post)} className="mt-2 text-[9px] text-bordeaux">削除する</button>
              </Card>
            )) : (
              <Card className="border-dashed px-4 py-8 text-center text-[9.5px] text-ink-muted">まだ投稿がありません</Card>
            )}
          </div>
        )}

        {activeTab === "events" && (
          <div className="space-y-2 px-1">
            <Button
              size="sm"
              variant="secondary"
              className="w-full"
              onClick={() => {
                if (user?.verificationStatus !== "verified") return onToast("認証が完了するまでワイン会を作成できません");
                onOpenEventForm();
              }}
            >
              <Icon name="plus" size={15} />ワイン会を作る
            </Button>
            {events.length ? events.map((event) => (
              <button key={event.id} type="button" onClick={() => onOpenEvent(event.id)} className="block w-full rounded-card border border-line bg-surface px-4 py-3.5 text-left shadow-card transition hover:border-bordeaux/25">
                <h3 className="font-display text-[13px] font-semibold text-ink">{event.title}</h3>
                <p className="mt-1 text-[10px] text-ink-muted">{formatDateTime(event.startAt)} ・ {event.area}</p>
                <p className="mt-1 text-[9px] text-ink-muted">{(event.participantIds || []).length}人参加中{event.capacity ? ` / 定員${event.capacity}人` : ""}</p>
              </button>
            )) : (
              <Card className="border-dashed px-4 py-8 text-center text-[9.5px] text-ink-muted">まだ開催予定のワイン会はありません</Card>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
