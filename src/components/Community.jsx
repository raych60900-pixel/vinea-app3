import React, { useMemo, useState } from "react";
import { OPEN_CHATS, SAMPLE_USERS, WINE_EVENTS } from "../data/constants";
import { Button, Icon, Modal } from "./ui/index.js";
import { SectionTitle } from "./ui";

const inputClass = "mt-1.5 w-full rounded-control border border-line bg-surface px-3.5 py-3 text-[13px] text-ink outline-none placeholder:text-ink-muted/65 focus:border-bordeaux";

function Eyebrow({ children, tone = "muted" }) {
  return <p className={`m-0 text-[9px] font-medium uppercase tracking-[.18em] ${tone === "gold" ? "text-champagne" : "text-ink-muted"}`}>{children}</p>;
}

function CloseButton({ label, onClick }) {
  return <button type="button" aria-label={label} onClick={onClick} className="tap-target -mr-3 -mt-3 inline-flex items-center justify-center text-ink-muted transition hover:text-bordeaux"><Icon name="close" size={18} /></button>;
}

function Community({
  isPremium,
  isSafetyRestricted,
  joinedOpenChatIds = [],
  createdOpenChats = [],
  hiddenOpenChatIds = [],
  blockedUserIds = [],
  followingUserIds = [],
  followerUserIds = [],
  onJoin,
  onCreate,
  onHide,
  onBlockUser,
  onUpgrade,
  onToast,
}) {
  const [query, setQuery] = useState("");
  const [accessChat, setAccessChat] = useState(null);
  const [password, setPassword] = useState("");
  const [accessError, setAccessError] = useState("");
  const [inviteChat, setInviteChat] = useState(null);
  const [inviteeId, setInviteeId] = useState("");
  const [expandedChatId, setExpandedChatId] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createError, setCreateError] = useState("");
  const [createForm, setCreateForm] = useState({ name: "", desc: "", tags: "", access: "knock", password: "" });

  const visibleChats = useMemo(() => {
    const word = query.trim().toLowerCase();
    return [...OPEN_CHATS, ...createdOpenChats]
      .filter((chat) => !hiddenOpenChatIds.includes(chat.id))
      .filter((chat) => !word || [chat.name, chat.desc, ...chat.tags].some((value) => value.toLowerCase().includes(word)));
  }, [createdOpenChats, hiddenOpenChatIds, query]);

  const recommendedChats = visibleChats.filter((chat) => chat.recommended);

  const tryJoin = (chat) => {
    if (isSafetyRestricted) return onToast("安全上の制限によりチャットを利用できません");
    if (chat.type === "personal" && !isPremium) return onToast("個人枠チャットは月額プランで利用できます");
    if (chat.members >= 10) return onToast("このチャットは定員に達しています");
    if (chat.type === "official") return onJoin(chat);
    setAccessError("");
    setPassword("");
    setAccessChat(chat);
  };

  const submitAccess = () => {
    if (accessChat.access === "password") {
      if (password !== accessChat.password) return setAccessError("パスワードが違います。");
      onJoin(accessChat);
      setAccessChat(null);
      return;
    }
    onToast(`「${accessChat.name}」へKnockを送りました`);
    setAccessChat(null);
  };

  const sendInvite = () => {
    const invitee = SAMPLE_USERS.find((person) => person.id === inviteeId);
    if (!invitee) return;
    onToast(`${invitee.name}さんへ乾杯メッセージで招待を送りました`);
    setInviteChat(null);
    setInviteeId("");
  };

  const openCreate = () => {
    if (isSafetyRestricted) return onToast("安全上の制限によりチャットを作成できません");
    if (!isPremium) return onToast("個人枠チャットの作成には月額プランが必要です");
    setCreateError("");
    setCreateOpen(true);
  };

  const createChat = async (event) => {
    event.preventDefault();
    const name = createForm.name.trim();
    const desc = createForm.desc.trim();
    const tags = createForm.tags.split(/[、,\s]+/).map((tag) => tag.trim().replace(/^#/, "")).filter(Boolean).slice(0, 4);
    if (name.length < 2) return setCreateError("チャット名は2文字以上で入力してください。");
    if (!desc) return setCreateError("チャットの説明を入力してください。");
    if (!tags.length) return setCreateError("検索用のタグを1つ以上入力してください。");
    if (createForm.access === "password" && createForm.password.length < 4) return setCreateError("パスワードは4文字以上で設定してください。");
    const chat = { id: `custom-${Date.now()}`, name, desc, tags, type: "personal", access: createForm.access, password: createForm.access === "password" ? createForm.password : "", members: 1, recommended: false, participants: [] };
    if (!(await onCreate(chat))) return setCreateError("チャットを作成できませんでした。");
    setCreateForm({ name: "", desc: "", tags: "", access: "knock", password: "" });
    setCreateOpen(false);
  };

  const renderChat = (chat) => {
    const joined = joinedOpenChatIds.includes(chat.id);
    const personalLocked = chat.type === "personal" && !isPremium;
    const full = chat.members >= 10;
    const canTalk = chat.members >= 3;
    const expanded = expandedChatId === chat.id;
    const category = chat.type === "official" ? "公式・無料" : chat.access === "password" ? "個人枠・パスワード" : "個人枠・Knock承認";
    return (
      <article key={chat.id} className={`mb-3 animate-vinea-card rounded-card border border-line bg-surface px-4 py-4 shadow-card transition ${personalLocked ? "opacity-65" : "hover:border-bordeaux/25"}`}>
        <div className="flex items-start justify-between gap-3"><div className="min-w-0"><Eyebrow tone={chat.type === "official" ? "gold" : "muted"}>{category}</Eyebrow><h3 className="mt-1.5 font-display text-[16px] font-semibold leading-[1.45] tracking-[.02em] text-ink">{chat.name}</h3></div><span className={`mt-0.5 inline-flex shrink-0 items-center gap-1 text-[10px] ${full ? "text-bordeaux" : "text-ink-muted"}`}><Icon name="users" size={14} />{chat.members}/10</span></div>
        <p className="my-2.5 text-[11px] leading-[1.8] text-ink-muted">{chat.desc}</p>
        <div className="mb-3 flex flex-wrap gap-1.5">{chat.tags.map((tag) => <span key={tag} className="rounded-pill border border-line bg-canvas px-2.5 py-1 text-[9px] text-ink-muted">#{tag}</span>)}</div>
        {!canTalk && <p className="mb-3 flex items-center gap-1.5 text-[10px] text-champagne"><Icon name="users" size={13} />3人になると会話を開始できます</p>}
        <div className="flex gap-2"><Button disabled={joined || full} variant={joined ? "muted" : "secondary"} size="sm" onClick={() => tryJoin(chat)} className="min-w-0 flex-1 text-[11px]">{joined ? <><Icon name="check" size={14} />参加中</> : full ? "満員" : personalLocked ? "プラン加入で参加" : "参加する"}</Button><Button variant="ghost" size="sm" onClick={() => onHide(chat)} className="border border-line px-3 text-[10px] text-ink-muted">非表示</Button></div>
        {joined && chat.type === "personal" && <div className="mt-2 grid grid-cols-[1fr_auto] gap-2 border-t border-line pt-3"><Button variant="secondary" size="sm" onClick={() => setInviteChat(chat)} className="px-2 text-[10px]"><Icon name="wine" size={15} />乾杯メッセージで招待</Button><Button variant="ghost" size="sm" aria-expanded={expanded} onClick={() => setExpandedChatId(expanded ? null : chat.id)} className="border border-line px-3 text-[10px] text-ink-muted">参加者・安全</Button></div>}
        {expanded && <div className="mt-3 border-t border-line pt-3"><p className="mb-2 text-[9px] leading-[1.6] text-ink-muted">相互フォローの相手だけ名前が表示されます</p>{chat.participants.map((person) => { const mutual = followingUserIds.includes(person.id) && followerUserIds.includes(person.id); const visibleName = mutual ? person.name : "Vinèaメンバー"; const blocked = blockedUserIds.includes(person.id); return <div key={person.id} className="flex min-h-11 items-center justify-between border-b border-line/70 last:border-0"><span className={`text-[11px] ${mutual ? "text-ink" : "text-ink-muted"}`}>{visibleName}</span>{mutual && <button type="button" disabled={blocked} onClick={() => onBlockUser(person)} className="min-h-11 px-2 text-[10px] text-bordeaux transition disabled:text-ink-muted">{blocked ? "ブロック済み" : "ブロック"}</button>}</div>; })}</div>}
      </article>
    );
  };

  return (
    <div className="-mx-1 animate-vinea-enter pb-3 text-ink">
      <SectionTitle jp="集う" sub="少人数で、ワインの余韻を語る場所" />
      <section aria-labelledby="event-title" className="mb-6"><div className="mb-2.5 flex items-end justify-between border-b border-line pb-2"><Eyebrow tone="gold"><span id="event-title">オフ会・試飲会</span></Eyebrow><span className="font-brand text-[13px] italic text-ink-muted">Wine gatherings</span></div><div className="space-y-2.5">{WINE_EVENTS.map((event) => <article key={event.id} className="relative overflow-hidden rounded-card border border-bordeaux/20 bg-surface px-4 py-4 shadow-card"><span className="absolute inset-y-0 left-0 w-1 bg-bordeaux" /><div className="flex items-center justify-between pl-1 text-[10px]"><span className="font-medium tracking-[.12em] text-bordeaux">{event.kind}</span><time className="text-champagne">{event.date}</time></div><h3 className="mt-2 pl-1 font-display text-[16px] font-semibold tracking-[.02em] text-ink">{event.title}</h3><p className="mt-1.5 flex items-center gap-1.5 pl-1 text-[10px] text-ink-muted"><Icon name="location" size={13} />{event.place}<span className="text-line">/</span>定員{event.capacity}人</p></article>)}</div></section>
      {isSafetyRestricted && <div role="alert" className="mb-4 rounded-card border border-bordeaux/25 bg-bordeaux/5 px-4 py-3 text-[11px] leading-[1.75] text-bordeaux"><span className="mb-1 flex items-center gap-2 font-medium"><Icon name="error" size={16} />コミュニティ機能を停止中</span>5人以上からブロックされたため無料プランへ切り替わり、メッセージとチャット機能が停止されています。</div>}
      {!isPremium && !isSafetyRestricted && <div className="mb-4 rounded-card border border-champagne/45 bg-champagne/5 p-4"><p className="mb-3 text-[11px] leading-[1.7] text-ink">公式チャットは無料。個人枠は月額プランで参加できます。</p><Button onClick={onUpgrade} size="sm" className="w-full">月額プランを見る</Button></div>}
      <section aria-label="チャットを探す" className="mb-5"><div className="mb-2 flex items-center justify-between gap-3"><p className="text-[9px] text-ink-muted">ワード検索（参加者の名前は検索対象外）</p><Button onClick={openCreate} variant="secondary" size="sm" className="shrink-0 px-3 text-[10px]"><Icon name="plus" size={15} />チャットを作る</Button></div><label className="relative block"><span className="sr-only">ワード検索（参加者の名前は検索対象外）</span><Icon name="search" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" /><input aria-label="ワード検索（参加者の名前は検索対象外）" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="香り・地域・テーマで検索" className="h-12 w-full rounded-control border border-line bg-surface pl-11 pr-4 text-[12px] text-ink outline-none placeholder:text-ink-muted/65 focus:border-bordeaux" /></label></section>
      {!query && recommendedChats.length > 0 && <section aria-labelledby="recommended-title" className="mb-5"><div className="mb-2.5 flex items-center gap-2 border-b border-line pb-2"><Icon name="star" size={14} className="text-champagne" /><Eyebrow><span id="recommended-title">おすすめチャット</span></Eyebrow></div>{recommendedChats.slice(0, 2).map(renderChat)}</section>}
      <section aria-labelledby="chat-list-title"><div className="mb-2.5 border-b border-line pb-2"><Eyebrow><span id="chat-list-title">{query ? "検索結果" : "すべてのチャット"}</span></Eyebrow></div>{visibleChats.length ? visibleChats.map(renderChat) : <div className="rounded-card border border-dashed border-line bg-surface px-5 py-8 text-center"><Icon name="search" size={22} className="mx-auto mb-2 text-ink-muted" /><p className="text-[11px] text-ink-muted">該当するチャットはありません</p></div>}</section>
      <Modal open={Boolean(accessChat)} onClose={() => setAccessChat(null)} labelledBy="access-chat-title">{accessChat && <><div className="flex items-start justify-between gap-3"><div><Eyebrow>{accessChat.access === "password" ? "Invitation only" : "Approval required"}</Eyebrow><h3 id="access-chat-title" className="mt-1.5 font-display text-[18px] font-semibold text-bordeaux">{accessChat.name}</h3></div><CloseButton label="参加画面を閉じる" onClick={() => setAccessChat(null)} /></div>{accessChat.access === "password" ? <><p className="mt-3 text-[11px] leading-[1.8] text-ink-muted">乾杯メッセージで届いたパスワードを入力してください。</p><input aria-label="参加パスワード" type="password" value={password} onChange={(event) => { setPassword(event.target.value); setAccessError(""); }} placeholder="パスワード" className={inputClass} />{accessError && <p role="alert" className="mt-2 text-[10px] text-bordeaux">{accessError}</p>}</> : <p className="mt-3 text-[11px] leading-[1.8] text-ink-muted">参加希望をKnockで送ります。承認されると参加できます。</p>}<Button onClick={submitAccess} className="mt-5 w-full">{accessChat.access === "password" ? "参加する" : "Knockを送る"}</Button></>}</Modal>
      <Modal open={Boolean(inviteChat)} onClose={() => setInviteChat(null)} labelledBy="invite-chat-title">{inviteChat && <><div className="flex items-start justify-between"><div><Eyebrow tone="gold">Toast invitation</Eyebrow><h3 id="invite-chat-title" className="mt-1.5 font-display text-[18px] font-semibold text-bordeaux">乾杯メッセージで招待</h3></div><CloseButton label="招待画面を閉じる" onClick={() => setInviteChat(null)} /></div><p className="mt-3 text-[11px] leading-[1.8] text-ink-muted">招待情報を乾杯メッセージに添えて送ります。</p><label className="mt-3 block text-[10px] text-ink-muted">招待する相手<select aria-label="招待する相手" value={inviteeId} onChange={(event) => setInviteeId(event.target.value)} className={inputClass}><option value="">相手を選ぶ</option>{SAMPLE_USERS.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label><div className="mt-3 rounded-control border border-line bg-canvas p-3 text-[10px] leading-[1.7] text-ink-muted">「{inviteChat.name}」への招待{inviteChat.access === "password" ? `・パスワード: ${inviteChat.password}` : "・Knock承認制"}</div><Button disabled={!inviteeId} onClick={sendInvite} className="mt-5 w-full"><Icon name="wine" size={17} />乾杯メッセージを送る</Button></>}</Modal>
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} labelledBy="create-chat-title" className="max-h-[88%]"><form onSubmit={createChat}><div className="flex items-start justify-between"><div><Eyebrow>Private open chat</Eyebrow><h3 id="create-chat-title" className="mt-1.5 font-display text-[18px] font-semibold text-bordeaux">個人枠チャットを作る</h3></div><CloseButton label="作成画面を閉じる" onClick={() => setCreateOpen(false)} /></div><p className="mt-2 text-[10px] leading-[1.7] text-ink-muted">定員10人。3人集まると会話を開始できます。</p><div className="mt-4 space-y-3.5"><label className="block text-[10px] font-medium text-ink">チャット名<input aria-label="チャット名" value={createForm.name} onChange={(event) => { setCreateForm((current) => ({ ...current, name: event.target.value })); setCreateError(""); }} maxLength={30} placeholder="例：ピノ・ノワールの夜" className={inputClass} /></label><label className="block text-[10px] font-medium text-ink">説明<textarea aria-label="説明" value={createForm.desc} onChange={(event) => { setCreateForm((current) => ({ ...current, desc: event.target.value })); setCreateError(""); }} maxLength={100} rows={3} placeholder="話したいテーマを説明してください" className={`${inputClass} resize-none`} /></label><label className="block text-[10px] font-medium text-ink">検索タグ<input aria-label="検索タグ" value={createForm.tags} onChange={(event) => { setCreateForm((current) => ({ ...current, tags: event.target.value })); setCreateError(""); }} placeholder="例：ピノノワール、ブルゴーニュ" className={inputClass} /><span className="mt-1 block text-[9px] font-normal text-ink-muted">カンマ区切り・4つまで</span></label><label className="block text-[10px] font-medium text-ink">参加方法<select aria-label="参加方法" value={createForm.access} onChange={(event) => { setCreateForm((current) => ({ ...current, access: event.target.value })); setCreateError(""); }} className={inputClass}><option value="knock">Knock承認制</option><option value="password">パスワード制</option></select></label>{createForm.access === "password" && <label className="block text-[10px] font-medium text-ink">招待パスワード<input aria-label="招待パスワード" type="password" value={createForm.password} onChange={(event) => { setCreateForm((current) => ({ ...current, password: event.target.value })); setCreateError(""); }} minLength={4} placeholder="4文字以上" className={inputClass} /></label>}</div>{createError && <p role="alert" className="mt-3 text-[10px] leading-[1.6] text-bordeaux">{createError}</p>}<div className="mt-5 flex gap-2"><Button type="button" variant="ghost" onClick={() => setCreateOpen(false)} className="flex-1 border border-line">キャンセル</Button><Button type="submit" className="flex-[1.4]">作成する</Button></div></form></Modal>
    </div>
  );
}

export default Community;
