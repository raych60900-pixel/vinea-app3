# 認証設計書

## 1. 概要

Vinèaは当初、ログイン機能をlocalStorageのみで模擬したUIプロトタイプだった。現在はFirebase Authentication（メール/パスワード方式）とFirestoreへの移行を進めている段階で、Firebaseとlocalstorageの二重管理が残っている。本書はこの現状構成と既知のギャップを記録し、今後の実装判断の土台にする。

## 2. 現在の構成要素

- Firebase Auth（`firebase/auth`）: サインアップ、ログイン、パスワード再設定メールの送信、セッションの継続を担当する。実体は[firebase.js](../src/firebase.js)で初期化する。
- Firestore `users/{uid}`: サインアップ時に`setDoc`でアカウントの正本を1件作成する（email / username / displayName / age / gender / location / comment / profileImage / createdAt）。プロフィール変更は原則としてここに`merge: true`で書き込む。
- localStorage（`vinea.accounts`）: Firestoreの内容を端末内にキャッシュする副本。ログイン中かどうかの判定には使わない（判定は[App.jsx](../src/App.jsx)の`onAuthStateChanged`がFirebase Authの状態を見て行う）。実装は[Auth.jsx](../src/components/Auth.jsx)。
- Firestoreセキュリティルール: [firestore.rules](../firestore.rules)。`users`と`posts`のみ定義済み。

## 3. サインアップ / ログイン / セッション復元の流れ

サインアップは次の順で進む。

1. 入力値のバリデーション（メール形式、ユーザーネーム、パスワード長、年齢範囲）
2. `createUserWithEmailAndPassword`でFirebase Authにアカウント作成
3. `setDoc`でFirestore `users/{uid}`にプロフィール初期値を書き込み
4. `ensureStoredAccount`でlocalStorageにキャッシュを作成
5. `onSignUpSuccess`でオンボーディング表示をApp.jsxに指示

ログインは`signInWithEmailAndPassword`を呼ぶだけで、Auth.jsx側はuser state更新に関与しない。

App.jsx（[App.jsx](../src/App.jsx)）はマウント時に`onAuthStateChanged`を1つ購読し、Firebase Auth側の状態が変わるたびに次を行う。

1. Firebaseがユーザーなしを返したら`user`をnullにする（未ログイン扱い）
2. Firebaseがユーザーを返したら`ensureStoredAccount`でローカルキャッシュを用意しつつ、Firestore `users/{uid}`を`getDoc`で取得
3. Firestoreの内容をローカルキャッシュへ`updateStoredProfileDetails`でマージし、`user` stateにセットする

サインアップ / ログイン / ページ再読み込み / 他タブでのログアウトなど、Firebaseの認証状態が変わりうるすべての場面がこの1つの購読で処理される。ログアウトは[Profile.jsx](../src/components/Profile.jsx)の`signOut(auth)`で行い、`onAuthStateChanged`が`user`をnullに戻す。

パスワード再設定は`sendPasswordResetEmail`をそのまま呼ぶのみで、アプリ側に状態は持たない。

メール / パスワードの変更（プロフィール画面の「メールアドレス／パスワード変更」）は次の順で進む。

1. `EmailAuthProvider.credential`と`reauthenticateWithCredential`で現在のパスワードを検証する
2. メールアドレスに変更があれば`updateEmail`、新しいパスワードが入力されていれば`updatePassword`をFirebase Authに対して実行する
3. 成功したらlocalStorageの`vinea.accounts`側のメールアドレスも合わせて更新する

## 4. Firestoreセキュリティルールの要点

- `users/{userId}`: 認証済みユーザーなら読み取り可、書き込みは本人のuidのみ許可
- `posts/{postId}`: 読み取りは認証済みなら誰でも可。作成・更新・削除は投稿者本人のみ。ただし`likedBy`フィールドだけを変更する更新は投稿者以外にも許可（いいね機能向け）

`cellar`、メッセージ、コミュニティ関連のコレクションはまだFirestoreに存在せず、ルールも未定義。

## 5. 既知のギャップ（要対応）

- **環境変数の手順が未文書化**: `.env.local`にFirebase設定を書く前提だが、必要なキー一覧や取得手順を記したドキュメントがない。新しい開発環境やCIを用意する際に詰まる。
- **ログイン中の`onAuthStateChanged`の追跡は初回状態確定時のみ**: マウント時に一度購読するだけで、Firebase側のIDトークン失効（`auth/user-token-expired`等）が起きた場合に再認証を促すUIはまだない。プロトタイプの現段階では実害は小さいが、本番投入前には要検討。

## 6. 今後の対応方針（案）

1. cellar / メッセージ / コミュニティをFirestoreに移す際に、`firestore.rules`へ対応するmatchブロックを追加する
2. `.env.local`に必要なFirebase設定キー一覧をREADMEまたは本書に追記する

## 7. 対応済み

- **認証情報変更のFirebase Auth未反映（2026-09-08修正）**: プロフィール画面の認証情報変更が、Firebase Authを経由しないlocalStorage内のハッシュ値比較だけで完結していた。しかもFirebase移行後に作成したアカウントには`passwordHash`自体が存在せず、変更操作は常に「現在のパスワードが違います」で失敗していた。`reauthenticateWithCredential` → `updateEmail` / `updatePassword`の実装に置き換え、ローカルの疑似ハッシュ処理（`hashPassword` / `bytesToHex` / salt生成）は削除した。ブラウザで新規アカウント作成→パスワード変更→ログアウト→新パスワードでログイン、の一連を実機確認済み。
- **セッション同期がFirebase任せになっていなかった（2026-09-08修正）**: ログイン状態の判定がlocalStorageの`vinea.session`のみで行われていた。App.jsxに`onAuthStateChanged`の購読を1つ追加し、Firebase Auth側の状態が唯一の情報源になるよう変更。`vinea.session`キーとAuth.jsx側の重複したアカウント構築ロジックは削除し、`ensureStoredAccount`に一本化した。ブラウザでログイン→ページ再読み込みでセッションが保たれること、ログアウトで確実にログイン画面へ戻ることを実機確認済み。
- **プロフィール項目の大半がFirestoreに保存されていなかった（2026-09-08修正）**: `onUpdateProfile` / `onUpdateNotifications` / `onUpdateSafetyLists` やフォロー・ブロック・オープンチャット参加操作がlocalStorageのみを更新していた。すべてFirestore `users/{uid}`への`setDoc(..., { merge: true })`を経由するよう変更し、ローカルキャッシュはFirestoreの副本という位置づけに揃えた。セッション復元時（`onAuthStateChanged`）もFirestoreから最新値を取得してローカルキャッシュを上書きする。ブラウザで通知設定を変更した後、localStorageの`vinea.accounts`だけを消してページを再読み込みしても設定が復元されることを実機確認済み。
