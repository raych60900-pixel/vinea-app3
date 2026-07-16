# Vinoria reference asset manifest

## 1. Reference set and scope

The five supplied references were checked at their original dimensions and matched against the shared-page order with Browser Use.

| Reference | Original size | Alpha | Screen represented |
|---|---:|---|---|
| `src/assets/references/mock-01.png` | 1448 x 1086 px | No | 発見 |
| `src/assets/references/mock-02.png` | 1448 x 1086 px | No | ラベルスキャン |
| `src/assets/references/mock-03.png` | 1448 x 1086 px | No | 投稿作成 |
| `src/assets/references/mock-04.png` | 1448 x 1086 px | No | マイセラー |
| `src/assets/references/mock-05.png` | 1448 x 1086 px | No | テイストプロフィール |

Each reference is a presentation board containing a phone mockup, not a direct full-resolution app screenshot. Asset display sizes below therefore use a **390 px-wide app viewport** as the implementation baseline and are estimates to be tuned by Browser Use screenshot comparison. Generated raster masters should be at least 2x the largest display size to allow responsive cropping.

### In-app versus presentation-only content

Only artwork visible inside the phone screen is in implementation scope. The following presentation-board elements must **not** be generated or shipped with the app:

- black iPhone shell, Dynamic Island hardware treatment, side buttons, and outer drop shadow;
- cream studio background outside the phone;
- dried flowers, glass vase, linen, stone plinths, grapes, cork, and decorative props outside the phone;
- the large left-side `Vinoria` wordmark, grape emblem, divider ornament, and Japanese screen title.

The simulated status bar inside the screen may be implemented only if visual comparison shows it belongs to the app canvas. It must be HTML/SVG, not a bitmap.

## 2. Bitmap assets to create with image-to-image

Use the reference PNG named in each row as a **style/composition reference**, not as an edit target for the whole board. Generate only the isolated photographic/texture subject. All UI text, ratings, tags, borders, and controls remain code-native.

Recommended delivery format is WebP at high quality, with a lossless PNG master retained during review. None of the planned photographic assets require alpha: opaque crops are visually correct and avoid fragile transparency around reflective glass bottles.

| ID / proposed path | Subject and composition | Reference crop | In-app use | Approx. display box at 390 px viewport | Generation master | Alpha | Reuse / constraints |
|---|---|---|---|---:|---:|---|---|
| `wine-still-life.webp` | Bordeaux bottle, half-filled red-wine glass and a few dark grapes on a walnut-brown table; warm, low-key editorial light | `mock-01` recommended card; repeated in `mock-03` photo card and `mock-04` first cellar row | 発見 hero, 投稿 photo preview, マイセラー first item | hero 168 x 184; upload 150 x 150; row 76 x 120 | 1600 x 1200 | No | Generate once with safe space around bottle/glass so 1:1, portrait, and landscape crops all work. No readable label copy; label typography can be overlaid only where necessary. |
| `mood-red.webp` | Close-up red-wine glass in a dark bar, deep garnet highlights | `mock-01`, 今夜の気分 first card | Mood card: じっくり味わいたい夜に | 108 x 144 | 800 x 1000 | No | Portrait crop, no text, no watermark. |
| `mood-white.webp` | Pale white-wine glass against softly blurred vineyard/bar light | `mock-01`, 今夜の気分 second card | Mood card: すっきりリフレッシュしたい | 108 x 144 | 800 x 1000 | No | Portrait crop, no text. |
| `mood-sparkling.webp` | Two champagne flutes with fine bubbles, black-and-gold background | `mock-01`, 今夜の気分 third card | Mood card: 華やかに楽しみたい | 108 x 144 | 800 x 1000 | No | Portrait crop; reserve lower area for HTML caption overlay. |
| `mood-rose.webp` | Rosé wine glass in warm blush light | `mock-01`, partially visible fourth mood card | Mood card: 軽やかに楽しみたい | 108 x 144 | 800 x 1000 | No | Portrait crop, no text. |
| `region-bordeaux.webp` | Bordeaux riverside/old-town skyline at golden hour | `mock-01`, 注目の産地 first card | Region tile | 112 x 86 | 900 x 600 | No | Wide crop; no baked-in region text. |
| `region-burgundy.webp` | Burgundy vineyard rows and green rolling hills | `mock-01`, 注目の産地 second card | Region tile | 112 x 86 | 900 x 600 | No | Wide crop. |
| `region-tuscany.webp` | Tuscan vineyard hills with cypress trees and warm sunset | `mock-01`, 注目の産地 third card | Region tile | 112 x 86 | 900 x 600 | No | Wide crop. |
| `region-napa.webp` | Napa Valley vineyard landscape in soft evening light | `mock-01`, partially visible fourth region card | Region tile | 112 x 86 | 900 x 600 | No | Wide crop. |
| `bottle-opus-style.webp` | Tall Bordeaux red-wine bottle, frontal pack-shot on matching warm-ivory ground | `mock-01`, 人気のワイン first item | Popular-wine compact card | 42 x 94 | 480 x 720 | No | Opaque ivory ground matching card, not a transparent bottle cutout. Do not ask image generation to spell a real label exactly. |
| `bottle-burgundy-white.webp` | Burgundy-shaped white-wine bottle, warm label, frontal editorial pack-shot | `mock-01` popular second item; `mock-04` second cellar row; `mock-05` first recommendation | Popular card, cellar row, recommendation card | max 76 x 120 | 720 x 1080 | No | One master reused with different object-position/crops. Use an ivory or warm-brown photographic background rather than alpha. |
| `bottle-sparkling.webp` | Dark prestige sparkling-wine bottle with gold foil/label, frontal pack-shot | `mock-01`, 人気のワイン third item | Popular-wine compact card | 42 x 94 | 480 x 720 | No | Opaque ivory ground, no exact real-brand wordmark. |
| `scan-bottle-scene.webp` | Large dark Bordeaux bottle in a dim cellar/bar; cream architectural label centered; amber bokeh around it | `mock-02`, entire camera-preview area inside phone | Label-scan camera preview | 390 x 505 | 1170 x 1515 | No | Generate photo only. UI close/flash icons, focus brackets, scan beam, instruction text, and result sheet must not be baked in. Keep label center clean enough for code-native label treatment if legibility is required. |
| `bottle-california-red.webp` | Dark Cabernet-style bottle with pale vertical label, warm cellar background | `mock-04`, third cellar row | Cellar list item | 76 x 120 | 720 x 1080 | No | Opaque photographic crop. Avoid exact real producer logo/text. |
| `bottle-pinot-red.webp` | Slender red-wine bottle with burgundy capsule and restrained cream label | `mock-05`, second recommendation card | Taste-profile recommendation | 42 x 94 | 480 x 720 | No | Opaque ivory ground. |
| `taste-card-texture.webp` | Subtle folded burgundy satin/paper texture with a barely visible dark rose motif; no text or symbols | `mock-05`, top identity card | Taste-profile identity banner background | 366 x 146 | 1200 x 480 | No | Text and circular wine-glass badge remain HTML/SVG. Keep contrast low enough for ivory copy. |

### Bitmap reuse map

- `wine-still-life.webp` is the same photographic story on `mock-01`, `mock-03`, and the first row of `mock-04`; do not generate three inconsistent variants.
- `bottle-burgundy-white.webp` is reused across `mock-01`, `mock-04`, and `mock-05`.
- Region and mood photographs appear only on 発見 but should be separate files so horizontal carousels can lazy-load them.
- Product images should use opaque backgrounds. This keeps glass/reflection edges clean and means no chroma-key or native-alpha fallback is needed.

## 3. SVG / HTML / CSS assets (do not use image generation)

All line icons should be authored as a single coherent SVG set: 24 x 24 viewBox, `fill="none"`, rounded caps/joins, approximately 1.5 px stroke, and `currentColor`. SVG canvases are transparent by default, satisfying the requirement that icons have no opaque background.

| Group | Required motifs | Reference | Implementation | Nominal size / alpha |
|---|---|---|---|---|
| App navigation | home, search/discover, central plus, cellar/cabinet, profile | all five mocks | Inline SVG React components; circular central action is HTML/CSS around the plus glyph | 22-24 px; transparent |
| Top actions | bell, settings gear, close/X, flash | `mock-01`, `mock-02`, `mock-03`, `mock-04`, `mock-05` | Inline SVG | 20-24 px; transparent |
| Search/filter | magnifier, sliders/filter, sort indicator, chevrons | `mock-01`, `mock-03`, `mock-04` | Inline SVG | 16-22 px; transparent |
| Wine/state metrics | bottle, wine glass, heart | `mock-04` | Inline SVG | 22-26 px; transparent |
| Rating/actions | star outline/filled, bookmark, overflow ellipsis | `mock-01`, `mock-02`, `mock-03`, `mock-04`, `mock-05` | Inline SVG; filled star may use `currentColor` | 14-24 px; transparent |
| Form metadata | location pin, globe/public, circular plus | `mock-03` | Inline SVG | 16-22 px; transparent |
| Scan overlay | four corner brackets and horizontal amber scan beam | `mock-02` | Absolutely positioned HTML/CSS/SVG over the scan photo; beam uses gradient plus glow animation | 272 x 332 scan frame; transparent |
| Status bar | time text, signal bars, Wi-Fi, battery, black Dynamic Island shape | all mocks | HTML text + SVG/CSS only if the web canvas intentionally simulates iOS chrome | approximately 390 x 44; transparent except black island |
| Taste identity badge | circular inscription ring and wine-glass outline | `mock-05` | SVG circle/textPath or simplified ring plus glass icon | 68-76 px; transparent |
| Taste radar | six-axis grid, labels, data polygon and points | `mock-05` | Responsive inline SVG driven by data, not a screenshot | about 190 x 190; transparent |
| Aroma/pairing glyphs | blackberry/aubergine, grape/cassis, violet flower, cedar/wheat, beef, cheese | `mock-02`, `mock-03` | Small custom SVG pictograms, not system emoji; this avoids OS-dependent rendering | 14-16 px; transparent |
| Brand mark, if later used in-app | grape-cluster emblem and `Vinoria` wordmark | presentation area of all mocks | Emblem as SVG; wordmark as live serif text. Do not crop from board and do not image-generate letterforms | emblem 40-64 px; transparent |
| Divider ornament | thin champagne-gold line with central diamond/dot | presentation board only; potentially reusable on onboarding | CSS pseudo-elements or SVG | fluid width; transparent |

## 4. Surfaces and textures to reproduce in CSS

These elements are deterministic UI and should not become image files:

- warm ivory app background and cards;
- 1 px warm-gray borders and separators;
- burgundy primary buttons and selected tabs;
- pill tags, search fields, cards, bottom navigation and rounded result sheet;
- scan-line glow and focus-bracket animation;
- notification badges, ratings, text overlays, gradients and drop shadows;
- subtle global paper grain, if required after screenshot comparison, using a very low-opacity SVG noise filter/data URI rather than a full-screen bitmap;
- cellar statistics grid and dividers;
- taste metric bars and the radar chart;
- all Japanese and Latin text, including wine names, label-scan results, scores, dates and prices.

## 5. Typography and logo handling

- Do not generate text inside raster assets. Image models are not reliable enough for the small Japanese and wine-label typography shown in these mocks.
- The `Vinoria` wordmark should remain live text using the chosen high-contrast serif font. The current repository brand name (`Vinèa`) and reference brand (`Vinoria`) differ; implementation must resolve this product-name decision before the wordmark is shipped.
- Wine bottle labels in generated photographs should be visually plausible but either unreadable or fictional. Any exact, user-facing name belongs in HTML/SVG next to the photo.
- Font files are not present in the references or repository. Font selection/licensing is a separate dependency, not an image-generation task.

## 6. Transparency policy

- **Icons and line art:** inline SVG with a naturally transparent canvas; no post-processing needed.
- **Photographs and textures:** opaque WebP/PNG; no transparency required.
- **Bottle product images:** intentionally use a warm-ivory or photographic rectangular ground instead of alpha because reflective glass, translucent wine, foil and soft shadows are poor chroma-key subjects.
- If a later design decision requires true transparent bottle cutouts, treat that as a new asset request. The default image-generation path should first use a flat chroma-key background plus local removal and alpha validation; complex glass edges may require explicit approval for the native-transparency fallback described by the imagegen skill.

## 7. Image-to-image generation order and review gates

No generation is performed as part of this manifest. When generation begins:

1. Generate and approve `wine-still-life.webp`, since it establishes the photographic grade used across three screens.
2. Generate the four mood images as a matched set.
3. Generate the four region images as a matched set.
4. Generate bottle/product masters and verify that all reuse crops remain usable.
5. Generate the scan scene and taste-card texture last, because both depend on final overlay contrast.
6. For every asset, compare subject, composition, lighting and crop against its named reference at the actual CSS display box in Browser Use.
7. Reject any output containing watermarks, malformed readable label text, baked-in UI, clipped bottle/glass edges, or inconsistent color grading.

## 8. Browser Use acceptance checks

- Run the app at the reference viewport chosen by the UI implementation (initial baseline: 390 px width).
- Compare the five screens in this exact order: 発見, ラベルスキャン, 投稿作成, マイセラー, テイストプロフィール.
- Capture screenshots after fonts and images are fully loaded.
- Check crop focal points, image aspect ratio, card alignment, overlay legibility, and consistent warm-ivory/burgundy grading.
- Verify horizontal overflow on 発見 carousels and vertical clipping above the bottom navigation.
- Confirm every icon has no rectangular background and remains crisp at 1x and 2x device scale.
- Do not compare or recreate the outer presentation-board props or phone hardware; they are not part of the app UI.

