# Vinèa UI 精密刷新 実装計画

## 1. ゴール

5枚の参照モックを基準に、現行機能を失わず、React + Tailwind CSSで明色のQuiet Luxury UIへ刷新する。実装は画面ごとに分割するが、共通トークン・シェル・データ契約を先に固定し、ワーカー間のファイル競合を避ける。

## 2. 実装方針

- 参照仕様: `docs/design-spec.md`
- 基準viewport: 393 × 852 px
- React Routerは必須ではない。現行の状態遷移を維持する場合も、画面IDと遷移契約を先に定義する。
- Tailwindのthemeへ色、font、radius、shadow、motionを登録する。
- 画面固有のマジックナンバーを減らし、共通UI primitiveを使う。
- 写真素材だけをimage-to-imageで生成し、アイコン・グラフ・装飾線はSVGで実装する。
- 既存localStorageキーとの後方互換を維持する。
- 全画面の最終判定はBrowser Useのスクリーンショットで行う。

## 3. 依存順

```text
P0 仕様確定
 ├─ P1 Tailwind / tokens / fonts
 ├─ P2 素材生成
 └─ P3 データ・遷移契約
       ↓
P4 共通アプリシェル / UI primitive
       ↓
P5〜P9 5画面を並列実装
       ↓
P10 現行の認証・オンボーディング・集う・設定との統合
       ↓
P11 アニメーション / a11y / responsive
       ↓
P12 Browser Use visual QA → 修正ループ
       ↓
P13 build / regression / handoff
```

P1、P2、P3は互いに独立して並行可能。P5〜P9はP4完了後に並行可能。

## 4. TODO

### P0 — 仕様凍結

- [x] 5枚のPNGを原寸確認
- [x] 画面マッピング作成
- [x] 基準viewportと概算画面境界を定義
- [x] 色、フォント、余白、角丸、ナビ、カードを定義
- [x] 必要素材一覧と状態マトリクスを定義
- [x] ブランド名を `Vinèa` のままにするか `Vinoria` へ寄せるか決定
- [x] 下部ナビに「集う」を残すか決定
- [x] 現行「余韻」入力を投稿画面へ残す位置を承認

成果物:

- `docs/design-spec.md`

### P1 — Tailwind・フォント・token基盤

担当ワーカーの所有ファイル:

- `package.json`
- `tailwind.config.*`
- `postcss.config.*`
- `src/index.css`
- `src/main.jsx`
- `index.html`

TODO:

- [x] Tailwind CSSを導入
- [x] design-specの色をsemantic token化
- [x] font family、font size、radius、shadow、z-index、motionをtheme登録
- [x] safe-area、viewport、scrollbar、focus-visible、reduced-motionを定義
- [x] Google Fontsのpreconnectと読み込みを設定
- [x] インラインstyleとの移行期間に壊れないCSS resetを確認
- [x] `npm run build`を通す

完了条件:

- Tailwind classが利用可能
- 既存画面が一時的にでも表示可能
- token値がdesign-specと一致

### P2 — 画像・アイコン素材

担当ワーカーの所有範囲:

- `src/assets/generated/**`
- `src/assets/icons/**`

TODO:

- [x] imagegenで発見用写真群を生成
- [x] imagegenでスキャン背景を生成
- [x] imagegenで投稿プレビューを生成
- [x] imagegenでセラー用写真を生成
- [x] imagegenでテイストプロフィール用写真・テクスチャを生成
- [ ] 単体ボトルを透過処理
- [ ] 写真を表示寸法の2倍程度へリサイズ・WebP化
- [x] SVG線画アイコンセットを作成
- [x] 全素材に用途が分かるファイル名とalt方針を付与

完了条件:

- 参照画像のcropと色温度を再現できる素材が揃う
- 透過素材に白縁・背景残りがない
- UI側が固定パスでimport可能

### P3 — データモデルと画面契約

担当ワーカーの所有範囲:

- `src/data/**`
- `src/services/**`
- `src/hooks/**`
- 型定義を導入する場合は `src/types/**`

TODO:

- [x] Wine、Record、CellarItem、TasteProfile、DiscoverySectionの構造を定義
- [x] 現行レコードを新Wine/Recordモデルへ変換
- [x] 発見、スキャン、投稿、セラー、推薦のfixtureを用意
- [x] localStorage read/writeをUIから分離
- [x] 旧 `vinea.accounts` / `vinea.session` の互換読み込みを維持
- [x] 投稿保存→セラー/記録へ反映するデータフローを定義
- [x] スキャン→投稿下書き/セラー追加の遷移を定義
- [x] 味覚プロフィールを記録から算出するselectorを定義
- [x] プラン、フォロー、安全制限の既存ロジックを保持

完了条件:

- 各画面ワーカーがprops契約だけで独立実装できる
- fixtureと永続化の形が一致

### P4 — 共通シェルとUI primitive

担当ワーカーの所有範囲:

- `src/App.jsx`
- `src/components/layout/**`
- `src/components/ui/**`
- 既存 `src/components/ui.jsx` の移行

TODO:

- [x] 393px基準のResponsiveAppFrame
- [x] SafeAreaHeader
- [x] BottomNavigation
- [x] 中央投稿ボタン
- [x] PageScrollArea
- [x] SectionHeader / SeeAll
- [ ] Card / WineCard / PhotoTile
- [x] SearchField / Input / Textarea
- [x] Chip / Rating / Button
- [x] Modal / BottomSheet / Toast
- [x] Empty / Loading / Error state
- [x] SVG Icon wrapper
- [x] active tabと画面遷移を一元化

完了条件:

- 画面ワーカーが共通シェルを編集せず実装できる
- 375、393、430pxでナビやsafe-areaが崩れない

### P5 — 発見画面

所有ファイル:

- `src/components/Discover.jsx`
- `src/components/discover/**`

TODO:

- [x] ヘッダー・通知
- [x] 検索欄
- [x] フィルターチップ
- [x] おすすめ大型カード
- [x] 気分タイル横スクロール
- [x] 人気ランキング
- [x] 産地タイル
- [x] 検索/フィルター/0件/loading状態
- [x] 現行の共鳴・フォロー・乾杯への導線を新UIへ統合
- [x] mock-01とのBrowser Use比較

完了条件:

- mock-01の主要境界が±4px以内
- 名前検索禁止など既存仕様を侵害しない

### P6 — ラベルスキャン

所有ファイル:

- `src/components/LabelScan.jsx`
- `src/components/scanner/**`

TODO:

- [x] カメラ/デモ背景
- [x] 閉じる・フラッシュ
- [x] スキャンフレームとアニメーション
- [x] 権限/起動/認識中/成功/失敗状態
- [x] 結果ボトムシート
- [x] 記録下書きへ渡す
- [x] セラー追加
- [x] 詳細表示
- [x] mock-02とのBrowser Use比較

完了条件:

- 権限なしでもデモ可能
- 主要CTAが投稿・セラーへ正しく接続

### P7 — 投稿作成

所有ファイル:

- `src/components/Post.jsx`
- `src/components/post/**`

TODO:

- [x] 写真カードと変更
- [x] ワイン検索
- [x] 星評価
- [x] 香り/味わい/ペアリングチップ
- [x] 場所
- [x] 感想/文字数
- [x] Vinèa固有の余韻入力
- [x] 公開範囲
- [x] validation、送信中、成功
- [x] スキャン結果からのprefill
- [x] 保存後に記録・セラー・味覚へ反映
- [x] mock-03とのBrowser Use比較

完了条件:

- 再読み込み後も投稿が残る
- 既存の香りタグ上限・余韻値が失われない

### P8 — マイセラー

所有ファイル:

- `src/components/Cellar.jsx`
- `src/components/cellar/**`

TODO:

- [x] 統計カード
- [x] 4状態タブ
- [x] sort/filter
- [x] ワイン行
- [x] 三点メニュー
- [x] 追加CTA
- [x] 空状態
- [ ] 在庫/価格/購入日の編集
- [x] mock-04とのBrowser Use比較

完了条件:

- タブ、sort、filterで表示が整合
- セラー追加と投稿保存が即時反映

### P9 — テイストプロフィール

所有ファイル:

- `src/components/TasteProfile.jsx`
- `src/components/taste/**`

TODO:

- [x] 診断カード
- [x] 6軸SVGレーダー
- [x] 数値バー
- [x] スタイルチップ
- [x] 産地チップ
- [x] 次に好きそうなワイン2列
- [x] データ不足/解析中/推薦なし状態
- [x] プロフィールからの導線
- [x] mock-05とのBrowser Use比較

完了条件:

- 記録データ変更で診断が更新
- SVGが375〜430pxで歪まない

### P10 — 既存画面との統合

所有は統合ワーカーのみ。画面ワーカー完了後に開始する。

TODO:

- [x] Authを明色themeへ適合
- [x] Onboardingを新ブランドshellへ適合
- [x] Community「集う」を最終ナビへ接続
- [x] ProfileへTasteProfile導線を追加
- [x] Profile編集・設定の既存機能を維持
- [x] 通知、ブロック、非表示、料金導線を維持
- [x] safety restrictionとpremium表示を回帰確認
- [x] 未認証時に背面本体をレンダーしない構造へ整理

完了条件:

- 既存機能の削除がない
- 全主要画面へ戻れる

### P11 — モーション・アクセシビリティ・responsive

TODO:

- [x] design-spec記載のmotionを実装
- [x] reduced-motion対応
- [x] focus-visible
- [x] 44pxタップ領域
- [x] semantic heading/label/button
- [x] modal focus管理とEscape
- [x] 画像alt
- [x] 色コントラスト
- [ ] 375 / 393 / 430px確認
- [x] iOS safe-areaと100dvh確認

### P12 — Browser Use Visual QA / PDCA

画面ごとに以下を繰り返す。

1. 393 × 852へviewport設定
2. 対象状態を表示
3. Browser Useでスクリーンショット
4. 参照モックから正規化した画面領域と比較
5. 差分を「位置 / サイズ / 色 / typography / crop / state」に分類
6. 元の担当ワーカーへ具体的な修正依頼
7. buildとスクリーンショットを再確認
8. 合格基準まで反復

必須撮影:

- [ ] 発見 default / filter / search 0件
- [ ] スキャン scanning / success / error
- [ ] 投稿 empty / filled / error
- [ ] セラー4タブ / empty / filter
- [ ] テイスト complete / insufficient-data
- [ ] 375px / 393px / 430px
- [x] コンソールerror 0件

### P13 — 最終検証

- [x] `npm run build`
- [x] 初回サインアップ→オンボーディング→各タブ
- [ ] ログイン→保存データ復元
- [x] 投稿→セラー→テイスト更新
- [x] スキャン→投稿下書き
- [x] スキャン→セラー追加
- [x] フォロー・乾杯
- [x] オプチャ参加・作成・非表示・ブロック
- [x] プロフィール・認証情報・通知変更
- [x] ページ再読み込み後の永続化
- [x] 画像404、フォントFOIT、layout shiftを確認

### P13 監査記録（2026-07-16）

- production build: Vite 6.4.3、91 modules、成功
- dependency lock: `npm ls --depth=0` 成功。`package.json` と `package-lock.json` の直下依存宣言一致
- static import audit: `src` 配下78ファイル、相対importと画像参照の欠損0件
- storage audit: 旧accounts/session読込、v1 migration、投稿、スキャン下書き、セラー追加、味覚selector、安全制限をmemory storageで確認
- clean Browser Use: 新規originでサインアップ、3段階オンボーディング、セラー/探す/投稿/集う/私の5タブを完走。白画面0件
- persistence: スキャン追加と投稿保存が再読み込み後も復元。スキャン結果の投稿prefillも確認
- profile/settings: 設定カテゴリ表示と通知スイッチ保存を確認
- console: error / warn 0件
- 未完了のチェック項目は、実装未完または今回の監査で合格証跡を取得していないため継続扱い

## 5. ワーカー分割と衝突防止

| ワーカー | 担当 | 開始条件 | 編集禁止 |
|---|---|---|---|
| Foundation | P1 | P0完了 | 各画面コンポーネント |
| Assets | P2 | P0完了 | JSX、データモデル |
| Data | P3 | P0完了 | 画面style、App shell |
| Shell | P4 | P1/P3完了 | 各画面内部 |
| Discover | P5 | P2/P4完了 | App、他画面 |
| Scanner | P6 | P2/P3/P4完了 | App、他画面 |
| Post | P7 | P2/P3/P4完了 | App、他画面 |
| Cellar | P8 | P2/P3/P4完了 | App、他画面 |
| Taste | P9 | P2/P3/P4完了 | App、他画面 |
| Integration | P10 | P5〜P9完了 | 参照素材の再生成 |
| QA | P11〜P13 | P10完了 | 仕様を無断変更しない |

同じファイルを複数ワーカーが同時編集しない。修正は最初にそのファイルを担当したワーカーへ返す。

## 6. レビューゲート

### Gate A — 基盤

- token、フォント、viewport、ナビ方針が確定
- Tailwind build成功

### Gate B — 各画面

- 通常状態が参照に近い
- 状態マトリクスを実装
- 既存データ契約と接続

### Gate C — 統合

- 全タブ遷移
- 永続化
- 既存Community/Profile/Auth回帰

### Gate D — 完了

- 5画面visual QA合格
- console error 0
- production build成功
- 主要ユーザーフロー完走

## 7. 既知のリスク

- 参照はAI生成画像のため、小さな文字、星の個数、ボトルラベルに不整合がある。意味的に正しいUIを優先する。
- 参照はプレゼン合成で画面に遠近歪みがある。393 × 852へ正規化して比較する。
- `Vinoria`と`Vinèa`、ナビ構成の差は先に決めないと全画面修正になる。
- 現行AGENTS.mdの「インラインstyleのみ」と今回の「Tailwind CSS」は競合する。今回の明示要件を優先するが、移行方針をFoundationワーカーが一元管理する。
- 写真生成を画面実装と同時進行するとcrop差分が増える。P2素材を承認してから画面の最終QAへ進む。
