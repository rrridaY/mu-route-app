# mu-route-app

## 必要なもの
- Node.js 22 以上
- Docker（PostgreSQL の起動に使います）

## 起動

```
# terminal 1
docker compose up -d --wait
cd backend
npm install
npm run db:migrate   # テーブルを作成する
npm run db:seed      # 初回のみ。data/mapdata.json を投入する
npm run user:create -- <ユーザー名>   # 編集画面の管理者を作る
npm start
```

```
# terminal 2
cd mu-route-app
npm install
npm start
```

## テスト
DB を起動した状態で実行します。テスト用の DB は自動で作成、削除します。

```
cd backend
npm test
```

## 設定（環境変数）
| 変数 | 既定値 |
|---|---|
| `DATABASE_URL`（バックエンド） | `postgres://mu_route:mu_route_dev@localhost:5432/mu_route` |
| `PORT`（バックエンド） | `3001` |
| `CORS_ORIGIN`（バックエンド） | `http://localhost:3000` |
| `NODE_ENV`（バックエンド） | `production` にすると Cookie が HTTPS 専用になります |
| `REACT_APP_API_URL`（フロントエンド） | 開発時は `http://localhost:3001`、本番ビルドは同じサイト |
| `TRUST_PROXY`（バックエンド） | 指定なし。プロキシの背後ではその段数（通常は `1`） |
| `STATIC_DIR`（バックエンド） | `backend/public`。ビルド済みの画面の場所 |

## デプロイ
`Dockerfile` は、画面をビルドして API と一緒に配信する 1 つのイメージを作ります。

- 必須の環境変数は `DATABASE_URL` です。プロキシの背後では `TRUST_PROXY=1` も指定します。
- テーブルは起動時に作成、更新されます。
- 死活監視は `GET /api/health` です。
- 初期データと管理者は、手元から本番の DB を指定して作ります（外部接続に SSL が必要な場合は、URL に `?sslmode=require` などを付けます）。

```
cd backend
# DATABASE_URL に本番の接続先を設定してから実行する
npm run db:seed
npm run user:create -- <ユーザー名>
```

## 認証
閲覧と経路探索は誰でも使えます。ノードとエッジの追加、更新、削除はログインが必要です。

- `POST /api/auth/login`、`POST /api/auth/logout`、`GET /api/auth/me`
- パスワードはソルトつきの scrypt でハッシュ化して保存します。
- セッションは DB で管理します（有効期限 8 時間）。ブラウザには HttpOnly、SameSite=Lax の Cookie でトークンだけを渡し、DB にはそのハッシュを保存します。
- ログインは、同じ IP から 15 分間に 5 回失敗すると `429` を返します。
- 画面と API は同じサイト（ドメイン）で公開する必要があります。別サイトでは Cookie が送られません。

## 経路探索 API
`GET /api/route?from=<ノードID>&to=<ノードID>` が、最短経路の総距離（メートル）、ノード列、エッジ列を返します。

| 状況 | ステータス |
|---|---|
| 成功（出発地と目的地が同じ場合は距離 0） | `200` |
| `from` か `to` の指定がない | `400` |
| ノードがない、または経路がない | `404` |

計算は Dijkstra 法です（`backend/route.js`、二分ヒープで O((V + E) log V)）。

## データベース
- `nodes`（地点）と `edges`（道）の 2 テーブルです。定義は `backend/db/migrations/` にあります。
- ノードを削除すると、つながるエッジも削除されます（`ON DELETE CASCADE`）。
- `data/mapdata.json` は初期データです。起動後の編集は DB に保存され、JSON には反映されません。
