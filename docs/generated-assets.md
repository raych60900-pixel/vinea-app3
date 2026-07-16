# Generated bitmap assets

Generated: 2026-07-16  
Mode: built-in `image_gen` image-to-image  
Output directory: `src/assets/generated/`

## Delivery summary

- 16 opaque PNG masters were generated from `src/assets/references/mock-*.png` as style/composition references.
- Every PNG was inspected with `view_image`; the parent orchestrator also reviewed the complete set at original resolution and accepted composition, color grade, cropping safety, and absence of baked-in UI.
- Browser Use crop verification for `wine-still-life` and the four mood cards was completed by the parent orchestrator.
- No UI copy, ratings, tags, controls, phone hardware, app icons, real producer logos, or watermarks are baked into the assets.
- Total delivered PNG size: **32,505,360 bytes (31.00 MiB)**.
- WebP derivatives were not delivered. macOS `sips` can identify WebP but cannot encode it in this environment, and the temporary converter installation stopped with `ENOSPC` when available disk space fell to approximately 128-139 MiB. Per orchestration direction, no user data was deleted and no dependency was added. The accepted PNG masters are the final P2 delivery.

## Asset inventory

| Asset | Reference | Output size | Alpha | Review |
|---|---|---:|---|---|
| `wine-still-life.png` | `mock-01.png` | 1448 x 1086 | No | Pass; reusable landscape/square/portrait crop |
| `scan-bottle-scene.png` | `mock-02.png` | 1101 x 1428 | No | Pass; label centered, overlay area clear |
| `taste-card-texture.png` | `mock-05.png` | 1983 x 793 | No | Pass; low-contrast copy area maintained |
| `mood-red.png` | `mock-01.png` | 864 x 1821 | No | Pass |
| `mood-white.png` | `mock-01.png` | 932 x 1688 | No | Pass |
| `mood-sparkling.png` | `mock-01.png` | 864 x 1821 | No | Pass |
| `mood-rose.png` | `mock-01.png` | 1024 x 1536 | No | Pass |
| `region-bordeaux.png` | `mock-01.png` | 1536 x 1024 | No | Pass |
| `region-burgundy.png` | `mock-01.png` | 1536 x 1024 | No | Pass |
| `region-tuscany.png` | `mock-01.png` | 1536 x 1024 | No | Pass |
| `region-napa.png` | `mock-01.png` | 1536 x 1024 | No | Pass |
| `bottle-opus-style.png` | `mock-01.png` | 1024 x 1536 | No | Pass |
| `bottle-burgundy-white.png` | `mock-04.png` | 1024 x 1536 | No | Pass |
| `bottle-sparkling.png` | `mock-01.png` | 1024 x 1536 | No | Pass |
| `bottle-california-red.png` | `mock-04.png` | 1024 x 1536 | No | Pass |
| `bottle-pinot-red.png` | `mock-05.png` | 1024 x 1536 | No | Pass |

## Prompt set

All input images were treated as **style/composition references**, not whole-board edit targets.

### Global photographic constraints

Applied to every photo asset, with the named subject and framing below:

```text
Use case: photorealistic-natural or product-mockup
Asset type: reusable mobile UI photographic asset
Input images: the supplied mock is a style, lighting, palette, and composition reference only; do not reproduce the phone or presentation board
Style/medium: photorealistic premium wine editorial photography with realistic materials, restrained film grain, and quiet-luxury polish
Constraints: opaque image; no readable label text; no real logos; no watermark; no UI text; no ratings; no tags; no buttons; no icons; no phone hardware; no borders; no baked-in UI
```

### `wine-still-life.png`

```text
Primary request: one fictional Bordeaux red-wine bottle, one elegant half-filled red-wine glass, and a few dark grapes on a walnut-brown tabletop
Scene/backdrop: softly blurred deep warm-brown wine bar or cellar
Composition/framing: landscape 4:3 master; bottle slightly left of center and glass to its right; generous safe space around both; subjects fully visible; usable in square, portrait, and landscape CSS crops
Lighting/mood: warm low-key editorial light, subtle amber highlights, deep burgundy wine
Materials/textures: realistic dark glass, cream paper label with nonverbal ornament, polished wine glass, walnut grain, natural grapes
Avoid: duplicated bottles or glasses; malformed glass stems; floating objects; bright white studio background; clipped subjects
```

### `scan-bottle-scene.png`

```text
Primary request: a large dark fictional Bordeaux bottle in a dim refined cellar or wine bar, with a centered cream architectural paper label and soft amber bokeh
Composition/framing: portrait approximately 390:505; bottle centered and large; label centered in the middle third; clear space around the label for code-native scan brackets
Lighting/mood: low-key amber cellar light with subtle rim light
Constraints: photo only; architectural illustration may appear on the label but no readable letters; no close/flash icons, instruction text, focus brackets, scan beam, result card, ratings, or controls
Avoid: multiple bottles; hands; people; crooked bottle; clipped label; bright background
```

### `taste-card-texture.png`

```text
Use case: stylized-concept
Asset type: mobile UI taste-identity banner background texture
Primary request: a subtle deep-burgundy folded satin and premium paper texture with a barely visible abstract dark rose-petal motif
Composition/framing: wide banner approximately 5:2; even low-detail central and right areas for ivory HTML copy; subtle folds near edges
Lighting/mood: soft directional sheen, elegant and intimate, low contrast behind copy
Color palette: oxblood, deep bordeaux, muted wine red, near-black burgundy
Constraints: no text; no wine glass; no badge; no circle; no logo; no symbols; no icons; no controls; no border
Avoid: bright highlights behind copy; obvious repeating pattern; readable roses; glitter; lettering
```

### Mood card set

Shared prompt:

```text
Asset type: portrait mobile UI mood-card photograph
Composition/framing: portrait; primary glassware centered and fully visible; lower 25 percent kept dark and uncluttered for an HTML caption overlay
Lighting/mood: warm low-key bar light with deep shadows and clear subject separation
Constraints: no text, logos, labels, UI, phone, watermark, clipped rim, or clipped stem
```

Asset-specific requests:

- `mood-red.png`: single red-wine glass with deep garnet highlights in a dark intimate bar; burgundy, walnut, and muted amber palette.
- `mood-white.png`: single pale white-wine glass against softly blurred vineyard/bar lights; pale straw gold, olive shadow, and warm ivory bokeh.
- `mood-sparkling.png`: two slender champagne flutes with fine bubbles against a black-and-gold background; no confetti, hands, bottle, or extra glassware.
- `mood-rose.png`: single rosé-wine glass in warm blush evening light; dusty rose, blush peach, amber, and deep brown.

### Region tile set

Shared prompt:

```text
Asset type: wide mobile UI region-tile photograph
Style/medium: photorealistic premium travel editorial photography with subtle film grain
Composition/framing: wide 3:2 landscape; clear regional identity; layered depth; usable at a tiny 112 x 86 crop
Lighting/mood: warm late-afternoon or golden-hour light with restrained contrast
Constraints: no text, region name, logos, focal people, controls, phone, watermark, flags, maps, or collage
```

Asset-specific requests:

- `region-bordeaux.png`: Bordeaux riverside old-town skyline, limestone architecture, Garonne, and foreground vineyard at golden hour.
- `region-burgundy.png`: Burgundy vineyard rows over green rolling hills with a distant stone wine village.
- `region-tuscany.png`: Tuscan vineyard hills with cypress trees and a distant farmhouse at sunset.
- `region-napa.png`: Napa Valley vineyard rows with low mountains in soft evening light.

### Bottle master set

Shared prompt:

```text
Use case: product-mockup
Asset type: reusable compact mobile UI wine-bottle master
Style/medium: photorealistic premium frontal pack-shot with realistic glass, subtle soft shadow, restrained quiet luxury
Composition/framing: portrait 2:3; exactly one bottle centered and fully visible from base to capsule; generous even padding; suitable for 42 x 94 and 76 x 120 crops
Scene/backdrop: opaque warm-ivory photographic ground matching a luxury app card
Lighting/mood: soft studio side light, crisp silhouette, controlled reflections
Constraints: fictional label with abstract ornament only; no readable text, real brand, logo, watermark, UI, ratings, tags, transparent background, or phone
Avoid: extra bottles, wine glasses, grapes, hands, shelves, landscapes, floating bottle, distorted neck, hard cast shadow
```

Asset-specific requests:

- `bottle-opus-style.png`: tall Bordeaux red-wine bottle, deep burgundy capsule, warm-cream rectangular label.
- `bottle-burgundy-white.png`: Burgundy-shaped white-wine bottle, sloping shoulders, muted olive-gold glass, cream label, natural cork capsule.
- `bottle-sparkling.png`: dark prestige sparkling bottle, broad shoulders, antique-gold foil neck, small gold-and-cream label.
- `bottle-california-red.png`: dark Cabernet-style bottle, straight shoulders, black capsule, tall pale vertical label with abstract line art.
- `bottle-pinot-red.png`: slender Pinot-style red bottle, sloping shoulders, burgundy capsule, restrained cream label.

## Review gates applied

- Subject and composition match the named reference use.
- No malformed primary glassware or bottle silhouette.
- No subject clipping that prevents the intended CSS crop.
- No readable producer/brand label copy.
- No watermark or baked-in UI.
- Opaque output confirmed with `sips -g hasAlpha` for all 16 files.
- Mood and region sets have internally consistent warm editorial grading.
- Bottle masters share a coherent ivory ground and frontal camera angle.
