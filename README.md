# mu-route-app
<img width="1068" height="594" alt="image" src="https://github.com/user-attachments/assets/592ddfad-92d8-4eda-aa1d-d3b544ba13d2" />

## 概要
- 大学内のdoor-to-doorの経路案内アプリの試作。
- Vercelでデプロイしています。（[mu-route-app](https://mu-route-app.vercel.app/client)）

## こだわったところ
- API編集を想定して、認証システムを導入
- 一括上書き保存を廃止し、REST APIを利用
- 二分ヒープで実装した優先度付きキューを用いた経路探索


## システム構成
![システム構成図](docs/architecture.svg)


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


## デプロイ

- 必須の環境変数は `DATABASE_URL` です。プロキシの背後では `TRUST_PROXY=1` も指定します。
- テーブルは起動時に作成、更新されます。
- `GET /api/health` でAPIが通るか確認できます。
- 初期データと管理者は、手元から本番の DB を指定して作ります（外部接続に SSL が必要な場合は、URL に `?sslmode=require` などを付けます）。

```
cd backend
# DATABASE_URL に本番の接続先を設定してから実行する
npm run db:seed
npm run user:create -- <ユーザー名>
```

## ノード・エッジの編集
閲覧と経路探索は誰でも使えます。ノードとエッジの追加、更新、削除はログインが必要です。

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

## 今後実装したい機能
- VPS(Visual Positioning System)を用いたナビゲーション開始位置の高精度化
- UI・UXの改善
- 建物の階を考慮したナビゲーション
- 機械学習モデルを用いた効率的なノード追加
