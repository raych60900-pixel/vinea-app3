import { db } from "../firebase";
import {
  doc,
  addDoc,
  updateDoc,
  collection,
  serverTimestamp,
  arrayUnion,
  arrayRemove,
  increment,
} from "firebase/firestore";

export async function togglePostLike(postId, userId, liked) {
  await updateDoc(doc(db, "posts", postId), {
    likedBy: liked ? arrayRemove(userId) : arrayUnion(userId),
  });
}

export async function sendMessageRequest({ post, sender, message }) {
  return addDoc(collection(db, "messageRequests"), {
    postId: post.id,
    postSnapshot: {
      name: post.name || "名称未設定のワイン",
      photo: post.photoUrl || post.image || post.photo || "",
    },
    senderId: sender.id,
    senderName: sender.displayName || sender.username || "",
    senderPhoto: sender.profileImage || "",
    receiverId: post.userId,
    message: message || "",
    status: "pending",
    createdAt: serverTimestamp(),
    respondedAt: null,
  });
}

export async function acceptMessageRequest(request) {
  const chatRef = await addDoc(collection(db, "chats"), {
    participantIds: [request.senderId, request.receiverId],
    contextPost: {
      id: request.postId,
      name: request.postSnapshot?.name || "",
      photo: request.postSnapshot?.photo || "",
      authorId: request.receiverId,
    },
    createdAt: serverTimestamp(),
    lastMessageAt: serverTimestamp(),
    lastMessageText: request.message || "",
    lastMessageSenderId: request.senderId,
    readAt: { [request.receiverId]: null },
  });

  await updateDoc(doc(db, "messageRequests", request.id), {
    status: "accepted",
    respondedAt: serverTimestamp(),
    chatId: chatRef.id,
  });

  return chatRef;
}

export async function rejectMessageRequest(requestId) {
  await updateDoc(doc(db, "messageRequests", requestId), {
    status: "rejected",
    respondedAt: serverTimestamp(),
  });
}

export async function sendChatMessage(chatId, senderId, text) {
  await addDoc(collection(db, "chats", chatId, "messages"), {
    senderId,
    text,
    createdAt: serverTimestamp(),
  });

  await updateDoc(doc(db, "chats", chatId), {
    lastMessageAt: serverTimestamp(),
    lastMessageText: text,
    lastMessageSenderId: senderId,
  });
}

export async function markChatRead(chatId, userId) {
  await updateDoc(doc(db, "chats", chatId), {
    [`readAt.${userId}`]: serverTimestamp(),
  });
}

export async function blockUser(currentUserId, targetUserId) {
  await updateDoc(doc(db, "users", currentUserId), {
    blockedUserIds: arrayUnion(targetUserId),
  });

  await updateDoc(doc(db, "users", targetUserId), {
    blockedByUserIds: arrayUnion(currentUserId),
    blockedByCount: increment(1),
  });
}

export async function reportContent({ reporterId, targetType, targetId, reason, detail = "" }) {
  return addDoc(collection(db, "reports"), {
    reporterId,
    targetType,
    targetId,
    reason,
    detail,
    createdAt: serverTimestamp(),
  });
}
