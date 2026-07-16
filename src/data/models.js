/**
 * Canonical data contracts shared by the five refreshed screens.
 *
 * The project remains JavaScript-first, so these JSDoc types are intentionally
 * runtime-neutral and can be consumed by editors without adding a TS build.
 */

export const WINE_TYPES = Object.freeze(["red", "white", "rose", "orange", "sparkling"]);
export const CELLAR_STATUSES = Object.freeze(["owned", "ready", "wishlist", "consumed"]);
export const VISIBILITIES = Object.freeze(["public", "followers", "private"]);

/** @typedef {"red"|"white"|"rose"|"orange"|"sparkling"} WineType */
/** @typedef {"owned"|"ready"|"wishlist"|"consumed"} CellarStatus */
/** @typedef {"public"|"followers"|"private"} Visibility */

/**
 * @typedef {Object} Wine
 * @property {string} id
 * @property {string} name
 * @property {string} [producer]
 * @property {number|null} vintage
 * @property {WineType} type
 * @property {string} [country]
 * @property {string} [region]
 * @property {string} [image]
 * @property {number|null} rating
 * @property {number} ratingCount
 * @property {string[]} aromas
 * @property {string[]} styles
 * @property {string[]} pairings
 * @property {string} [description]
 */

/**
 * @typedef {Object} Record
 * @property {string} id
 * @property {string} userId
 * @property {string} wineId
 * @property {Wine} wineSnapshot
 * @property {number|null} rating
 * @property {string[]} aromas
 * @property {string[]} tastes
 * @property {string[]} pairings
 * @property {string} location
 * @property {string} note
 * @property {number} finish
 * @property {Visibility} visibility
 * @property {string} photoUrl
 * @property {string} drankAt
 * @property {string} createdAt
 */

/**
 * @typedef {Object} CellarItem
 * @property {string} id
 * @property {string} userId
 * @property {string} wineId
 * @property {Wine} wineSnapshot
 * @property {CellarStatus} status
 * @property {number} quantity
 * @property {number|null} purchasePrice
 * @property {string} purchasedAt
 * @property {string} drinkFrom
 * @property {string} drinkUntil
 * @property {string|null} sourceRecordId
 * @property {string} createdAt
 * @property {string} updatedAt
 */

/**
 * @typedef {Object} TasteProfile
 * @property {string} id
 * @property {string} userId
 * @property {{fruitiness:number, acidity:number, tannin:number, minerality:number, oak:number, finish:number}} axes
 * @property {string} title
 * @property {string} summary
 * @property {string[]} preferredStyles
 * @property {string[]} recommendedRegions
 * @property {string[]} recommendedWineIds
 * @property {number} sampleSize
 * @property {string} computedAt
 */

/**
 * @typedef {Object} DiscoverySection
 * @property {string} id
 * @property {"featured"|"moods"|"ranking"|"regions"|"recommendations"} kind
 * @property {string} title
 * @property {string} [subtitle]
 * @property {boolean} seeAll
 * @property {Array<Object>} items
 */

const LEGACY_TYPE_MAP = Object.freeze({
  "赤": "red",
  "白": "white",
  "ロゼ": "rose",
  "オレンジ": "orange",
  "泡": "sparkling",
});

const makeSlug = (value) => String(value || "wine")
  .normalize("NFKD")
  .toLowerCase()
  .replace(/[^a-z0-9\u3040-\u30ff\u3400-\u9fff]+/g, "-")
  .replace(/^-|-$/g, "") || "wine";

const asArray = (value) => Array.isArray(value) ? value.filter(Boolean).map(String) : [];
const optionalNumber = (value) => value === null || value === undefined || value === "" ? null : Number(value);
const asIso = (value, fallback) => {
  if (!value) return fallback;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed.toISOString();
};

export const createId = (prefix = "item") => {
  const random = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${random}`;
};

/** @returns {Wine} */
export function createWine(input = {}) {
  const type = WINE_TYPES.includes(input.type) ? input.type : (LEGACY_TYPE_MAP[input.type] || "red");
  const vintage = optionalNumber(input.vintage);
  const rating = optionalNumber(input.rating);
  return {
    id: String(input.id || createId("wine")),
    name: String(input.name || "名称未設定のワイン"),
    producer: String(input.producer || ""),
    vintage: Number.isFinite(vintage) ? vintage : null,
    type,
    country: String(input.country || ""),
    region: String(input.region || ""),
    image: String(input.image || input.photoUrl || ""),
    rating: Number.isFinite(rating) ? Math.max(0, Math.min(5, rating)) : null,
    ratingCount: Math.max(0, Number(input.ratingCount) || 0),
    aromas: asArray(input.aromas ?? input.aroma),
    styles: asArray(input.styles ?? input.tastes),
    pairings: asArray(input.pairings ?? (input.pairing ? [input.pairing] : [])),
    description: String(input.description || ""),
  };
}

/** @returns {Record} */
export function createRecord(input = {}, { now = new Date().toISOString() } = {}) {
  const wine = createWine(input.wineSnapshot || input.wine || input);
  const finish = Math.max(1, Math.min(10, Number(input.finish) || 5));
  const visibility = VISIBILITIES.includes(input.visibility) ? input.visibility : "public";
  const rating = optionalNumber(input.rating);
  return {
    id: String(input.id || createId("record")),
    userId: String(input.userId || "local-user"),
    wineId: String(input.wineId || wine.id),
    wineSnapshot: { ...wine, id: String(input.wineId || wine.id) },
    rating: Number.isFinite(rating) ? Math.max(0, Math.min(5, rating)) : null,
    aromas: asArray(input.aromas ?? input.aroma ?? wine.aromas),
    tastes: asArray(input.tastes ?? input.styles ?? wine.styles),
    pairings: asArray(input.pairings ?? (input.pairing ? [input.pairing] : wine.pairings)),
    location: String(input.location || ""),
    note: String(input.note || ""),
    finish,
    visibility,
    photoUrl: String(input.photoUrl || input.image || wine.image || ""),
    drankAt: asIso(input.drankAt, now),
    createdAt: asIso(input.createdAt, now),
  };
}

/** @returns {CellarItem} */
export function createCellarItem(input = {}, { now = new Date().toISOString() } = {}) {
  const wine = createWine(input.wineSnapshot || input.wine || input);
  const status = CELLAR_STATUSES.includes(input.status) ? input.status : "owned";
  const purchasePrice = optionalNumber(input.purchasePrice);
  return {
    id: String(input.id || createId("cellar")),
    userId: String(input.userId || "local-user"),
    wineId: String(input.wineId || wine.id),
    wineSnapshot: { ...wine, id: String(input.wineId || wine.id) },
    status,
    quantity: Math.max(0, Math.floor(Number(input.quantity) || (status === "wishlist" ? 0 : 1))),
    purchasePrice: Number.isFinite(purchasePrice) ? Math.max(0, purchasePrice) : null,
    purchasedAt: String(input.purchasedAt || ""),
    drinkFrom: String(input.drinkFrom || ""),
    drinkUntil: String(input.drinkUntil || ""),
    sourceRecordId: input.sourceRecordId ? String(input.sourceRecordId) : null,
    createdAt: asIso(input.createdAt, now),
    updatedAt: asIso(input.updatedAt, now),
  };
}

/**
 * Convert a legacy record from `INITIAL_RECORDS` into the canonical contract.
 */
export function normalizeLegacyRecord(legacy, userId = "local-user", index = 0) {
  const wineId = `legacy-wine-${legacy.id ?? makeSlug(legacy.name)}-${index}`;
  const now = new Date(2026, 5, Math.max(1, 28 - index * 7), 12).toISOString();
  const wine = createWine({
    id: wineId,
    name: legacy.name,
    type: legacy.type,
    aromas: legacy.aroma,
    pairings: legacy.pairing ? [legacy.pairing] : [],
  });
  return createRecord({
    id: `legacy-record-${legacy.id ?? index}`,
    userId,
    wineId,
    wineSnapshot: wine,
    aromas: legacy.aroma,
    pairing: legacy.pairing,
    note: legacy.note,
    finish: legacy.finish,
    drankAt: now,
    createdAt: now,
  }, { now });
}

export function legacyRecordsToCanonical(legacyRecords = [], userId = "local-user") {
  const records = legacyRecords.map((record, index) => normalizeLegacyRecord(record, userId, index));
  const wines = records.map((record) => record.wineSnapshot);
  const cellarItems = records.map((record) => createCellarItem({
    id: `legacy-cellar-${record.id}`,
    userId,
    wineId: record.wineId,
    wineSnapshot: record.wineSnapshot,
    status: "consumed",
    quantity: 0,
    sourceRecordId: record.id,
    createdAt: record.createdAt,
    updatedAt: record.createdAt,
  }, { now: record.createdAt }));
  return { wines, records, cellarItems };
}
