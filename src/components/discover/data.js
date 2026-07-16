import stillLife from "../../assets/generated/wine-still-life.png";
import moodRed from "../../assets/generated/mood-red.png";
import moodWhite from "../../assets/generated/mood-white.png";
import moodSparkling from "../../assets/generated/mood-sparkling.png";
import moodRose from "../../assets/generated/mood-rose.png";
import bottleOpus from "../../assets/generated/bottle-opus-style.png";
import bottleBurgundyWhite from "../../assets/generated/bottle-burgundy-white.png";
import bottleSparkling from "../../assets/generated/bottle-sparkling.png";
import regionBordeaux from "../../assets/generated/region-bordeaux.png";
import regionBurgundy from "../../assets/generated/region-burgundy.png";
import regionTuscany from "../../assets/generated/region-tuscany.png";
import regionNapa from "../../assets/generated/region-napa.png";

export const discoveryFilters = [
  { id: "all", label: "すべて" },
  { id: "red", label: "赤" },
  { id: "white", label: "白" },
  { id: "rose", label: "ロゼ" },
  { id: "sparkling", label: "泡" },
  { id: "under3000", label: "3,000円以下" },
];

export const recommendedWine = {
  id: "margaux-2015",
  name: "シャトー・マルゴー 2015",
  producer: "Château Margaux",
  country: "フランス",
  region: "ボルドー",
  type: "red",
  price: 128000,
  rating: 4.8,
  ratingCount: 256,
  description: "カシスやブラックチェリーの香りに、きめ細かなタンニンが調和する格別なボルドーワイン。",
  tags: ["エレガント", "果実味", "肉料理に合う"],
  image: stillLife,
};

export const moodCards = [
  { id: "mood-red", title: "じっくり\n味わいたい夜に", subtitle: "重厚な赤ワイン", image: moodRed, filter: "red" },
  { id: "mood-white", title: "すっきり\nリフレッシュしたい", subtitle: "爽やかな白ワイン", image: moodWhite, filter: "white" },
  { id: "mood-sparkling", title: "華やかに\n楽しみたい", subtitle: "スパークリング", image: moodSparkling, filter: "sparkling" },
  { id: "mood-rose", title: "軽やかに\n楽しみたい", subtitle: "やさしいロゼ", image: moodRose, filter: "rose" },
];

export const popularWines = [
  { id: "popular-red", name: "オーパス・ワン 2019", producer: "Opus One", country: "アメリカ", region: "カリフォルニア", type: "red", price: 74000, rating: 4.9, ratingCount: 312, tags: ["カシス"], image: bottleOpus },
  { id: "popular-white", name: "ドメーヌ・ルフレーヴ 2020", producer: "Domaine Leflaive", country: "フランス", region: "ブルゴーニュ", type: "white", price: 48000, rating: 4.7, ratingCount: 189, tags: ["白い花"], image: bottleBurgundyWhite },
  { id: "popular-sparkling", name: "ドン・ペリニヨン 2013", producer: "Dom Pérignon", country: "フランス", region: "シャンパーニュ", type: "sparkling", price: 36000, rating: 4.8, ratingCount: 245, tags: ["泡"], image: bottleSparkling },
];

export const regionCards = [
  { id: "bordeaux", name: "ボルドー", country: "フランス", image: regionBordeaux, gradient: "from-[#8c6c58] via-[#a88970] to-[#4d5b52]" },
  { id: "burgundy", name: "ブルゴーニュ", country: "フランス", image: regionBurgundy, gradient: "from-[#667258] via-[#87906b] to-[#473e35]" },
  { id: "tuscany", name: "トスカーナ", country: "イタリア", image: regionTuscany, gradient: "from-[#ad865c] via-[#8b7652] to-[#555841]" },
  { id: "napa", name: "ナパ・ヴァレー", country: "アメリカ", image: regionNapa, gradient: "from-[#8c765a] via-[#6c765a] to-[#3d554c]" },
];
