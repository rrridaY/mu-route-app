const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

// 実データを壊さないよう、一時ファイルに向けてからサーバーを読み込む
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mu-route-'));
process.env.DATA_PATH = path.join(dir, 'mapdata.json');
fs.writeFileSync(process.env.DATA_PATH, JSON.stringify({
    nodes: {},
    edges: {},
    metadata: { nextnodeid: 1, nextedgeid: 1 },
}));
const app = require('./server');

let server;
let baseUrl;

test.before(async () => {
    await new Promise((resolve) => { server = app.listen(0, resolve); });
    baseUrl = `http://localhost:${server.address().port}/api`;
});

test.after(() => {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
});

const request = async (method, url, body) => {
    const response = await fetch(`${baseUrl}${url}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: typeof body === 'string' ? body : JSON.stringify(body),
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
};

test('ノードとエッジを追加、更新、削除できる', async () => {
    const a = await request('POST', '/nodes', { latitude: 34.74, longitude: 136.52 });
    const b = await request('POST', '/nodes', { latitude: 34.75, longitude: 136.53 });
    assert.equal(a.status, 201);
    assert.equal(b.body.id, '2');

    const edge = await request('POST', '/edges', { start: '1', end: '2' });
    assert.equal(edge.status, 201);

    const patched = await request('PATCH', '/nodes/1', { entrance: true });
    assert.equal(patched.status, 200);
    assert.equal(patched.body.entrance, true);

    assert.equal((await request('DELETE', '/nodes/1')).status, 204);
    assert.deepEqual((await request('GET', '/edges')).body, {});
    assert.deepEqual(Object.keys((await request('GET', '/nodes')).body), ['2']);
});

test('エラーは状況に合ったステータスで返す', async () => {
    assert.equal((await request('POST', '/nodes', '{bad')).status, 400);
    assert.equal((await request('POST', '/nodes', { latitude: 91, longitude: 0 })).status, 422);
    assert.equal((await request('PATCH', '/edges/99', {})).status, 404);
});

test('全データを上書きする POST /api/data はない', async () => {
    assert.equal((await request('POST', '/data', {})).status, 404);
    assert.equal((await request('GET', '/data')).status, 200);
});
