# TasteProfile Browser Use verification

P9 does not connect `TasteProfile` to `App.jsx`. For integration or isolated Browser Use QA, mount it inside the existing `PageScrollArea` and make it the active page:

```jsx
<PageScrollArea>
  <TasteProfile
    tasteProfile={TASTE_PROFILE_FIXTURE}
    onToggleBookmark={(wine) => console.info(wine.id)}
  />
</PageScrollArea>
```

Use Browser Use with viewport `393 x 852`.

1. Confirm the dedicated `味わいプロフィール` header replaces the shared Vinèa header while mounted.
2. Confirm the burgundy identity card is approximately 146 px high and its live text remains legible over the texture.
3. Read the radar chart accessible name and confirm all six labels and values are present.
4. Confirm the six metric bars match the profile values on a 0-5 scale.
5. Scroll through style and region chips without page-level horizontal overflow.
6. Confirm two recommendation cards are visible above/behind the fixed navigation as the page scrolls.
7. Activate a `保存する` bookmark button and verify `aria-pressed=true`, filled bookmark styling, and the `onToggleBookmark` callback.
8. Also render `{ ...TASTE_PROFILE_FIXTURE, sampleSize: 0, recommendedWineIds: [] }` to verify the data-insufficient copy and recommendation fallback.

