# PROGRESS

最終更新: 2026-09-08（セッション同期・プロフィールのFirestore移行を反映）

## 現在の焦点

ロードマップ「バックエンドAPI接続（認証・記録の永続化）」への着手。UIプロトタイプ（commit `b6bffa6`）からFirebase（Auth + Firestore）への移行を進めている。

## 完了（未commit）

作業ツリーに以下の変更があるが、まだcommitしていない（`git status`でM / ??表示）。

- Firebase Auth導入: サインアップ / ログイン / パスワード再設定 / 認証情報変更（[Auth.jsx](../src/components/Auth.jsx)）
- セッション管理をFirebaseの`onAuthStateChanged`に一本化（localStorageの`vinea.session`は廃止）
- Firestore連携: `users`コレクションへのプロフィール初期作成・全項目の同期書き込み、`posts`コレクションの作成・更新・削除・購読（[App.jsx](../src/App.jsx)）
- [firestore.rules](../firestore.rules)を新規作成（`users` / `posts`のみ定義）
- 新規画面を追加: [Home.jsx](../src/components/Home.jsx) / [MessageList.jsx](../src/components/MessageList.jsx) / [PostDetail.jsx](../src/components/PostDetail.jsx) / [UserProfile.jsx](../src/components/UserProfile.jsx) / [PhotoCropModal.jsx](../src/components/post/PhotoCropModal.jsx)
- ドキュメント整備: [docs/auth-design.md](../docs/auth-design.md)、進捗管理3点セット（本ファイル一式）

## TODO（advisory、優先度上から順）

- [ ] cellar / メッセージ / コミュニティ機能をFirestoreに移す際、`firestore.rules`にmatchブロックを追加する
- [ ] `.env.local`に必要なFirebase設定キーの一覧と取得手順をドキュメント化する
- [ ] 現在の未commit変更をレビューしてcommitする

## 直近のセッション

- 2026-09-08: セッション同期をFirebase任せにし、プロフィール項目をFirestoreへ書き込むよう修正（[SESSION-LOG.md](SESSION-LOG.md)参照）
- 2026-09-08: 認証情報変更のFirebase Auth未反映バグを修正
- 2026-09-08: プレイブックに基づくドキュメント整備
