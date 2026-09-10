import { db } from "../firebase";
import {
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  collection,
  serverTimestamp,
} from "firebase/firestore";

export async function createBusinessPost({ business, type, title, body, photoUrl = "" }) {
  return addDoc(collection(db, "businessPosts"), {
    businessId: business.id,
    businessName: business.businessName || business.displayName || business.username || "",
    type,
    title,
    body,
    photoUrl,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function updateBusinessPost(postId, updates) {
  await updateDoc(doc(db, "businessPosts", postId), { ...updates, updatedAt: serverTimestamp() });
}

export async function deleteBusinessPost(postId) {
  await deleteDoc(doc(db, "businessPosts", postId));
}
