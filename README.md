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
| `REACT_APP_API_URL`（フロントエンド） | `http://localhost:3001` |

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
