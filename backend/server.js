const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const repository = require('./repository');
const { OperationError } = require('./errors');
const { findShortestPath } = require('./route');
const auth = require('./auth/routes');
const { pool } = require('./db/pool');

const app = express();
const port = process.env.PORT || 3001;
// Cookie を受け付けるフロントエンドの URL
const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:3000';

// プロキシの背後で動かす場合は、段数を指定して接続元の IP を正しく取る（ログインの回数制限に使う）
if (process.env.TRUST_PROXY) {
    app.set('trust proxy', Number(process.env.TRUST_PROXY));
}

app.use(cors({ origin: corsOrigin, credentials: true }));
app.use(express.json());

// Express 4 は async 関数の例外を拾わないため、エラーハンドラーに渡す
const handle = (fn) => (req, res, next) => fn(req, res).catch(next);

// 死活監視。DB に接続できなければ 500
app.get('/api/health', handle(async (req, res) => {
    await pool.query('SELECT 1');
    res.json({ status: 'ok' });
}));

// data GET request (利用者画面とエディタの初期読み込み)
app.get('/api/data', handle(async (req, res) => {
    res.json(await repository.getMapData());
}));

// 最短経路の探索。?from=出発ノードID&to=目的ノードID
app.get('/api/route', handle(async (req, res) => {
    const { from, to } = req.query;
    // ?from=1&from=2 のように配列になる指定も拒否する
    if (typeof from !== 'string' || typeof to !== 'string' || !from || !to) {
        throw new OperationError(400, 'from と to を 1 つずつ指定してください');
    }

    const { nodes, edges } = await repository.getMapData();
    for (const id of [from, to]) {
        if (!Object.hasOwn(nodes, id)) {
            throw new OperationError(404, `ノード ${id} が見つかりません`);
        }
    }

    const route = findShortestPath(nodes, edges, from, to);
    if (!route) {
        throw new OperationError(404, '指定されたノード間に経路が存在しません');
    }

    res.json({
        totalDistance: route.totalDistance,
        nodes: route.nodeIds.map((id) => ({ id, ...nodes[id] })),
        edges: route.edgeIds.map((id) => ({ id, ...edges[id] })),
    });
}));

app.use('/api/auth', auth.router);

// nodes / edges の REST API（変更はログインが必要）
for (const name of ['nodes', 'edges']) {
    const base = `/api/${name}`;
    const resource = repository[name];

    app.get(base, handle(async (req, res) => {
        res.json(await resource.list());
    }));

    app.post(base, auth.requireAuth, handle(async (req, res) => {
        const item = await resource.create(req.body);
        res.status(201).location(`${base}/${item.id}`).json(item);
    }));

    app.patch(`${base}/:id`, auth.requireAuth, handle(async (req, res) => {
        res.json(await resource.update(req.params.id, req.body));
    }));

    app.delete(`${base}/:id`, auth.requireAuth, handle(async (req, res) => {
        await resource.remove(req.params.id);
        res.status(204).end();
    }));
}

// ビルド済みの画面があれば配信する。画面と API を同じサイトにすることで Cookie が使える
const staticDir = process.env.STATIC_DIR || path.join(__dirname, 'public');
if (fs.existsSync(path.join(staticDir, 'index.html'))) {
    app.use(express.static(staticDir));
    // /client などを直接開いた場合は、画面側のルーティングに任せる
    app.get(/^(?!\/api(\/|$))/, (req, res, next) => {
        if (!req.accepts('html') || path.extname(req.path)) return next();
        res.sendFile(path.resolve(staticDir, 'index.html'));
    });
}

// 該当するルートがない場合も JSON で返す
app.use((req, res) => {
    res.status(404).json({ error: 'Not found' });
});

// error handler (操作のエラー、壊れた JSON、想定外の例外)
app.use((error, req, res, next) => {
    console.error('Request error:', error.message);
    if (error instanceof OperationError) {
        return res.status(error.status).json({ error: error.message, details: error.details });
    }
    const status = error.status || 500;
    res.status(status).json({
        error: error.type === 'entity.parse.failed' ? 'Invalid JSON' : status < 500 ? error.message : 'Internal server error',
    });
});

// Start the server (テストから読み込むときは起動しない)
if (require.main === module) {
    const server = app.listen(port, () => {
        console.log(`Server is running on http://localhost:${port}`);
    });
    // コンテナの停止時は、処理中のリクエストを終えてから DB の接続を閉じる
    for (const signal of ['SIGTERM', 'SIGINT']) {
        process.once(signal, () => server.close(() => pool.end()));
    }
}

module.exports = app;
