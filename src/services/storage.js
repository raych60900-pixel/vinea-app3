import { INITIAL_RECORDS } from "../data/constants.js";
import { createCellarItem, createRecord, createWine, legacyRecordsToCanonical } from "../data/models.js";
import { selectAccountPolicy, selectTasteProfile } from "../data/selectors.js";

export const STORAGE_KEYS = Object.freeze({
  accounts: "vinea.accounts",
  session: "vinea.session",
  userDataPrefix: "vinea.data.v1",
  scanDraftPrefix: "vinea.scan-draft.v1",
});

export const DEFAULT_NOTIFICATIONS = Object.freeze({ cheers: true, messages: true, announcements: true });
export const DEFAULT_PROFILE = Object.freeze({
  location: "神戸",
  comment: "関係性の名前は、飲みながらゆっくり決めたい",
  memorableWine: "",
  birthMonth: "",
  profileImage: "",
  joinedCommunityIds: [],
  joinedOpenChatIds: [],
  createdOpenChats: [],
  hiddenOpenChatIds: [],
  blockedUserIds: [],
  blockedByCount: 0,
  followingUserIds: [],
  followerUserIds: ["a", "c"],
});

const emptyData = (userId) => ({ version: 1, userId, wines: [], records: [], cellarItems: [], updatedAt: null });
const safeParse = (value, fallback) => {
  try { return value == null ? fallback : JSON.parse(value); } catch { return fallback; }
};
const uniqueById = (items) => [...new Map(items.filter(Boolean).map((item) => [item.id, item])).values()];

export function createMemoryStorage(seed = {}) {
  const values = new Map(Object.entries(seed).map(([key, value]) => [key, String(value)]));
  return {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
    clear: () => values.clear(),
    dump: () => Object.fromEntries(values),
  };
}

export function createVineaStorage(storage = globalThis.localStorage) {
  if (!storage || typeof storage.getItem !== "function" || typeof storage.setItem !== "function") {
    throw new TypeError("A Storage-compatible object is required.");
  }

  const userDataKey = (userId) => `${STORAGE_KEYS.userDataPrefix}:${userId}`;
  const scanDraftKey = (userId) => `${STORAGE_KEYS.scanDraftPrefix}:${userId}`;
  const readAccounts = () => {
    const accounts = safeParse(storage.getItem(STORAGE_KEYS.accounts), []);
    return Array.isArray(accounts) ? accounts : [];
  };

  const readLegacySession = () => {
    const id = storage.getItem(STORAGE_KEYS.session);
    if (!id) return null;
    const account = readAccounts().find((candidate) => candidate.id === id);
    if (!account) return null;
    return {
      id: account.id,
      username: account.username,
      displayName: account.displayName || account.username,
      email: account.email,
      age: account.age ?? null,
      gender: account.gender ?? null,
      notifications: { ...DEFAULT_NOTIFICATIONS, ...(account.notifications || {}) },
      location: account.location ?? DEFAULT_PROFILE.location,
      comment: account.comment ?? DEFAULT_PROFILE.comment,
      memorableWine: account.memorableWine ?? DEFAULT_PROFILE.memorableWine,
      birthMonth: account.birthMonth ?? DEFAULT_PROFILE.birthMonth,
      profileImage: account.profileImage ?? DEFAULT_PROFILE.profileImage,
      joinedCommunityIds: Array.isArray(account.joinedCommunityIds) ? account.joinedCommunityIds : [],
      joinedOpenChatIds: Array.isArray(account.joinedOpenChatIds) ? account.joinedOpenChatIds : [],
      createdOpenChats: Array.isArray(account.createdOpenChats) ? account.createdOpenChats : [],
      hiddenOpenChatIds: Array.isArray(account.hiddenOpenChatIds) ? account.hiddenOpenChatIds : [],
      blockedUserIds: Array.isArray(account.blockedUserIds) ? account.blockedUserIds : [],
      blockedByCount: Math.max(0, Number(account.blockedByCount) || 0),
      followingUserIds: Array.isArray(account.followingUserIds) ? account.followingUserIds : [],
      followerUserIds: Array.isArray(account.followerUserIds) ? account.followerUserIds : DEFAULT_PROFILE.followerUserIds,
    };
  };

  const readUserData = (userId, { migrate = true, legacyRecords = INITIAL_RECORDS } = {}) => {
    const stored = safeParse(storage.getItem(userDataKey(userId)), null);
    if (stored?.version === 1 && Array.isArray(stored.records) && Array.isArray(stored.cellarItems)) {
      return {
        ...emptyData(userId),
        ...stored,
        userId,
        wines: Array.isArray(stored.wines) ? stored.wines : [],
        records: stored.records,
        cellarItems: stored.cellarItems,
      };
    }
    if (!migrate) return emptyData(userId);
    const canonical = legacyRecordsToCanonical(legacyRecords, userId);
    const migrated = { version: 1, userId, ...canonical, updatedAt: new Date().toISOString() };
    storage.setItem(userDataKey(userId), JSON.stringify(migrated));
    return migrated;
  };

  const writeUserData = (userId, data) => {
    const next = {
      ...emptyData(userId),
      ...data,
      version: 1,
      userId,
      wines: uniqueById(data.wines || []),
      records: uniqueById(data.records || []),
      cellarItems: uniqueById(data.cellarItems || []),
      updatedAt: new Date().toISOString(),
    };
    storage.setItem(userDataKey(userId), JSON.stringify(next));
    return next;
  };

  const savePost = (userId, input) => {
    const current = readUserData(userId);
    const wine = createWine(input.wineSnapshot || input.wine || input);
    const record = createRecord({ ...input, userId, wineId: wine.id, wineSnapshot: wine });
    const existingOwned = current.cellarItems.find((item) => item.wineId === wine.id && (item.status === "owned" || item.status === "ready"));
    const reflectedItem = existingOwned
      ? { ...existingOwned, wineSnapshot: wine, sourceRecordId: record.id, updatedAt: record.createdAt }
      : createCellarItem({ userId, wineId: wine.id, wineSnapshot: wine, status: "consumed", quantity: 0, sourceRecordId: record.id }, { now: record.createdAt });
    const cellarItems = existingOwned
      ? current.cellarItems.map((item) => item.id === existingOwned.id ? reflectedItem : item)
      : [reflectedItem, ...current.cellarItems];
    const data = writeUserData(userId, {
      ...current,
      wines: [wine, ...current.wines.filter((item) => item.id !== wine.id)],
      records: [record, ...current.records],
      cellarItems,
    });
    return { data, wine, record, cellarItem: reflectedItem, tasteProfile: selectTasteProfile(data.records, data.wines, userId) };
  };

  const addToCellar = (userId, input, cellarOverrides = {}) => {
    const current = readUserData(userId);
    const wine = createWine(input.wine || input.wineSnapshot || input);
    const existing = current.cellarItems.find((item) => item.wineId === wine.id && item.status !== "consumed");
    const cellarItem = existing
      ? { ...existing, ...cellarOverrides, wineSnapshot: wine, quantity: Math.max(1, existing.quantity + (Number(cellarOverrides.quantity) || 1)), updatedAt: new Date().toISOString() }
      : createCellarItem({ userId, wineId: wine.id, wineSnapshot: wine, status: "owned", quantity: 1, ...cellarOverrides });
    const data = writeUserData(userId, {
      ...current,
      wines: [wine, ...current.wines.filter((item) => item.id !== wine.id)],
      cellarItems: [cellarItem, ...current.cellarItems.filter((item) => item.id !== cellarItem.id)],
    });
    return { data, wine, cellarItem };
  };

  const createPostDraftFromScan = (scanResult) => ({
    source: "scan",
    scanResultId: scanResult?.id || null,
    wine: createWine(scanResult?.wine || scanResult || {}),
    photoUrl: String(scanResult?.image || scanResult?.photoUrl || ""),
    rating: null,
    aromas: [...(scanResult?.wine?.aromas || scanResult?.aromas || [])],
    tastes: [...(scanResult?.wine?.styles || scanResult?.styles || [])],
    pairings: [],
    location: "",
    note: "",
    finish: 5,
    visibility: "public",
  });

  const writeScanDraft = (userId, scanResultOrDraft) => {
    const draft = scanResultOrDraft?.source === "scan" ? scanResultOrDraft : createPostDraftFromScan(scanResultOrDraft);
    storage.setItem(scanDraftKey(userId), JSON.stringify(draft));
    return draft;
  };

  const readScanDraft = (userId) => safeParse(storage.getItem(scanDraftKey(userId)), null);
  const clearScanDraft = (userId) => storage.removeItem(scanDraftKey(userId));

  const updateLegacyAccount = (userId, updates) => {
    const accounts = readAccounts();
    const index = accounts.findIndex((account) => account.id === userId);
    if (index < 0) return { ok: false, reason: "not-found" };
    accounts[index] = { ...accounts[index], ...updates };
    storage.setItem(STORAGE_KEYS.accounts, JSON.stringify(accounts));
    return { ok: true, account: accounts[index] };
  };

  return {
    readAccounts,
    readLegacySession,
    readUserData,
    writeUserData,
    savePost,
    addToCellar,
    createPostDraftFromScan,
    writeScanDraft,
    readScanDraft,
    clearScanDraft,
    updateLegacyAccount,
    getAccountPolicy: (account, isPremium) => selectAccountPolicy(account, isPremium),
    getTasteProfile: (userId) => {
      const data = readUserData(userId);
      return selectTasteProfile(data.records, data.wines, userId);
    },
  };
}

export const getDefaultStorage = () => createVineaStorage(globalThis.localStorage);
