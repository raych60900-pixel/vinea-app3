# PROGRESS-ARCHIVE

完了タスクのアーカイブ。[PROGRESS.md](PROGRESS.md)から完了項目をここに移送する。

## 2026-09-08 Firebase Auth / Firestoreへの移行（commit `5a38c76`）

UIプロトタイプ（commit `b6bffa6`）からバックエンド接続への移行。ロードマップ「バックエンドAPI接続（認証・記録の永続化）」に対応。

- Firebase Auth導入: サインアップ / ログイン / パスワード再設定 / 認証情報変更（[Auth.jsx](../src/components/Auth.jsx)）
- セッション管理をFirebaseの`onAuthStateChanged`に一本化（localStorageの`vinea.session`は廃止）
- Firestore連携: `users`コレクションへのプロフィール初期作成・全項目の同期書き込み、`posts`コレクションの作成・更新・削除・購読（[App.jsx](../src/App.jsx)）
- [firestore.rules](../firestore.rules)を新規作成（`users` / `posts`のみ定義）
- 新規画面を追加: [Home.jsx](../src/components/Home.jsx) / [MessageList.jsx](../src/components/MessageList.jsx) / [PostDetail.jsx](../src/components/PostDetail.jsx) / [UserProfile.jsx](../src/components/UserProfile.jsx) / [PhotoCropModal.jsx](../src/components/post/PhotoCropModal.jsx)
- 移行過程で見つかった不具合を修正（詳細は[docs/auth-design.md](../docs/auth-design.md) §7、変更ログは[SESSION-LOG.md](SESSION-LOG.md)）
  - 認証情報変更がFirebase Authに反映されず、変更後のパスワードでログインできなかった不具合
  - プロフィール項目（フォロー・ブロック・通知設定等）の大半がlocalStorageのみで、端末をまたぐと消えていた問題
- 認証設計書（[docs/auth-design.md](../docs/auth-design.md)）と進捗管理3点セットを新規整備
