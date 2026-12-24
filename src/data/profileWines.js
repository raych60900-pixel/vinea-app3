export const TYPE_TO_LEGACY = { red: "赤", white: "白", rose: "ロゼ", orange: "オレンジ", sparkling: "泡" };

const canonicalCellarToView = (item) => {
  const wine = item.wineSnapshot || {};
  return {
    ...item,
    name: wine.name || "名称未設定のワイン",
    image: wine.image || "",
    rating: wine.rating,
    reviews: wine.ratingCount,
    region: [wine.country, wine.region].filter(Boolean).join(" / ") || "産地未設定",
    type: TYPE_TO_LEGACY[wine.type] || wine.type || "赤",
    price: item.purchasePrice,
    purchaseDate: item.purchasedAt || "—",
    ready: item.status === "ready" || Boolean(item.drinkFrom),
    wishlist: item.status === "wishlist",
    status: item.status === "consumed" ? "finished" : item.status,
    tags: item.status === "ready" ? ["自宅セラー", "飲み頃"] : item.status === "wishlist" ? ["飲みたいリスト"] : ["自宅セラー"],
  };
};

export function selectProfileWines(userId, firestorePosts, localData) {
  // Empty snapshots also represent the deletion of the last post.
  const records = firestorePosts
    .filter((post) => userId && post.userId === userId)
    .map((post) => ({
      id: post.id,
      name: post.name || "名称未設定のワイン",
      color: post.color || "#4A1220",
      type: post.type || "赤",

      status: post.status || "finished",

      aroma: post.aromas || post.aroma || [],
      flavors: post.tastes || post.flavors || [],
      pairings: post.pairings || [],
      location: post.location || "",
      note: post.note || "",
      finish: Number(post.finish) || 0,
      rating: Number(post.rating) || 0,
      visibility: post.visibility || "public",
      photo: post.photoUrl || post.image || post.photo || "",
      image: post.photoUrl || post.image || post.photo || "",
      date: post.createdAt?.toDate
        ? post.createdAt.toDate().toLocaleDateString("ja-JP")
        : "今日",
    }));

  // Older clients stored a consumed copy of each post (including demo posts).
  // Keep independently saved inventory, even when linked to a tasting.
  const cellarItems = userId && localData?.userId === userId
    ? localData.cellarItems
        .filter((item) => !(item.status === "consumed" && item.sourceRecordId))
        .map(canonicalCellarToView)
    : [];

  return { records, cellarItems };
}
