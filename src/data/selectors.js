import { createWine } from "./models.js";

const clamp = (value, min = 1, max = 5) => Math.round(Math.max(min, Math.min(max, value)) * 10) / 10;

const TAG_WEIGHTS = Object.freeze({
  fruitiness: new Set(["カシス", "杏", "熟した苺", "柑橘", "果実味", "ブラックチェリー"]),
  acidity: new Set(["柑橘", "白い花", "酸味", "すっきり", "エレガント"]),
  tannin: new Set(["革", "黒胡椒", "タンニン", "しっかり", "力強い"]),
  minerality: new Set(["火打石", "ミネラル", "土", "塩味"]),
  oak: new Set(["樽香", "杉", "バニラ", "スパイス", "紅茶"]),
});

const REGION_HINTS = Object.freeze({
  red: ["ボルドー", "トスカーナ"],
  white: ["ブルゴーニュ", "アルザス"],
  rose: ["プロヴァンス", "山梨"],
  orange: ["ジョージア", "山梨"],
  sparkling: ["シャンパーニュ", "ニュージーランド"],
});

const flattenTags = (record) => [
  ...(record.aromas || []),
  ...(record.tastes || []),
  ...(record.wineSnapshot?.aromas || []),
  ...(record.wineSnapshot?.styles || []),
];

/**
 * Compute the six-axis taste profile used by the taste-profile screen.
 * The selector is deterministic: the same record collection always produces
 * the same values, which keeps the radar chart stable across reloads.
 */
export function selectTasteProfile(records = [], wines = [], userId = "local-user", computedAt = new Date().toISOString()) {
  const sample = records.filter((record) => !userId || record.userId === userId || record.userId === "local-user");
  const counters = { fruitiness: 0, acidity: 0, tannin: 0, minerality: 0, oak: 0 };

  for (const record of sample) {
    for (const tag of flattenTags(record)) {
      for (const [axis, tags] of Object.entries(TAG_WEIGHTS)) {
        if (tags.has(tag)) counters[axis] += 1;
      }
    }
  }

  const denominator = Math.max(1, sample.length);
  const axes = {
    fruitiness: clamp(2.8 + counters.fruitiness / denominator * 0.8),
    acidity: clamp(2.8 + counters.acidity / denominator * 0.75),
    tannin: clamp(2.5 + counters.tannin / denominator * 0.8),
    minerality: clamp(2.6 + counters.minerality / denominator * 0.85),
    oak: clamp(2.4 + counters.oak / denominator * 0.8),
    finish: clamp(sample.length ? sample.reduce((sum, record) => sum + (Number(record.finish) || 5), 0) / sample.length / 2 : 3),
  };

  const sortedAxes = Object.entries(axes).sort((a, b) => b[1] - a[1]);
  const primary = sortedAxes[0]?.[0] || "fruitiness";
  const primaryCopy = {
    fruitiness: ["果実の表情を楽しむタイプ", "熟した果実と親しみやすい香りを軸に、余韻の変化を楽しむテイスターです。"],
    acidity: ["繊細で香りを楽しむタイプ", "華やかな香りとやさしい酸味を好み、バランス感覚に優れたテイスターです。"],
    tannin: ["骨格と深みを味わうタイプ", "タンニンと熟成の輪郭を好み、時間とともに開く一本を楽しむテイスターです。"],
    minerality: ["静かなミネラルを探すタイプ", "土地の冷たさや塩味のニュアンスに惹かれる、感覚の鋭いテイスターです。"],
    oak: ["樽とスパイスを愛するタイプ", "香ばしさと複雑なスパイス香を好む、奥行きを大切にするテイスターです。"],
    finish: ["長い余韻を待つタイプ", "飲み終えた後に残る香りと記憶を、ゆっくり味わうテイスターです。"],
  }[primary];

  const styles = [];
  if (axes.acidity >= 3.5) styles.push("エレガント", "バランス重視");
  if (axes.fruitiness >= 3.5) styles.push("果実味");
  if (axes.finish >= 3.5) styles.push("余韻を楽しむ");
  if (axes.tannin <= 3.2) styles.push("やさしい味わい");

  const knownWines = new Map(wines.map((wine) => [wine.id, createWine(wine)]));
  const recordedTypes = sample.map((record) => record.wineSnapshot?.type).filter(Boolean);
  const preferredType = recordedTypes.sort((a, b) => recordedTypes.filter((type) => type === b).length - recordedTypes.filter((type) => type === a).length)[0] || "red";
  const recommendedRegions = [...(REGION_HINTS[preferredType] || REGION_HINTS.red), "山梨", "ニュージーランド"].slice(0, 4);
  const recordedWineIds = new Set(sample.map((record) => record.wineId));
  const recommendedWineIds = [...knownWines.values()]
    .filter((wine) => !recordedWineIds.has(wine.id))
    .filter((wine) => wine.type === preferredType || wine.styles.some((style) => styles.includes(style)))
    .slice(0, 4)
    .map((wine) => wine.id);

  return {
    id: `taste-${userId}`,
    userId,
    axes,
    title: primaryCopy[0],
    summary: primaryCopy[1],
    preferredStyles: [...new Set(styles)].slice(0, 4),
    recommendedRegions,
    recommendedWineIds,
    sampleSize: sample.length,
    computedAt,
  };
}

export function selectCellarStats(items = []) {
  return items.reduce((stats, item) => {
    if (item.status === "owned" || item.status === "ready") stats.owned += item.quantity;
    if (item.status === "ready") stats.ready += item.quantity;
    if (item.status === "wishlist") stats.wishlist += 1;
    if (item.status === "consumed") stats.consumed += 1;
    return stats;
  }, { owned: 0, ready: 0, wishlist: 0, consumed: 0 });
}

export function selectAccountPolicy(account, isPremium = false) {
  const blockedByCount = Math.max(0, Number(account?.blockedByCount) || 0);
  const safetyRestricted = blockedByCount >= 5;
  return {
    safetyRestricted,
    effectivePremium: Boolean(isPremium) && !safetyRestricted,
    messagingEnabled: !safetyRestricted,
    openChatEnabled: !safetyRestricted,
    blockedByCount,
    followingUserIds: Array.isArray(account?.followingUserIds) ? account.followingUserIds : [],
    followerUserIds: Array.isArray(account?.followerUserIds) ? account.followerUserIds : [],
  };
}

