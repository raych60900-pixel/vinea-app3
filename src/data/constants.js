export const AROMA_TAGS = [
  "カシス", "スミレ", "革", "火打石", "白い花", "蜂蜜", "杏", "土", "黒胡椒",
  "ハーブ", "ミネラル", "樽香", "熟した苺", "柑橘", "紅茶",
];

export const FAVORITE_VARIETALS = [
  "ピノ・ノワール", "シャルドネ", "カベルネ・ソーヴィニヨン", "シラー", "ネッビオーロ",
  "サンジョヴェーゼ", "リースリング", "ガメイ", "テンプラニーリョ", "甲州",
];

export const FAVORITE_REGIONS = [
  "ブルゴーニュ", "ボルドー", "シャンパーニュ", "ピエモンテ", "トスカーナ",
  "ナパ・ヴァレー", "ラインガウ", "リオハ", "山梨", "北海道",
];

export const WINE_TYPE_OPTIONS = ["赤", "白", "ロゼ", "オレンジ", "泡"];

export const ENJOYMENT_STYLES = [
  "静かなワインバーで", "友人と語らいながら", "料理とのペアリングを楽しむ",
  "一人でじっくり", "自然派・生産者の物語込みで", "コスパ重視で気軽に",
];

export const WINE_HISTORY_OPTIONS = [
  { value: "under1", label: "1年未満" },
  { value: "1to3", label: "1〜3年" },
  { value: "3to10", label: "3〜10年" },
  { value: "over10", label: "10年以上" },
];

export const INITIAL_RECORDS = [
  {
    id: 1,
    name: "Barolo Serralunga 2018",
    color: "#4A1220",
    type: "赤",
    aroma: ["革", "スミレ", "土"],
    pairing: "ポルチーニのリゾット",
    note: "最初は硬いのに、30分後にふっと花が開いた。待つことも味のうちだと思った夜。",
    finish: 9,
    date: "6月28日",
  },
  {
    id: 2,
    name: "Chablis 1er Cru 2022",
    color: "#D8C46A",
    type: "白",
    aroma: ["火打石", "柑橘", "ミネラル"],
    pairing: "牡蠣のオイル漬け",
    note: "海辺の石を舐めたような冷たさ。静かな月曜にちょうどいい緊張感。",
    finish: 6,
    date: "6月21日",
  },
  {
    id: 3,
    name: "ナイアガラ オレンジ 2023",
    color: "#C97B3D",
    type: "オレンジ",
    aroma: ["杏", "蜂蜜", "紅茶"],
    pairing: "白カビチーズと胡桃",
    note: "懐かしい葡萄棚の匂い。祖父の家の縁側を思い出して、少し泣きそうになった。",
    finish: 8,
    date: "6月14日",
  },
];

export const SAMPLE_USERS = [
  {
    id: "a",
    name: "槙",
    region: "京都",
    stance: "まずは月に一度、静かに飲める人",
    aroma: ["革", "土", "紅茶", "スミレ"],
    lastNote: "枯れた薔薇の香りがするワインばかり選んでしまう。若い果実より、時間の匂いが好き。",
    records: 84,
  },
  {
    id: "b",
    name: "澄川",
    region: "東京・清澄白河",
    stance: "ラベルはまだ決めたくない",
    aroma: ["火打石", "ミネラル", "柑橘", "白い花"],
    lastNote: "シャブリの冷たさは孤独に似ていて、でも嫌いじゃない。牡蠣がいれば尚よし。",
    records: 132,
  },
  {
    id: "c",
    name: "ほたる",
    region: "長野",
    stance: "友情から始まる何かを信じたい",
    aroma: ["杏", "蜂蜜", "熟した苺", "紅茶"],
    lastNote: "自然派の濁りが好き。整いすぎたものより、揺らぎのある味に心が動く。",
    records: 47,
  },
  {
    id: "d",
    name: "冬吾",
    region: "札幌",
    stance: "語れる相手がいれば、それで十分",
    aroma: ["黒胡椒", "革", "樽香", "カシス"],
    lastNote: "雪の日のシラーは暖房より効く。今年の冬に飲むべき一本を探している。",
    records: 205,
  },
];

export const COMMUNITIES = [
  { id: 1, name: "自然派ワインの会", members: 318, desc: "亜硫酸最少・野生酵母・濁りを愛でる。今月のテーマは「揺らぎ」。", premium: true },
  { id: 2, name: "ワイン × 読書", members: 142, desc: "一冊と一本を持ち寄る静かな夜会。感想は翌朝でも構いません。", premium: true },
  { id: 3, name: "今夜のペアリング", members: 561, desc: "冷蔵庫の余り物から名合わせを生む実験室。写真投稿歓迎。", premium: true },
  { id: 4, name: "はじまりの一杯", members: 890, desc: "入門者のための質問箱。恥ずかしい質問ほど歓迎されます。", premium: false },
];

export const GROUP_THEME_TAGS = [
  ...FAVORITE_VARIETALS,
  ...FAVORITE_REGIONS,
  "ナチュール", "初心者歓迎", "ワインバー巡り", "産地研究", "1万円以下のワイン", "泡好き",
];

export const OFFICIAL_COMMUNITIES = [
  {
    id: "official-welcome",
    name: "Vinèaへようこそ",
    description: "はじめての方の受け皿です。自己紹介や、使い方の疑問をどうぞ。",
    theme: ["初心者歓迎"],
  },
  {
    id: "official-beginner-lounge",
    name: "ワイン初心者ラウンジ",
    description: "品種や選び方など、最初の疑問を気軽に話せる場所。",
    theme: ["初心者歓迎"],
  },
  {
    id: "official-first-tasting",
    name: "はじめてのワイン会",
    description: "オフラインのワイン会に興味が出てきたら、まずはここから。",
    theme: ["初心者歓迎", "ワインバー巡り"],
  },
  {
    id: "official-monthly-theme",
    name: "今月のテーマワイン",
    description: "運営が選ぶ一本をきっかけに、感想を持ち寄る月替わりの場。",
    theme: ["産地研究"],
  },
];

export const EVENT_PAYMENT_OPTIONS = [
  { value: "free", label: "無料" },
  { value: "onsite", label: "現地払い" },
  { value: "external", label: "主催者側で外部決済" },
];

export const EVENT_AREA_SUGGESTIONS = [
  "東京", "大阪", "京都", "名古屋", "福岡", "札幌", "神戸", "横浜", "オンライン",
];

export const OFFICIAL_EVENTS = [
  {
    id: "official-event-beginner-tasting",
    title: "公式・はじめてのワイン会",
    description: "初心者ラウンジから生まれた公式テイスティング会。緊張しなくて大丈夫、まずは顔合わせから始めましょう。",
    area: "東京",
    venue: "追ってご案内します（会場未定）",
    capacity: 12,
    requirements: "ワイン初心者・経験不問",
    byoRules: "持ち込み不要（当日ワインを用意します）",
    budget: "4,000円前後",
    paymentMethod: "onsite",
    paymentNote: "",
    theme: ["初心者歓迎"],
    offsetDays: 14,
  },
  {
    id: "official-event-monthly-theme",
    title: "公式・今月のテーマワイン会",
    description: "運営が選ぶ一本を囲んで感想を語り合う月例会。オンラインなので気軽に参加できます。",
    area: "オンライン",
    venue: "オンライン開催（参加者にZoomリンクを共有します）",
    capacity: 20,
    requirements: "特になし",
    byoRules: "各自お好きな一杯をご用意ください",
    budget: "参加無料",
    paymentMethod: "free",
    paymentNote: "",
    theme: ["産地研究"],
    offsetDays: 21,
  },
];

export const WINE_EVENTS = [
  { id: "event-1", kind: "試飲会", date: "7月19日", title: "自然派ワインの会・夏の白", place: "神戸・元町", capacity: 16 },
  { id: "event-2", kind: "オフ会", date: "7月27日", title: "一冊と一本を持ち寄る夜", place: "東京・清澄白河", capacity: 12 },
];

export const BUSINESS_CATEGORIES = [
  "ワインショップ", "インポーター", "ワイナリー", "ワインバー", "レストラン",
  "ワインスクール", "酒販店", "ホテル・イベント事業者", "その他",
];

export const BUSINESS_POST_TYPES = [
  { value: "wine_intro", label: "ワイン紹介" },
  { value: "producer_intro", label: "生産者紹介" },
  { value: "tasting_note", label: "テイスティングノート" },
  { value: "region_guide", label: "産地解説" },
  { value: "event_announcement", label: "イベント告知" },
  { value: "story", label: "ワインの背景ストーリー" },
];

export const PROMO_WARNING_KEYWORDS = [
  "セール", "今だけ", "残りわずか", "sale", "限定", "激安", "割引", "特価",
];

export const EVENT_KIND_LABELS = {
  official: "公式ワイン会",
  community: "コミュニティ発のワイン会",
  business: "事業者主催のワイン会",
  user: "ユーザー主催のワイン会",
};

export const OPEN_CHATS = [
  {
    id: "official-beginner", name: "はじめてのワイン相談室", type: "official", members: 8,
    desc: "品種や選び方など、最初の疑問を気軽に話す公式チャット。", tags: ["初心者", "質問"], recommended: true,
    participants: [{ id: "a", name: "槙", mutual: true }, { id: "b", name: "澄川", mutual: false }],
  },
  {
    id: "official-pairing", name: "今夜のペアリング", type: "official", members: 10,
    desc: "今夜の料理に合う一本をみんなで考える公式チャット。", tags: ["料理", "ペアリング"], recommended: true,
    participants: [{ id: "c", name: "ほたる", mutual: true }, { id: "d", name: "冬吾", mutual: false }],
  },
  {
    id: "private-orange", name: "オレンジワインの余韻", type: "personal", access: "password", password: "amber8", members: 6,
    desc: "醸しの香りと静かな余韻について話す少人数チャット。", tags: ["オレンジ", "醸し"], recommended: true,
    participants: [{ id: "c", name: "ほたる", mutual: true }, { id: "b", name: "澄川", mutual: false }],
  },
  {
    id: "private-old-vintage", name: "古酒を待つ夜", type: "personal", access: "knock", members: 4,
    desc: "熟成した香りや、開くまでの時間をゆっくり語る部屋。", tags: ["古酒", "熟成"], recommended: false,
    participants: [{ id: "a", name: "槙", mutual: true }, { id: "d", name: "冬吾", mutual: true }],
  },
  {
    id: "private-local", name: "神戸で一杯", type: "personal", access: "knock", members: 2,
    desc: "神戸周辺のワインバー情報を交換する準備中の部屋。", tags: ["神戸", "ワインバー"], recommended: false,
    participants: [{ id: "b", name: "澄川", mutual: false }],
  },
];
