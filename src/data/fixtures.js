import { INITIAL_RECORDS, SAMPLE_USERS } from "./constants.js";
import { createCellarItem, createRecord, createWine, legacyRecordsToCanonical } from "./models.js";
import { selectTasteProfile } from "./selectors.js";
import wineStillLife from "../assets/generated/wine-still-life.png";
import bottleBurgundyWhite from "../assets/generated/bottle-burgundy-white.png";
import bottleCaliforniaRed from "../assets/generated/bottle-california-red.png";
import scanBottleScene from "../assets/generated/scan-bottle-scene.png";

export const FIXTURE_USER_ID = "fixture-user";

export const WINE_FIXTURES = [
  createWine({ id: "wine-margaux-2015", name: "シャトー・マルゴー 2015", producer: "Chateau Margaux", vintage: 2015, type: "red", country: "フランス", region: "ボルドー", image: wineStillLife, rating: 4.8, ratingCount: 256, aromas: ["カシス", "杉"], styles: ["エレガント", "果実味", "余韻を楽しむ"], pairings: ["牛フィレ"] }),
  createWine({ id: "wine-burgundy-2019", name: "ドメーヌ・セルヴォー ピノ・ノワール 2019", vintage: 2019, type: "red", country: "フランス", region: "ブルゴーニュ", image: bottleBurgundyWhite, rating: 4.6, ratingCount: 89, aromas: ["熟した苺", "土"], styles: ["エレガント", "バランス重視"] }),
  createWine({ id: "wine-california-2018", name: "ケンゾーエステート 紫鈴 2018", vintage: 2018, type: "red", country: "アメリカ", region: "ナパ・ヴァレー", image: bottleCaliforniaRed, rating: 4.7, ratingCount: 47, aromas: ["カシス", "樽香"], styles: ["果実味", "余韻を楽しむ"] }),
  createWine({ id: "wine-chablis-2022", name: "シャブリ プルミエ・クリュ 2022", vintage: 2022, type: "white", country: "フランス", region: "ブルゴーニュ", rating: 4.5, ratingCount: 143, aromas: ["火打石", "柑橘", "ミネラル"], styles: ["すっきり", "エレガント"] }),
];

const migrated = legacyRecordsToCanonical(INITIAL_RECORDS, FIXTURE_USER_ID);

export const RECORD_FIXTURES = migrated.records;

export const CELLAR_FIXTURES = [
  createCellarItem({ id: "cellar-margaux", userId: FIXTURE_USER_ID, wine: WINE_FIXTURES[0], status: "ready", quantity: 2, purchasePrice: 68000, purchasedAt: "2022-06-15", drinkFrom: "2025", drinkUntil: "2040" }),
  createCellarItem({ id: "cellar-burgundy", userId: FIXTURE_USER_ID, wine: WINE_FIXTURES[1], status: "owned", quantity: 3, purchasePrice: 12800, purchasedAt: "2023-03-10" }),
  createCellarItem({ id: "cellar-california", userId: FIXTURE_USER_ID, wine: WINE_FIXTURES[2], status: "owned", quantity: 1, purchasePrice: 35000, purchasedAt: "2021-11-22", drinkFrom: "2026", drinkUntil: "2036" }),
  ...migrated.cellarItems,
];

export const DISCOVERY_FIXTURE = [
  { id: "discover-featured", kind: "featured", title: "あなたへのおすすめ", seeAll: true, items: [WINE_FIXTURES[0]] },
  { id: "discover-moods", kind: "moods", title: "今夜の気分から探す", seeAll: false, items: [
    { id: "mood-red", title: "じっくり\n味わいたい夜に", subtitle: "重厚な赤ワイン", image: "/src/assets/generated/mood-red.webp", filter: { type: "red" } },
    { id: "mood-white", title: "すっきり\nリフレッシュしたい", subtitle: "爽やかな白ワイン", image: "/src/assets/generated/mood-white.webp", filter: { type: "white" } },
    { id: "mood-sparkling", title: "華やかに\n楽しみたい", subtitle: "スパークリング", image: "/src/assets/generated/mood-sparkling.webp", filter: { type: "sparkling" } },
    { id: "mood-rose", title: "軽やかに\n楽しみたい", subtitle: "やさしいロゼ", image: "/src/assets/generated/mood-rose.webp", filter: { type: "rose" } },
  ] },
  { id: "discover-ranking", kind: "ranking", title: "人気のワイン", seeAll: true, items: WINE_FIXTURES.slice(0, 3) },
  { id: "discover-regions", kind: "regions", title: "注目の産地", seeAll: true, items: [
    { id: "bordeaux", name: "ボルドー", country: "フランス", image: "/src/assets/generated/region-bordeaux.webp" },
    { id: "burgundy", name: "ブルゴーニュ", country: "フランス", image: "/src/assets/generated/region-burgundy.webp" },
    { id: "tuscany", name: "トスカーナ", country: "イタリア", image: "/src/assets/generated/region-tuscany.webp" },
    { id: "napa", name: "ナパ・ヴァレー", country: "アメリカ", image: "/src/assets/generated/region-napa.webp" },
  ] },
];

export const SCAN_RESULT_FIXTURE = {
  id: "scan-lagrange-2016",
  confidence: 0.94,
  image: scanBottleScene,
  wine: createWine({ id: "wine-lagrange-2016", name: "シャトー・ラグランジュ 2016", producer: "Chateau Lagrange", vintage: 2016, type: "red", country: "フランス", region: "ボルドー", rating: 4.6, ratingCount: 312, aromas: ["カシス", "杉"], styles: ["しっかりした余韻"] }),
};

export const POST_DRAFT_FIXTURE = {
  source: "scan",
  scanResultId: SCAN_RESULT_FIXTURE.id,
  wine: SCAN_RESULT_FIXTURE.wine,
  photoUrl: SCAN_RESULT_FIXTURE.image,
  rating: null,
  aromas: [...SCAN_RESULT_FIXTURE.wine.aromas],
  tastes: [...SCAN_RESULT_FIXTURE.wine.styles],
  pairings: [],
  location: "",
  note: "",
  finish: 5,
  visibility: "public",
};

export const TASTE_PROFILE_FIXTURE = selectTasteProfile(RECORD_FIXTURES, WINE_FIXTURES, FIXTURE_USER_ID, "2026-07-16T00:00:00.000Z");

export const USER_DISCOVERY_FIXTURE = SAMPLE_USERS.map((person) => ({
  ...person,
  following: false,
  follower: person.id === "a" || person.id === "c",
}));

export function createPostFixture(overrides = {}) {
  return createRecord({
    userId: FIXTURE_USER_ID,
    wine: WINE_FIXTURES[0],
    rating: 4.8,
    aromas: ["カシス", "杉"],
    tastes: ["エレガント", "果実味", "余韻を楽しむ"],
    pairings: ["牛フィレ"],
    note: "カシスやブラックチェリーの香りに、きめ細かなタンニンと長い余韻。",
    finish: 8,
    visibility: "public",
    ...overrides,
  });
}

