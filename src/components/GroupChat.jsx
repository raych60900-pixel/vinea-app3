import React, { useEffect, useMemo, useRef, useState } from "react";
import { db } from "../firebase";
import { doc, getDoc, onSnapshot, collection, query, where, orderBy } from "firebase/firestore";
import { Button, Icon, Sheet, StatePanel, Card } from "./ui/index.js";
import { EditableChips } from "./post/EditableChips.jsx";
import { GROUP_THEME_TAGS } from "../data/constants.js";
import { GROUP_MEMBER_LIMIT_OPTIONS } from "../services/groups.js";
import {
  sendGroupMessage,
  markGroupRead,
  leaveGroup,
  kickMember,
  inviteToGroup,
  cancelGroupInvite,
  respondToJoinRequest,
  updateGroupInfo,
} from "../services/groups.js";
import { reportContent } from "../services/social.js";

const REPORT_REASONS = ["スパム・迷惑行為", "誹謗中傷・嫌がらせ", "不適切な内容", "その他"];
const inputClass = "mt-1.5 w-full rounded-control border border-line bg-surface px-3.5 py-3 text-[13px] text-ink outline-none placeholder:text-ink-muted/65 focus:border-bordeaux";
const normalize = (value) => String(value || "").normalize("NFKC").toLowerCase().trim();

function Avatar({ image, name, size = 36 }) {
  return (
    <span
      style={{ width: size, height: size }}
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-champagne/70 bg-[radial-gradient(circle_at_35%_25%,#f8e9e3,transparent_64%),#f4ece7] font-display text-bordeaux"
    >
      {image ? <img src={image} alt="" className="h-full w-full object-cover" /> : (name || "宵").slice(0, 1)}
    </span>
  );
}

function formatTime(value) {
  const date = value?.toDate ? value.toDate() : null;
  if (!date) return "";
  return date.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" });
}

const KIND_LABEL = { invite: "招待制グループ", request: "参加申請制グループ", official: "公式コミュニティ" };

export default function GroupChat({ groupId, currentUser, onBack, onOpenProfile, onCreateEvent = () => {}, onToast = () => {} }) {
  const [group, setGroup] = useState(null);
  const [loadingGroup, setLoadingGroup] = useState(true);
  const [profiles, setProfiles] = useState({});
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [requestsOpen, setRequestsOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [inviteQuery, setInviteQuery] = useState("");
  const [inviteCandidates, setInviteCandidates] = useState([]);
  const [pendingInvites, setPendingInvites] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [editForm, setEditForm] = useState(null);
  const bottomRef = useRef(null);

  const memberIds = group?.memberIds || [];
  const isHost = Boolean(currentUser && group && currentUser.id === group.hostId);
  const isOfficial = group?.kind === "official";

  useEffect(() => {
    setLoadingGroup(true);
    const unsubscribe = onSnapshot(
      doc(db, "groups", groupId),
      (snap) => {
        setGroup(snap.exists() ? { ...snap.data(), id: snap.id } : null);
        setLoadingGroup(false);
      },
      (error) => {
        console.error("グループの読み込みに失敗しました:", error);
        setLoadingGroup(false);
      }
    );
    return unsubscribe;
  }, [groupId]);

  useEffect(() => {
    const missing = memberIds.filter((id) => !profiles[id]);
    if (missing.length === 0) return;
    missing.forEach((id) => {
      getDoc(doc(db, "users", id))
        .then((snap) => { if (snap.exists()) setProfiles((current) => ({ ...current, [id]: snap.data() })); })
        .catch((error) => console.error("メンバー情報の取得に失敗しました:", error));
    });
  }, [memberIds, profiles]);

  useEffect(() => {
    const q = query(collection(db, "groups", groupId, "messages"), orderBy("createdAt", "asc"));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => setMessages(snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))),
      (error) => console.error("メッセージの読み込みに失敗しました:", error)
    );
    return unsubscribe;
  }, [groupId]);

  useEffect(() => {
    if (currentUser?.id) markGroupRead(groupId, currentUser.id).catch((error) => console.error("既読の更新に失敗しました:", error));
  }, [groupId, currentUser?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  useEffect(() => {
    if (!currentUser?.id || group?.kind !== "invite") { setPendingInvites([]); return; }
    const q = query(collection(db, "groupInvites"), where("groupId", "==", groupId), where("inviterId", "==", currentUser.id), where("status", "==", "pending"));
    const unsubscribe = onSnapshot(q, (snapshot) => setPendingInvites(snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))), (error) => console.error("招待の読み込みに失敗しました:", error));
    return unsubscribe;
  }, [groupId, currentUser?.id, group?.kind]);

  useEffect(() => {
    if (!isHost || group?.kind !== "request") { setPendingRequests([]); return; }
    const q = query(collection(db, "groupJoinRequests"), where("groupId", "==", groupId), where("hostId", "==", currentUser.id), where("status", "==", "pending"));
    const unsubscribe = onSnapshot(q, (snapshot) => setPendingRequests(snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))), (error) => console.error("参加申請の読み込みに失敗しました:", error));
    return unsubscribe;
  }, [groupId, isHost, group?.kind]);

  useEffect(() => {
    if (!inviteOpen) return;
    const unsubscribe = onSnapshot(
      collection(db, "users"),
      (snapshot) => setInviteCandidates(snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))),
      (error) => console.error("ユーザー一覧の読み込みに失敗しました:", error)
    );
    return unsubscribe;
  }, [inviteOpen]);

  useEffect(() => {
    if (editOpen && group) {
      setEditForm({ name: group.name || "", description: group.description || "", theme: group.theme || [], memberLimit: group.memberLimit || "" });
    }
  }, [editOpen, group]);

  const submit = async (event) => {
    event.preventDefault();
    const value = text.trim();
    if (!value || !currentUser) return;
    setSending(true);
    try {
      await sendGroupMessage(groupId, currentUser.id, value);
      setText("");
    } catch (error) {
      console.error("メッセージの送信に失敗しました:", error);
      onToast("送信できませんでした");
    } finally {
      setSending(false);
    }
  };

  const handleLeave = async () => {
    if (!currentUser || !group) return;
    setMenuOpen(false);
    try {
      await leaveGroup(group, currentUser.id);
      onToast(`「${group.name}」を退出しました`);
      onBack();
    } catch (error) {
      console.error("退出に失敗しました:", error);
      onToast("退出できませんでした");
    }
  };

  const handleKick = async (memberId, ban = false) => {
    try {
      await kickMember(groupId, memberId, { ban });
      onToast(ban ? "メンバーを強制退出させ、再参加を制限しました" : "メンバーを強制退出させました");
    } catch (error) {
      console.error("強制退出に失敗しました:", error);
      onToast("操作できませんでした");
    }
  };

  const handleInvite = async (invitee) => {
    try {
      await inviteToGroup({ group, inviter: currentUser, invitee });
      onToast(`${invitee.displayName || invitee.username}さんに招待を送りました`);
    } catch (error) {
      console.error("招待に失敗しました:", error);
      onToast("招待できませんでした");
    }
  };

  const handleCancelInvite = async (inviteId) => {
    try {
      await cancelGroupInvite(inviteId);
      onToast("招待を取り消しました");
    } catch (error) {
      console.error("招待の取り消しに失敗しました:", error);
      onToast("操作できませんでした");
    }
  };

  const handleRequestRespond = async (request, approve) => {
    try {
      await respondToJoinRequest(request, approve);
      onToast(approve ? `${request.userName || "参加希望者"}さんを承認しました` : "参加申請を見送りました");
    } catch (error) {
      console.error("参加申請への応答に失敗しました:", error);
      onToast("操作できませんでした");
    }
  };

  const submitEdit = async (event) => {
    event.preventDefault();
    if (!editForm) return;
    try {
      await updateGroupInfo(groupId, {
        name: editForm.name.trim() || group.name,
        description: editForm.description.trim(),
        theme: editForm.theme,
        memberLimit: editForm.memberLimit ? Number(editForm.memberLimit) : null,
      });
      onToast("グループ情報を更新しました");
      setEditOpen(false);
    } catch (error) {
      console.error("グループ情報の更新に失敗しました:", error);
      onToast("更新できませんでした");
    }
  };

  const submitReport = async (reason) => {
    if (!currentUser) return;
    try {
      await reportContent({ reporterId: currentUser.id, targetType: "group", targetId: groupId, reason });
      onToast("報告を受け付けました");
    } catch (error) {
      console.error("報告に失敗しました:", error);
      onToast("報告できませんでした");
    } finally {
      setReportOpen(false);
      setMenuOpen(false);
    }
  };

  const inviteSearchTerm = normalize(inviteQuery);
  const invitableUsers = useMemo(
    () => inviteCandidates
      .filter((person) => person.id !== currentUser?.id)
      .filter((person) => !memberIds.includes(person.id))
      .filter((person) => !(group?.bannedIds || []).includes(person.id))
      .filter((person) => !pendingInvites.some((invite) => invite.inviteeId === person.id))
      .filter((person) => !inviteSearchTerm || [person.displayName, person.username].some((value) => normalize(value).includes(inviteSearchTerm))),
    [inviteCandidates, currentUser?.id, memberIds, group?.bannedIds, pendingInvites, inviteSearchTerm]
  );

  if (loadingGroup) {
    return (
      <div className="-mx-4 -mt-5 flex min-h-full items-center justify-center bg-canvas">
        <Icon name="spinner" size={26} className="animate-spin text-champagne" />
      </div>
    );
  }

  if (!group) {
    return (
      <div className="-mx-4 -mt-5 min-h-full bg-canvas">
        <header className="sticky top-0 z-10 flex min-h-[58px] items-center gap-2 border-b border-line bg-surface/95 px-3 backdrop-blur-md">
          <button type="button" onClick={onBack} aria-label="前の画面へ戻る" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink transition hover:bg-surface-muted active:scale-95">
            <Icon name="chevronRight" size={20} className="rotate-180" />
          </button>
        </header>
        <StatePanel state="empty" title="このグループは見つかりませんでした" className="mx-4 mt-4" />
      </div>
    );
  }

  const atCapacity = Boolean(group.memberLimit) && memberIds.length >= group.memberLimit;

  return (
    <div className="-mx-4 -mt-5 flex min-h-full flex-col bg-canvas">
      <header className="sticky top-0 z-10 flex min-h-[58px] items-center gap-2 border-b border-line bg-surface/95 px-3 backdrop-blur-md">
        <button type="button" onClick={onBack} aria-label="前の画面へ戻る" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink transition hover:bg-surface-muted active:scale-95">
          <Icon name="chevronRight" size={20} className="rotate-180" />
        </button>
        <button type="button" onClick={() => setMembersOpen(true)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bordeaux/8 text-bordeaux"><Icon name="users" size={18} /></span>
          <span className="min-w-0">
            <span className="block truncate font-display text-[15px] font-semibold text-ink">{group.name}</span>
            <span className="block truncate font-ui text-[9px] text-ink-muted">{KIND_LABEL[group.kind]}{group.memberLimit ? `・定員${group.memberLimit}人` : ""}</span>
          </span>
        </button>
        <button type="button" onClick={() => setMenuOpen(true)} aria-label="その他の操作" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-muted transition hover:bg-surface-muted">
          <Icon name="more" size={18} />
        </button>
      </header>

      {isHost && pendingRequests.length > 0 && (
        <button type="button" onClick={() => setRequestsOpen(true)} className="flex items-center gap-2.5 border-b border-line bg-champagne/10 px-4 py-2.5 text-left">
          <Icon name="bell" size={16} className="shrink-0 text-champagne" />
          <span className="min-w-0 flex-1 font-ui text-[11px] text-ink">参加申請が{pendingRequests.length}件届いています</span>
          <Icon name="chevronRight" size={16} className="shrink-0 text-ink-muted" />
        </button>
      )}

      <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <StatePanel state="empty" title="まだメッセージがありません" description="最初のひとことを送ってみましょう" />
        )}
        {messages.map((message) => {
          const mine = message.senderId === currentUser?.id;
          const sender = profiles[message.senderId];
          const senderName = sender?.displayName || sender?.username || "";
          return (
            <div key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[78%] rounded-[16px] px-3.5 py-2.5 ${mine ? "bg-bordeaux text-surface" : "border border-line bg-surface text-ink"}`}>
                {!mine && <p className="mb-0.5 font-ui text-[9px] font-medium text-bordeaux">{senderName}</p>}
                <p className="whitespace-pre-wrap font-ui text-[13px] leading-[1.6]">{message.text}</p>
                <p className={`mt-1 text-[8.5px] ${mine ? "text-surface/70" : "text-ink-muted"}`}>{formatTime(message.createdAt)}</p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={submit} className="flex items-end gap-2 border-t border-line bg-surface px-3 py-2.5">
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={500}
          rows={1}
          placeholder="メッセージを送る"
          className="min-h-11 flex-1 resize-none rounded-[18px] border border-line bg-surface-muted/60 px-3.5 py-2.5 font-ui text-[13px] text-ink outline-none focus:border-bordeaux/50"
        />
        <Button type="submit" size="icon" disabled={!text.trim() || sending} aria-label="送信"><Icon name="chevronRight" size={18} /></Button>
      </form>

      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} labelledBy="group-menu-title">
        <h2 id="group-menu-title" className="font-display text-lg font-semibold text-bordeaux">その他の操作</h2>
        <div className="mt-4 space-y-2">
          <Button variant="secondary" className="w-full" onClick={() => { setMenuOpen(false); setMembersOpen(true); }}><Icon name="users" size={16} />メンバー一覧</Button>
          {group.kind === "invite" && !atCapacity && (
            <Button variant="secondary" className="w-full" onClick={() => { setMenuOpen(false); setInviteOpen(true); }}><Icon name="mail" size={16} />メンバーを招待</Button>
          )}
          {isHost && group.kind === "request" && (
            <Button variant="secondary" className="w-full" onClick={() => { setMenuOpen(false); setRequestsOpen(true); }}>参加申請を管理{pendingRequests.length > 0 ? `（${pendingRequests.length}）` : ""}</Button>
          )}
          {isHost && !isOfficial && (
            <Button variant="secondary" className="w-full" onClick={() => { setMenuOpen(false); setEditOpen(true); }}><Icon name="edit" size={16} />グループ情報を編集</Button>
          )}
          {isHost && (
            <Button variant="secondary" className="w-full" onClick={() => { setMenuOpen(false); onCreateEvent(group); }}><Icon name="calendar" size={16} />このメンバーでワイン会を開く</Button>
          )}
          <Button variant="secondary" className="w-full" onClick={() => setReportOpen(true)}>グループを通報する</Button>
          <Button variant="danger" className="w-full" onClick={handleLeave}>退出する</Button>
        </div>
      </Sheet>

      <Sheet open={membersOpen} onClose={() => setMembersOpen(false)} labelledBy="group-members-title" className="max-h-[85%]">
        <h2 id="group-members-title" className="font-display text-lg font-semibold text-bordeaux">メンバー{group.memberLimit ? `（${memberIds.length}/${group.memberLimit}）` : `（${memberIds.length}人）`}</h2>
        <div className="mt-4 space-y-2">
          {memberIds.map((id) => {
            const person = profiles[id];
            const name = id === currentUser?.id ? "あなた" : (person?.displayName || person?.username || "読み込み中…");
            return (
              <div key={id} className="flex items-center gap-3 border-b border-line/70 py-2.5 last:border-0">
                <button type="button" onClick={() => { setMembersOpen(false); onOpenProfile(id); }} className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
                  <Avatar image={person?.profileImage} name={name} size={34} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-ui text-[12px] text-ink">{name}</span>
                    {id === group.hostId && <span className="text-[9px] text-champagne">ホスト</span>}
                  </span>
                </button>
                {isHost && id !== currentUser?.id && (
                  <div className="flex shrink-0 gap-1.5">
                    <Button size="sm" variant="ghost" className="border border-line px-2 text-[9px]" onClick={() => handleKick(id, false)}>退出させる</Button>
                    <Button size="sm" variant="danger" className="px-2 text-[9px]" onClick={() => handleKick(id, true)}>再参加禁止</Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Sheet>

      <Sheet open={inviteOpen} onClose={() => setInviteOpen(false)} labelledBy="group-invite-title" className="max-h-[88%]">
        <h2 id="group-invite-title" className="font-display text-lg font-semibold text-bordeaux">メンバーを招待</h2>
        <label className="relative mt-3 block">
          <span className="sr-only">名前で検索</span>
          <Icon name="search" size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input aria-label="名前で検索" value={inviteQuery} onChange={(event) => setInviteQuery(event.target.value)} placeholder="名前で検索" className="h-11 w-full rounded-control border border-line bg-surface pl-11 pr-4 text-[12px] text-ink outline-none placeholder:text-ink-muted/65 focus:border-bordeaux" />
        </label>
        {pendingInvites.length > 0 && (
          <div className="mt-4">
            <p className="mb-1.5 font-ui text-[9px] tracking-[.1em] text-ink-muted">招待中</p>
            <div className="space-y-1.5">
              {pendingInvites.map((invite) => (
                <div key={invite.id} className="flex items-center justify-between rounded-control border border-line bg-surface-muted/50 px-3 py-2">
                  <span className="truncate font-ui text-[11px] text-ink">{invite.inviteeName}</span>
                  <button type="button" onClick={() => handleCancelInvite(invite.id)} className="shrink-0 text-[9px] text-bordeaux">取り消す</button>
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="mt-4 space-y-1.5">
          {invitableUsers.length === 0 && <p className="py-6 text-center text-[10px] text-ink-muted">招待できる相手が見つかりません</p>}
          {invitableUsers.map((person) => (
            <div key={person.id} className="flex items-center gap-3 border-b border-line/70 py-2.5 last:border-0">
              <Avatar image={person.profileImage} name={person.displayName || person.username} size={32} />
              <span className="min-w-0 flex-1 truncate font-ui text-[12px] text-ink">{person.displayName || person.username}</span>
              <Button size="sm" variant="secondary" className="shrink-0 px-3 text-[10px]" onClick={() => handleInvite(person)}>招待</Button>
            </div>
          ))}
        </div>
      </Sheet>

      <Sheet open={requestsOpen} onClose={() => setRequestsOpen(false)} labelledBy="group-requests-title" className="max-h-[85%]">
        <h2 id="group-requests-title" className="font-display text-lg font-semibold text-bordeaux">参加申請</h2>
        <div className="mt-4 space-y-2.5">
          {pendingRequests.length === 0 && <p className="py-6 text-center text-[10px] text-ink-muted">保留中の参加申請はありません</p>}
          {pendingRequests.map((request) => (
            <Card key={request.id} className="p-3.5">
              <div className="flex items-center gap-3">
                <Avatar image={request.userPhoto} name={request.userName} size={32} />
                <span className="min-w-0 flex-1 truncate font-ui text-[12px] text-ink">{request.userName || "名前未設定"}</span>
              </div>
              {request.message && <p className="mt-2 font-ui text-[11px] leading-[1.6] text-ink-muted">{request.message}</p>}
              <div className="mt-3 flex gap-2">
                <Button size="sm" className="flex-1" onClick={() => handleRequestRespond(request, true)}>承認する</Button>
                <Button size="sm" variant="secondary" className="flex-1" onClick={() => handleRequestRespond(request, false)}>見送る</Button>
              </div>
            </Card>
          ))}
        </div>
      </Sheet>

      <Sheet open={editOpen} onClose={() => setEditOpen(false)} labelledBy="group-edit-title" className="max-h-[88%]">
        <h2 id="group-edit-title" className="font-display text-lg font-semibold text-bordeaux">グループ情報を編集</h2>
        {editForm && (
          <form onSubmit={submitEdit} className="mt-4 space-y-3.5">
            <label className="block text-[10px] font-medium text-ink">グループ名
              <input value={editForm.name} onChange={(event) => setEditForm((current) => ({ ...current, name: event.target.value }))} maxLength={30} className={inputClass} />
            </label>
            <label className="block text-[10px] font-medium text-ink">紹介文
              <textarea value={editForm.description} onChange={(event) => setEditForm((current) => ({ ...current, description: event.target.value }))} maxLength={140} rows={3} className={`${inputClass} resize-none`} />
            </label>
            <div className="block text-[10px] font-medium text-ink">テーマ
              <div className="mt-1.5"><EditableChips label="テーマ" values={editForm.theme} onChange={(values) => setEditForm((current) => ({ ...current, theme: values }))} suggestions={GROUP_THEME_TAGS} limit={5} /></div>
            </div>
            <label className="block text-[10px] font-medium text-ink">人数上限
              <select value={editForm.memberLimit} onChange={(event) => setEditForm((current) => ({ ...current, memberLimit: event.target.value }))} className={inputClass}>
                <option value="">上限なし</option>
                {GROUP_MEMBER_LIMIT_OPTIONS.map((limit) => <option key={limit} value={limit}>{limit}人</option>)}
              </select>
            </label>
            <Button type="submit" className="w-full">保存する</Button>
          </form>
        )}
      </Sheet>

      <Sheet open={reportOpen} onClose={() => setReportOpen(false)} labelledBy="report-group-title">
        <h2 id="report-group-title" className="font-display text-lg font-semibold text-bordeaux">グループを報告する</h2>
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
