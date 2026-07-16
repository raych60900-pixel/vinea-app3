# LabelScan Browser Use verification

`LabelScan` is intentionally not connected to `App.jsx` in P6. For integration/visual QA, mount it as a direct child of `AppFrame` before the page header/navigation:

```jsx
<LabelScan
  initialState="success"
  onClose={() => setScannerOpen(false)}
  onCreateRecord={(draft) => console.info(draft)}
  onAddToCellar={(wine) => Promise.resolve(wine)}
/>
```

Use Browser Use with a `393 x 852` viewport and verify these states one at a time:

| Prop | Expected accessible signal | Visual check |
|---|---|---|
| `initialState="success"` | region `シャトー・ラグランジュ 2016` | result sheet begins near y=447; three CTAs remain visible |
| `initialState="scanning" autoResolve={false}` | status `ラベルを読み取っています` | focus corners and animated gold beam visible |
| `initialState="permission"` | alert `カメラを利用できません` | demo/retry actions visible without camera permission |
| `initialState="failure"` | alert `ラベルを認識できませんでした` | retry guidance and actions visible |

Interaction checks:

1. Toggle `フラッシュをオン` and confirm `aria-pressed=true` plus a brighter preview.
2. In success, activate `飲んだ記録をつける` and confirm the callback receives a scan draft.
3. Activate `セラーに追加` and confirm the label changes to `セラーに追加済み`.
4. Activate `詳細を見る`, then close the details sheet with its close button or Escape.
5. Activate `スキャンを閉じる` and confirm the integration callback returns to the prior screen.

