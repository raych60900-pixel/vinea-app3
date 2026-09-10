import React, { useEffect, useMemo, useState } from "react";
import { db } from "../firebase";
import { collection, query, where, onSnapshot, doc, getDoc } from "firebase/firestore";
import { Button, Icon, Modal, Chip, SearchField, Card } from "./ui/index.js";
import { SectionTitle } from "./ui";
import { EditableChips } from "./post/EditableChips.jsx";
import { GROUP_THEME_TAGS, OFFICIAL_COMMUNITIES } from "../data/constants.js";
import { groupMatchScore } from "../utils/matching.js";
import {
  GROUP_MEMBER_LIMIT_OPTIONS,
  createGroup,
  ensureOfficialCommunities,
  joinOfficialGroup,
  requestToJoinGroup,
  cancelJoinRequest,
  respondToGroupInvite,
} from "../services/groups.js";
import EventsPanel from "./events/EventsPanel.jsx";

const inputClass = "mt-1.5 w-full rounded-control border border-line bg-surface px-3.5 py-3 text-[13px] text-ink outline-none placeholder:text-ink-muted/65 focus:border-bordeaux";
const normalize = (value) => String(value || "").normalize("NFKC").toLowerCase().trim();
const KIND_LABEL = { invite: "招待制グループ", request: "参加申請制グループ", official: "公式・誰でも参加可" };
const QUICK_THEMES = ["初心者歓迎", "ナチュール", "ワインバー巡り", "産地研究", "泡好き", "1万円以下のワイン"];

function Eyebrow({ children, tone = "muted" }) {
  return <p className={`m-0 text-[9px] font-medium uppercase tracking-[.18em] ${tone === "gold" ? "text-champagne" : "text-ink-muted"}`}>{children}</p>;
}

function CloseButton({ label, onClick }) {
  return <button type="button" aria-label={label} onClick={onClick} className="tap-target -mr-3 -mt-3 inline-flex items-center justify-center text-ink-muted transition hover:text-bordeaux"><Icon name="close" size={18} /></button>;
}

function ThemeChips({ theme = [] }) {
  if (!theme.length) return null;
  return (
    <div className="mb-3 flex flex-wrap gap-1.5">
      {theme.map((tag) => <span key={tag} className="rounded-pill border border-line bg-canvas px-2.5 py-1 text-[9px] text-ink-muted">#{tag}</span>)}
    </div>
  );
}

function Community({ currentUser, isSafetyRestricted = false, onOpenGroup = () => {}, onOpenEvent = () => {}, onOpenEventForm = () => {}, onToast = () => {} }) {
  const [communityMode, setCommunityMode] = useState("groups");
  const [view, setView] = useState("mine");
  const [publicGroups, setPublicGroups] = useState([]);
  const [myMemberGroups, setMyMemberGroups] = useState([]);
  const [invitedGroupProfiles, setInvitedGroupProfiles] = useState({});
  const [myRequests, setMyRequests] = useState([]);
  const [myInvites, setMyInvites] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [themeFilters, setThemeFilters] = useState([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [createError, setCreateError] = useState("");
  const [createForm, setCreateForm] = useState({ name: "", description: "", theme: [], kind: "request", memberLimit: "8" });
  const [applyGroup, setApplyGroup] = useState(null);
  const [applyMessage, setApplyMessage] = useState("");

  useEffect(() => {
    ensureOfficialCommunities(OFFICIAL_COMMUNITIES).catch((error) => console.error("公式コミュニティの準備に失敗しました:", error));
  }, []);

  useEffect(() => {
    // official/request は誰でも読めるルールのため、その2種類だけをクエリで安全に絞り込む
    const q = query(collection(db, "groups"), where("kind", "in", ["official", "request"]));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => setPublicGroups(snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))),
      (error) => console.error("グループ一覧の読み込みに失敗しました:", error)
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!currentUser?.id) { setMyMemberGroups([]); return; }
    const q = query(collection(db, "groups"), where("memberIds", "array-contains", currentUser.id));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => setMyMemberGroups(snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))),
      (error) => console.error("参加中グループの読み込みに失敗しました:", error)
    );
    return unsubscribe;
  }, [currentUser?.id]);

  const groups = useMemo(() => {
    const merged = new Map();
    publicGroups.forEach((group) => merged.set(group.id, group));
    myMemberGroups.forEach((group) => merged.set(group.id, group));
    return [...merged.values()];
  }, [publicGroups, myMemberGroups]);

  useEffect(() => {
    if (!currentUser?.id) { setMyRequests([]); return; }
    const q = query(collection(db, "groupJoinRequests"), where("userId", "==", currentUser.id), where("status", "==", "pending"));
    const unsubscribe = onSnapshot(q, (snapshot) => setMyRequests(snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))), (error) => console.error("参加申請の読み込みに失敗しました:", error));
    return unsubscribe;
  }, [currentUser?.id]);

  useEffect(() => {
    if (!currentUser?.id) { setMyInvites([]); return; }
    const q = query(collection(db, "groupInvites"), where("inviteeId", "==", currentUser.id), where("status", "==", "pending"));
    const unsubscribe = onSnapshot(q, (snapshot) => setMyInvites(snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))), (error) => console.error("招待の読み込みに失敗しました:", error));
    return unsubscribe;
  }, [currentUser?.id]);

  useEffect(() => {
    // 招待制グループは未参加者には一覧配信されないため、招待カードに出す名前・説明は個別取得する
    const missing = myInvites.filter((invite) => !groups.some((group) => group.id === invite.groupId) && !invitedGroupProfiles[invite.groupId]);
    if (missing.length === 0) return;
    missing.forEach((invite) => {
      getDoc(doc(db, "groups", invite.groupId))
        .then((snap) => { if (snap.exists()) setInvitedGroupProfiles((current) => ({ ...current, [invite.groupId]: snap.data() })); })
        .catch((error) => console.error("招待グループの取得に失敗しました:", error));
    });
  }, [myInvites, groups, invitedGroupProfiles]);

  const myGroups = useMemo(
    () => groups.filter((group) => (group.memberIds || []).includes(currentUser?.id)),
    [groups, currentUser?.id]
  );

  const officialGroups = useMemo(() => groups.filter((group) => group.kind === "official"), [groups]);

  const searchTerm = normalize(searchText);
  const discoverGroups = useMemo(() => {
    const requestedIds = new Set(myRequests.map((request) => request.groupId));
    return groups
      .filter((group) => group.kind === "request")
      .filter((group) => !(group.memberIds || []).includes(currentUser?.id))
      .filter((group) => !(group.bannedIds || []).includes(currentUser?.id))
      .filter((group) => !themeFilters.length || themeFilters.some((tag) => (group.theme || []).includes(tag)))
      .filter((group) => !searchTerm || [group.name, group.description, ...(group.theme || [])].some((value) => normalize(value).includes(searchTerm)))
      .map((group) => ({ ...group, score: groupMatchScore(currentUser, group), requested: requestedIds.has(group.id) }))
      .sort((a, b) => b.score - a.score);
  }, [groups, myRequests, currentUser, searchTerm, themeFilters]);

  const toggleThemeFilter = (tag) => setThemeFilters((current) => current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag]);

  const openCreate = () => {
    if (isSafetyRestricted) return onToast("安全上の制限によりグループを作成できません");
    setCreateError("");
    setCreateOpen(true);
  };

  const handleCreateClick = () => {
    if (communityMode === "events") {
      if (isSafetyRestricted) return onToast("安全上の制限によりワイン会を作成できません");
      if (currentUser?.accountType === "business" && currentUser?.verificationStatus !== "verified") {
        return onToast("認証が完了するまでワイン会を作成できません");
      }
      return onOpenEventForm();
    }
    return openCreate();
  };

  const submitCreate = async (event) => {
    event.preventDefault();
    if (!currentUser) return;
    const name = createForm.name.trim();
    const description = createForm.description.trim();
    if (name.length < 2) return setCreateError("グループ名は2文字以上で入力してください。");
    if (!description) return setCreateError("紹介文を入力してください。");
    try {
      const ref = await createGroup({
        name,
        description,
        theme: createForm.theme,
        kind: createForm.kind,
        memberLimit: createForm.memberLimit ? Number(createForm.memberLimit) : null,
        host: currentUser,
      });
      onToast(`「${name}」を作成しました`);
      setCreateForm({ name: "", description: "", theme: [], kind: "request", memberLimit: "8" });
      setCreateOpen(false);
      onOpenGroup(ref.id);
    } catch (error) {
      console.error("グループの作成に失敗しました:", error);
      setCreateError("グループを作成できませんでした。");
    }
  };

  const joinOfficial = async (group) => {
    if (!currentUser) return;
    if (isSafetyRestricted) return onToast("安全上の制限により参加できません");
    try {
      await joinOfficialGroup(group.id, currentUser.id);
      onToast(`「${group.name}」に参加しました`);
    } catch (error) {
      console.error("参加に失敗しました:", error);
      onToast("参加できませんでした");
    }
  };

  const openApply = (group) => {
    if (isSafetyRestricted) return onToast("安全上の制限により参加を申請できません");
    setApplyMessage("");
    setApplyGroup(group);
  };

  const submitApply = async () => {
    if (!currentUser || !applyGroup) return;
    try {
      await requestToJoinGroup({ group: applyGroup, user: currentUser, message: applyMessage.trim() });
      onToast(`「${applyGroup.name}」へ参加を申請しました`);
      setApplyGroup(null);
    } catch (error) {
      console.error("参加申請に失敗しました:", error);
      onToast("申請できませんでした");
    }
  };

  const cancelApply = async (request) => {
    try {
      await cancelJoinRequest(request.id);
      onToast("参加申請を取り消しました");
    } catch (error) {
      console.error("参加申請の取り消しに失敗しました:", error);
      onToast("操作できませんでした");
    }
  };

  const respondInvite = async (invite, accept) => {
    if (accept && isSafetyRestricted) return onToast("安全上の制限により参加できません");
    try {
      await respondToGroupInvite(invite, accept);
      onToast(accept ? "グループに参加しました" : "招待を見送りました");
      if (accept) onOpenGroup(invite.groupId);
    } catch (error) {
      console.error("招待への応答に失敗しました:", error);
      onToast("操作できませんでした");
    }
  };

  const renderGroupCard = (group) => {
    const memberCount = (group.memberIds || []).length;
    return (
      <button key={group.id} type="button" onClick={() => onOpenGroup(group.id)} className="mb-3 block w-full animate-vinea-card rounded-card border border-line bg-surface px-4 py-4 text-left shadow-card transition hover:border-bordeaux/25">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Eyebrow tone={group.kind === "official" ? "gold" : "muted"}>{KIND_LABEL[group.kind]}</Eyebrow>
            <h3 className="mt-1.5 font-display text-[16px] font-semibold leading-[1.45] tracking-[.02em] text-ink">{group.name}</h3>
          </div>
          <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 text-[10px] text-ink-muted"><Icon name="users" size={14} />{group.memberLimit ? `${memberCount}/${group.memberLimit}` : `${memberCount}人`}</span>
        </div>
        <p className="my-2.5 text-[11px] leading-[1.8] text-ink-muted">{group.description}</p>
        <ThemeChips theme={group.theme} />
      </button>
    );
  };

  return (
    <div className="-mx-1 animate-vinea-enter pb-3 text-ink">
      <SectionTitle jp="集う" sub="人数ではなく、自分に合うかどうかで選ぶ小さな場所" />

      {isSafetyRestricted && (
        <div role="alert" className="mb-4 rounded-card border border-bordeaux/25 bg-bordeaux/5 px-4 py-3 text-[11px] leading-[1.75] text-bordeaux">
          <span className="mb-1 flex items-center gap-2 font-medium"><Icon name="error" size={16} />グループ機能を停止中</span>
          5人以上からブロックされたため、グループの作成・参加が一時的に制限されています。
        </div>
      )}

      <div role="tablist" aria-label="集うモードの切り替え" className="mb-3 flex rounded-pill border border-line bg-surface-muted p-1">
        <button type="button" role="tab" aria-selected={communityMode === "groups"} onClick={() => setCommunityMode("groups")} className={`flex-1 rounded-pill py-2 text-[11px] font-medium transition ${communityMode === "groups" ? "bg-bordeaux text-surface" : "text-ink-muted"}`}><Icon name="users" size={13} className="mr-1 inline" />グループ</button>
        <button type="button" role="tab" aria-selected={communityMode === "events"} onClick={() => setCommunityMode("events")} className={`flex-1 rounded-pill py-2 text-[11px] font-medium transition ${communityMode === "events" ? "bg-bordeaux text-surface" : "text-ink-muted"}`}><Icon name="calendar" size={13} className="mr-1 inline" />ワイン会</button>
      </div>

      <div className="mb-5 flex gap-2">
        <div role="tablist" aria-label="表示切り替え" className="flex flex-1 rounded-pill border border-line bg-surface-muted p-1">
          <button type="button" role="tab" aria-selected={view === "mine"} onClick={() => setView("mine")} className={`flex-1 rounded-pill py-2 text-[11px] font-medium transition ${view === "mine" ? "bg-bordeaux text-surface" : "text-ink-muted"}`}>{communityMode === "groups" ? "マイグループ" : "マイワイン会"}</button>
          <button type="button" role="tab" aria-selected={view === "discover"} onClick={() => setView("discover")} className={`flex-1 rounded-pill py-2 text-[11px] font-medium transition ${view === "discover" ? "bg-bordeaux text-surface" : "text-ink-muted"}`}>見つける</button>
        </div>
        <Button onClick={handleCreateClick} variant="secondary" size="sm" className="shrink-0 px-3 text-[10px]"><Icon name="plus" size={15} />作る</Button>
      </div>

      {communityMode === "events" && (
        <EventsPanel currentUser={currentUser} view={view} onOpenEvent={onOpenEvent} onToast={onToast} />
      )}

      {communityMode === "groups" && view === "mine" && (
        <>
          {myInvites.length > 0 && (
            <section aria-labelledby="invite-title" className="mb-5">
              <div className="mb-2.5 flex items-center gap-2 border-b border-line pb-2"><Icon name="mail" size={14} className="text-champagne" /><Eyebrow tone="gold"><span id="invite-title">招待されています</span></Eyebrow></div>
              {myInvites.map((invite) => {
                const group = groups.find((item) => item.id === invite.groupId) || invitedGroupProfiles[invite.groupId];
                return (
                  <Card key={invite.id} className="mb-2.5 p-3.5">
                    <p className="font-display text-[13px] font-semibold text-ink">{group?.name || "グループ"}</p>
                    {group?.description && <p className="mt-1 text-[10.5px] leading-[1.7] text-ink-muted">{group.description}</p>}
                    <div className="mt-3 flex gap-2">
                      <Button size="sm" className="flex-1" onClick={() => respondInvite(invite, true)}>参加する</Button>
                      <Button size="sm" variant="secondary" className="flex-1" onClick={() => respondInvite(invite, false)}>見送る</Button>
                    </div>
                  </Card>
                );
              })}
            </section>
          )}

          {myRequests.length > 0 && (
            <section aria-labelledby="pending-title" className="mb-5">
              <div className="mb-2.5 border-b border-line pb-2"><Eyebrow><span id="pending-title">申請中のグループ</span></Eyebrow></div>
              {myRequests.map((request) => {
                const group = groups.find((item) => item.id === request.groupId);
                return (
                  <div key={request.id} className="mb-2 flex items-center justify-between rounded-control border border-line bg-surface px-3.5 py-3">
                    <span className="min-w-0 flex-1 truncate text-[11px] text-ink">{group?.name || "グループ"}</span>
                    <button type="button" onClick={() => cancelApply(request)} className="shrink-0 text-[9px] text-bordeaux">取り消す</button>
                  </div>
                );
              })}
            </section>
          )}

          <section aria-labelledby="my-groups-title">
            <div className="mb-2.5 border-b border-line pb-2"><Eyebrow><span id="my-groups-title">参加中のグループ</span></Eyebrow></div>
            {myGroups.length ? myGroups.map(renderGroupCard) : (
              <div className="rounded-card border border-dashed border-line bg-surface px-5 py-8 text-center">
                <Icon name="users" size={22} className="mx-auto mb-2 text-ink-muted" />
                <p className="text-[11px] text-ink-muted">まだ参加しているグループはありません</p>
              </div>
            )}
          </section>
        </>
      )}

      {communityMode === "groups" && view === "discover" && (
        <>
          <section aria-label="グループを探す" className="mb-5">
            <SearchField value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="テーマ・雰囲気で検索" className="mb-3" />
            <div className="flex flex-wrap gap-1.5">
              {QUICK_THEMES.map((tag) => <Chip key={tag} active={themeFilters.includes(tag)} onClick={() => toggleThemeFilter(tag)}>{tag}</Chip>)}
            </div>
          </section>

          <section aria-labelledby="official-title" className="mb-6">
            <div className="mb-2.5 flex items-center gap-2 border-b border-line pb-2"><Icon name="star" size={14} className="text-champagne" /><Eyebrow tone="gold"><span id="official-title">公式コミュニティ</span></Eyebrow></div>
            <p className="mb-3 text-[10px] leading-[1.7] text-ink-muted">登録したばかりの人や初心者のための入口です。まずはここから馴染んでみてください。</p>
            {officialGroups.map((group) => {
              const joined = (group.memberIds || []).includes(currentUser?.id);
              return (
                <article key={group.id} className="mb-3 rounded-card border border-champagne/30 bg-surface px-4 py-4 shadow-card">
                  <h3 className="font-display text-[15px] font-semibold text-ink">{group.name}</h3>
                  <p className="my-2 text-[11px] leading-[1.8] text-ink-muted">{group.description}</p>
                  <ThemeChips theme={group.theme} />
                  <Button variant={joined ? "muted" : "secondary"} size="sm" onClick={() => joined ? onOpenGroup(group.id) : joinOfficial(group)} className="w-full text-[11px]">
                    {joined ? <><Icon name="check" size={14} />参加中・開く</> : "参加する"}
                  </Button>
                </article>
              );
            })}
          </section>

          <section aria-labelledby="discover-title">
            <div className="mb-2.5 border-b border-line pb-2"><Eyebrow><span id="discover-title">{searchText || themeFilters.length ? "検索結果" : "あなたに合いそうなグループ"}</span></Eyebrow></div>
            {discoverGroups.length === 0 && (
              <div className="rounded-card border border-dashed border-line bg-surface px-5 py-8 text-center">
                <Icon name="search" size={22} className="mx-auto mb-2 text-ink-muted" />
                <p className="text-[11px] text-ink-muted">該当するグループはありません</p>
              </div>
            )}
            {discoverGroups.map((group) => {
              const memberCount = (group.memberIds || []).length;
              const full = Boolean(group.memberLimit) && memberCount >= group.memberLimit;
              return (
                <article key={group.id} className="mb-3 rounded-card border border-line bg-surface px-4 py-4 shadow-card">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Eyebrow>参加申請制グループ</Eyebrow>
                      <h3 className="mt-1.5 font-display text-[15px] font-semibold text-ink">{group.name}</h3>
                    </div>
                    <span className="shrink-0 rounded-pill border border-champagne/40 bg-champagne/10 px-2.5 py-1 text-[9px] font-medium text-bordeaux">相性 {group.score}%</span>
                  </div>
                  <p className="my-2.5 text-[11px] leading-[1.8] text-ink-muted">{group.description}</p>
                  <ThemeChips theme={group.theme} />
                  <p className="mb-3 text-[9px] text-ink-muted">{group.memberLimit ? `定員${group.memberLimit}人（${memberCount}人参加中）` : `${memberCount}人参加中`}</p>
                  <Button disabled={group.requested || full} variant={group.requested ? "muted" : "secondary"} size="sm" onClick={() => openApply(group)} className="w-full text-[11px]">
                    {group.requested ? "承認待ち" : full ? "満員" : "参加を申請する"}
                  </Button>
                </article>
              );
            })}
          </section>
        </>
      )}

      <Modal open={Boolean(applyGroup)} onClose={() => setApplyGroup(null)} labelledBy="apply-group-title">
        {applyGroup && (
          <>
            <div className="flex items-start justify-between gap-3">
              <div><Eyebrow>Join request</Eyebrow><h3 id="apply-group-title" className="mt-1.5 font-display text-[18px] font-semibold text-bordeaux">{applyGroup.name}</h3></div>
              <CloseButton label="参加申請を閉じる" onClick={() => setApplyGroup(null)} />
            </div>
            <p className="mt-3 text-[11px] leading-[1.8] text-ink-muted">ホストの承認後に参加できます。ひとこと添えると伝わりやすくなります。</p>
            <textarea value={applyMessage} onChange={(event) => setApplyMessage(event.target.value)} maxLength={140} rows={3} placeholder="自己紹介やきっかけ（任意）" className={`${inputClass} resize-none`} />
            <Button onClick={submitApply} className="mt-5 w-full">申請を送る</Button>
          </>
        )}
      </Modal>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} labelledBy="create-group-title" className="max-h-[88%]">
        <form onSubmit={submitCreate}>
          <div className="flex items-start justify-between">
            <div><Eyebrow>New group</Eyebrow><h3 id="create-group-title" className="mt-1.5 font-display text-[18px] font-semibold text-bordeaux">グループを作る</h3></div>
            <CloseButton label="作成画面を閉じる" onClick={() => setCreateOpen(false)} />
          </div>
          <div className="mt-4 space-y-3.5">
            <label className="block text-[10px] font-medium text-ink">参加方式
              <select value={createForm.kind} onChange={(event) => { setCreateForm((current) => ({ ...current, kind: event.target.value })); setCreateError(""); }} className={inputClass}>
                <option value="request">参加申請制（テーマで新しい出会いを作る）</option>
                <option value="invite">招待制（既存のつながりを深める）</option>
              </select>
            </label>
            <label className="block text-[10px] font-medium text-ink">グループ名
              <input value={createForm.name} onChange={(event) => { setCreateForm((current) => ({ ...current, name: event.target.value })); setCreateError(""); }} maxLength={30} placeholder="例：ブルゴーニュ研究会" className={inputClass} />
            </label>
            <label className="block text-[10px] font-medium text-ink">紹介文
              <textarea value={createForm.description} onChange={(event) => { setCreateForm((current) => ({ ...current, description: event.target.value })); setCreateError(""); }} maxLength={140} rows={3} placeholder="どんな雰囲気か、何を話したいかを書きましょう" className={`${inputClass} resize-none`} />
            </label>
            <div className="block text-[10px] font-medium text-ink">テーマ
              <div className="mt-1.5"><EditableChips label="テーマ" values={createForm.theme} onChange={(values) => setCreateForm((current) => ({ ...current, theme: values }))} suggestions={GROUP_THEME_TAGS} limit={5} /></div>
            </div>
            <label className="block text-[10px] font-medium text-ink">人数上限
              <select value={createForm.memberLimit} onChange={(event) => setCreateForm((current) => ({ ...current, memberLimit: event.target.value }))} className={inputClass}>
                <option value="">上限なし</option>
                {GROUP_MEMBER_LIMIT_OPTIONS.map((limit) => <option key={limit} value={limit}>{limit}人</option>)}
              </select>
              <span className="mt-1 block text-[9px] font-normal text-ink-muted">会話が成立するサイズを推奨します</span>
            </label>
          </div>
          {createError && <p role="alert" className="mt-3 text-[10px] leading-[1.6] text-bordeaux">{createError}</p>}
          <div className="mt-5 flex gap-2">
            <Button type="button" variant="ghost" onClick={() => setCreateOpen(false)} className="flex-1 border border-line">キャンセル</Button>
            <Button type="submit" className="flex-[1.4]">作成する</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default Community;
