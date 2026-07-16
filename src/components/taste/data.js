import bottleWhite from "../../assets/generated/bottle-burgundy-white.png";
import bottleRed from "../../assets/generated/bottle-pinot-red.png";

export const tasteAxisMeta = [
  { key: "fruitiness", label: "果実味" },
  { key: "acidity", label: "酸味" },
  { key: "tannin", label: "タンニン" },
  { key: "minerality", label: "ミネラル感", shortLabel: "ミネラル感" },
  { key: "oak", label: "樽香" },
  { key: "finish", label: "余韻" },
];

export const recommendationCatalog = [
  {
    id: "wine-burgundy-2019",
    name: "ドメーヌ・ルフレーヴ プルゴーニュ ブラン 2020",
    country: "フランス",
    region: "ブルゴーニュ",
    rating: 4.7,
    ratingCount: 189,
    image: bottleWhite,
  },
  {
    id: "wine-california-2018",
    name: "ドメーヌ・タカヒコ ナナツモリ ピノ・ノワール 2021",
    country: "日本",
    region: "北海道",
    rating: 4.6,
    ratingCount: 76,
    image: bottleRed,
  },
];

