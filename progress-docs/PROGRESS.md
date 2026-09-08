# PROGRESS

最終更新: 2026-09-08（commit `5a38c76`を反映）

## 現在の焦点

ロードマップ「バックエンドAPI接続（認証・記録の永続化）」への着手。UIプロトタイプ（commit `b6bffa6`）からFirebase（Auth + Firestore）への移行が commit `5a38c76` で完了した。

## TODO（advisory、優先度上から順）

- [ ] cellar / メッセージ / コミュニティ機能をFirestoreに移す際、`firestore.rules`にmatchブロックを追加する
- [ ] `.env.local`に必要なFirebase設定キーの一覧と取得手順をドキュメント化する

## 直近のセッション

- 2026-09-08: Firebase移行一式をcommit `5a38c76`としてまとめてcommit。完了項目の詳細は[PROGRESS-ARCHIVE.md](PROGRESS-ARCHIVE.md)、変更ログは[SESSION-LOG.md](SESSION-LOG.md)参照
