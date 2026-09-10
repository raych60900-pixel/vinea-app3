import { db } from "../firebase";
import {
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  collection,
  serverTimestamp,
  arrayUnion,
  arrayRemove,
} from "firebase/firestore";

export const GROUP_MEMBER_LIMIT_OPTIONS = [4, 6, 8, 12];
export const OFFICIAL_HOST_ID = "vinea-official";

export async function createGroup({
  name,
  description,
  theme = [],
  kind,
  memberLimit = null,
  host,
  sourceChatId = null,
  initialMemberIds = [],
}) {
  const memberIds = [...new Set([host.id, ...initialMemberIds])];
  return addDoc(collection(db, "groups"), {
    name,
    description,
    theme,
    kind,
    hostId: host.id,
    memberIds,
    memberLimit: memberLimit || null,
    bannedIds: [],
    sourceChatId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    lastMessageAt: serverTimestamp(),
    lastMessageText: "",
    lastMessageSenderId: "",
    readAt: {},
  });
}

export async function createGroupFromChat({ chat, currentUser, name, description, memberLimit }) {
  return createGroup({
    name,
    description,
    theme: [],
    kind: "invite",
    memberLimit,
    host: currentUser,
    sourceChatId: chat.id,
    initialMemberIds: chat.participantIds || [],
  });
}

export async function updateGroupInfo(groupId, updates) {
  await updateDoc(doc(db, "groups", groupId), { ...updates, updatedAt: serverTimestamp() });
}

export async function sendGroupMessage(groupId, senderId, text) {
  await addDoc(collection(db, "groups", groupId, "messages"), {
    senderId,
    text,
    createdAt: serverTimestamp(),
  });

  await updateDoc(doc(db, "groups", groupId), {
    lastMessageAt: serverTimestamp(),
    lastMessageText: text,
    lastMessageSenderId: senderId,
  });
}

export async function markGroupRead(groupId, userId) {
  await updateDoc(doc(db, "groups", groupId), {
    [`readAt.${userId}`]: serverTimestamp(),
  });
}

export async function leaveGroup(group, userId) {
  const remaining = (group.memberIds || []).filter((id) => id !== userId);
  const updates = { memberIds: arrayRemove(userId), updatedAt: serverTimestamp() };
  if (group.hostId === userId && remaining.length > 0) {
    updates.hostId = remaining[0];
  }
  await updateDoc(doc(db, "groups", group.id), updates);
}

export async function kickMember(groupId, memberId, { ban = false } = {}) {
  const updates = { memberIds: arrayRemove(memberId), updatedAt: serverTimestamp() };
  if (ban) updates.bannedIds = arrayUnion(memberId);
  await updateDoc(doc(db, "groups", groupId), updates);
}

export async function joinOfficialGroup(groupId, userId) {
  await updateDoc(doc(db, "groups", groupId), {
    memberIds: arrayUnion(userId),
    updatedAt: serverTimestamp(),
  });
}

export async function requestToJoinGroup({ group, user, message = "" }) {
  return addDoc(collection(db, "groupJoinRequests"), {
    groupId: group.id,
    hostId: group.hostId,
    userId: user.id,
    userName: user.displayName || user.username || "",
    userPhoto: user.profileImage || "",
    message,
    status: "pending",
    createdAt: serverTimestamp(),
    respondedAt: null,
  });
}

export async function respondToJoinRequest(request, approve) {
  await updateDoc(doc(db, "groupJoinRequests", request.id), {
    status: approve ? "accepted" : "rejected",
    respondedAt: serverTimestamp(),
  });

  if (approve) {
    await updateDoc(doc(db, "groups", request.groupId), {
      memberIds: arrayUnion(request.userId),
      updatedAt: serverTimestamp(),
    });
  }
}

export async function cancelJoinRequest(requestId) {
  await deleteDoc(doc(db, "groupJoinRequests", requestId));
}

export async function inviteToGroup({ group, inviter, invitee }) {
  const inviteId = `${group.id}_${invitee.id}`;
  await setDoc(doc(db, "groupInvites", inviteId), {
    groupId: group.id,
    inviterId: inviter.id,
    inviteeId: invitee.id,
    inviteeName: invitee.displayName || invitee.username || "",
    inviteePhoto: invitee.profileImage || "",
    status: "pending",
    createdAt: serverTimestamp(),
    respondedAt: null,
  });
  return { id: inviteId };
}

export async function respondToGroupInvite(invite, accept) {
  await updateDoc(doc(db, "groupInvites", invite.id), {
    status: accept ? "accepted" : "declined",
    respondedAt: serverTimestamp(),
  });

  if (accept) {
    await updateDoc(doc(db, "groups", invite.groupId), {
      memberIds: arrayUnion(invite.inviteeId),
      updatedAt: serverTimestamp(),
    });
  }
}

export async function cancelGroupInvite(inviteId) {
  await deleteDoc(doc(db, "groupInvites", inviteId));
}

export async function ensureOfficialCommunities(list = []) {
  await Promise.all(
    list.map(async (community) => {
      const ref = doc(db, "groups", community.id);
      const snap = await getDoc(ref);
      if (snap.exists()) return;
      await setDoc(ref, {
        name: community.name,
        description: community.description,
        theme: community.theme || [],
        kind: "official",
        hostId: OFFICIAL_HOST_ID,
        memberLimit: null,
        bannedIds: [],
        sourceChatId: null,
        createdAt: serverTimestamp(),
      });
    })
  );
}

export async function getGroup(groupId) {
  const snap = await getDoc(doc(db, "groups", groupId));
  return snap.exists() ? { ...snap.data(), id: snap.id } : null;
}
