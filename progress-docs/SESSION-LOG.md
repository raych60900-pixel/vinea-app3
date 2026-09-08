# SESSION-LOG

commit単位の変更ログ。新しいエントリを先頭に追加する。

## 2026-09-08 セッション同期とプロフィールのFirestore移行（未commit）

- App.jsxに`onAuthStateChanged`の購読を追加し、`user` stateの唯一の情報源をFirebase Authにした。localStorageの`vinea.session`キーは廃止し、Auth.jsx側にあった重複したアカウント構築ロジックは`ensureStoredAccount`に一本化
- ログイン成功時のuser state更新はAuth.jsx側で行わず、onAuthStateChangedに委譲する形にシンプル化
- セッション復元時にFirestore `users/{uid}`を`getDoc`で取得し、ローカルキャッシュ（localStorage）へ上書きするようにした
- プロフィール更新系のハンドラ（フォロー / ブロック / オープンチャット参加・非表示・作成 / 通知設定 / メッセージ既読 / ユーザーネーム変更 / `onUpdateSafetyLists`）をすべてFirestore `users/{uid}`への`setDoc(..., { merge: true })`経由に変更。従来はlocalStorageのみの更新だった
- `onCreate`（Community.jsx）と`onUpdateProfile`（Profile.jsx）の呼び出し元が同期的な戻り値を期待していたため、`await`する形に合わせて修正
- ブラウザで、通知設定の変更 → localStorageの`vinea.accounts`のみを削除 → ページ再読み込み、を行い、設定がFirestoreから復元されることを確認。ログイン状態の維持とログアウトも実機確認。`npx vite build`もpass
- commitなし

## 2026-09-08 認証情報変更のFirebase Auth未反映バグを修正（未commit）

- [Auth.jsx](../src/components/Auth.jsx)の`updateStoredCredentials`を、localStorage内の疑似パスワードハッシュ比較からFirebase Authの`reauthenticateWithCredential` → `updateEmail` / `updatePassword`に置き換え
- Firebase移行後に作成したアカウントには`passwordHash`が存在せず、認証情報変更が常に「現在のパスワードが違います」で失敗する状態だった。修正によりFirebase Auth側に実際にパスワード変更が反映されるようになった
- 死んでいたローカルハッシュ処理（`hashPassword` / `bytesToHex`）を削除
- [Profile.jsx](../src/components/Profile.jsx)のエラーメッセージ対応表に`too-many-requests` / `invalid-email` / `weak-password`を追加
- ブラウザで新規アカウント作成 → 誤ったパスワードでの変更（失敗を確認）→ 正しいパスワードで変更 → ログアウト → 新パスワードでログイン、まで実機確認。`npx vite build`もpass
- commitなし

## 2026-09-08 進捗管理ドキュメントの整備（未commit）

- [docs/auth-design.md](../docs/auth-design.md)を新規作成し、Firebase Auth移行の現状構成と既知のギャップを記録
- 進捗管理3点セット（PROGRESS.md / SESSION-LOG.md / PROGRESS-ARCHIVE.md）を新規作成
- commitなし、ドキュメントのみの変更

## 2026-07-16 `b6bffa6` Vinèa UI prototype

- 初回commit。React + Viteのワイン記録アプリUIプロトタイプ一式
- 認証・データ永続化はlocalStorageのみ、バックエンド接続なし
