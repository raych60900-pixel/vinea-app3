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
  Timestamp,
} from "firebase/firestore";

export const EVENT_CAPACITY_OPTIONS = [4, 6, 8, 10, 15, 20];

export async function createEvent({
  title,
  description,
  startAt,
  area,
  venue,
  capacity = null,
  requirements = "",
  byoRules = "",
  budget = "",
  paymentMethod = "free",
  paymentNote = "",
  theme = [],
  host,
  sourceGroupId = null,
  initialParticipantIds = [],
}) {
  let participantIds = [...new Set([host.id, ...initialParticipantIds])];
  if (capacity && participantIds.length > capacity) {
    const others = participantIds.filter((id) => id !== host.id).slice(0, Math.max(0, capacity - 1));
    participantIds = [host.id, ...others];
  }

  const kind = sourceGroupId ? "community" : (host.accountType === "business" ? "business" : "user");
  return addDoc(collection(db, "events"), {
    title,
    description,
    startAt,
    area,
    venue,
    capacity: capacity || null,
    requirements,
    byoRules,
    budget,
    paymentMethod,
    paymentNote,
    theme,
    kind,
    hostId: host.id,
    hostName: host.businessName || host.displayName || host.username || "",
    hostPhoto: host.profileImage || "",
    businessId: host.accountType === "business" ? host.id : null,
    sourceGroupId,
    participantIds,
    bannedIds: [],
    status: capacity && participantIds.length >= capacity ? "closed" : "open",
    cancelReason: null,
    cancelledAt: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    lastMessageAt: serverTimestamp(),
    lastMessageText: "",
    lastMessageSenderId: "",
    readAt: {},
  });
}

export async function createEventFromGroup({ group, currentUser, fields }) {
  return createEvent({
    ...fields,
    host: currentUser,
    sourceGroupId: group.id,
    initialParticipantIds: group.memberIds || [],
  });
}

export async function updateEventInfo(eventId, updates) {
  await updateDoc(doc(db, "events", eventId), { ...updates, updatedAt: serverTimestamp() });
}

export async function cancelEvent(eventId, reason) {
  await updateDoc(doc(db, "events", eventId), {
    status: "cancelled",
    cancelReason: reason || "",
    cancelledAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function applyToEvent({ event, user, message = "" }) {
  return addDoc(collection(db, "eventApplications"), {
    eventId: event.id,
    hostId: event.hostId,
    userId: user.id,
    userName: user.displayName || user.username || "",
    userPhoto: user.profileImage || "",
    message,
    status: "pending",
    createdAt: serverTimestamp(),
    respondedAt: null,
  });
}

export async function respondToEventApplication(application, event, approve) {
  await updateDoc(doc(db, "eventApplications", application.id), {
    status: approve ? "accepted" : "rejected",
    respondedAt: serverTimestamp(),
  });

  if (approve) {
    const nextCount = (event.participantIds || []).length + 1;
    const updates = { participantIds: arrayUnion(application.userId), updatedAt: serverTimestamp() };
    if (event.capacity && nextCount >= event.capacity) updates.status = "closed";
    await updateDoc(doc(db, "events", event.id), updates);
  }
}

export async function joinOfficialEvent(event, userId) {
  const nextCount = (event.participantIds || []).length + 1;
  const updates = { participantIds: arrayUnion(userId), updatedAt: serverTimestamp() };
  if (event.capacity && nextCount >= event.capacity) updates.status = "closed";
  await updateDoc(doc(db, "events", event.id), updates);
}

export async function cancelEventApplication(applicationId) {
  await deleteDoc(doc(db, "eventApplications", applicationId));
}

export async function leaveEvent(eventId, userId) {
  await updateDoc(doc(db, "events", eventId), {
    participantIds: arrayRemove(userId),
    updatedAt: serverTimestamp(),
  });
}

export async function removeParticipant(eventId, participantId, { ban = false } = {}) {
  const updates = { participantIds: arrayRemove(participantId), updatedAt: serverTimestamp() };
  if (ban) updates.bannedIds = arrayUnion(participantId);
  await updateDoc(doc(db, "events", eventId), updates);
}

export async function sendEventMessage(eventId, senderId, text) {
  await addDoc(collection(db, "events", eventId, "messages"), {
    senderId,
    text,
    createdAt: serverTimestamp(),
  });

  await updateDoc(doc(db, "events", eventId), {
    lastMessageAt: serverTimestamp(),
    lastMessageText: text,
    lastMessageSenderId: senderId,
  });
}

export async function markEventRead(eventId, userId) {
  await updateDoc(doc(db, "events", eventId), {
    [`readAt.${userId}`]: serverTimestamp(),
  });
}

export async function ensureOfficialEvents(list = []) {
  await Promise.all(
    list.map(async (event) => {
      const ref = doc(db, "events", event.id);
      const snap = await getDoc(ref);
      if (snap.exists()) return;
      const { offsetDays, id, ...rest } = event;
      await setDoc(ref, {
        ...rest,
        startAt: Timestamp.fromDate(new Date(Date.now() + (offsetDays || 14) * 86400000)),
        kind: "official",
        hostId: "vinea-official",
        hostName: "Vinèa運営",
        hostPhoto: "",
        sourceGroupId: null,
        participantIds: [],
        bannedIds: [],
        status: "open",
        cancelReason: null,
        cancelledAt: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        lastMessageAt: serverTimestamp(),
        lastMessageText: "",
        lastMessageSenderId: "",
        readAt: {},
      });
    })
  );
}

export async function getEvent(eventId) {
  const snap = await getDoc(doc(db, "events", eventId));
  return snap.exists() ? { ...snap.data(), id: snap.id } : null;
}
