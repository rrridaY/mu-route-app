// docker compose up -d で DB を起動してから実行する
const test = require('node:test');
const assert = require('node:assert/strict');
const { Client } = require('pg');

// 開発中のデータを壊さないよう、テスト専用の DB を作ってから読み込む
const adminUrl = process.env.DATABASE_URL || 'postgres://mu_route:mu_route_dev@localhost:5432/mu_route';
const testDatabase = `mu_route_test_${process.pid}`;
const testUrl = new URL(adminUrl);
testUrl.pathname = `/${testDatabase}`;
process.env.DATABASE_URL = testUrl.href;

const app = require('./server');
const { pool } = require('./db/pool');
const { migrate } = require('./db/migrate');
const { seed } = require('./db/seed');

const runAsAdmin = async (sql) => {
    const client = new Client({ connectionString: adminUrl });
    await client.connect();
    try {
        await client.query(sql);
    } finally {
        await client.end();
    }
};

let server;
let baseUrl;

test.before(async () => {
    await runAsAdmin(`CREATE DATABASE ${testDatabase}`);
    await migrate();
    await new Promise((resolve) => { server = app.listen(0, resolve); });
    baseUrl = `http://localhost:${server.address().port}/api`;
});

test.after(async () => {
    server?.close();
    await pool.end();
    await runAsAdmin(`DROP DATABASE IF EXISTS ${testDatabase}`);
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

test('投入したデータは ID を保ち、次の採番は metadata に従う', async () => {
    const data = require('./data/mapdata.json');
    await seed(data);

    const { body } = await request('GET', '/data');
    assert.deepEqual(body, { nodes: data.nodes, edges: data.edges });
    const created = await request('POST', '/nodes', { latitude: 34.7, longitude: 136.5 });
    assert.equal(created.body.id, String(data.metadata.nextnodeid));
    assert.equal(created.body.name, `Node ${data.metadata.nextnodeid}`);
    await assert.rejects(seed(data), /空ではない/);
});

test('追加、更新、削除。ノードを消すとエッジも消える', async () => {
    const a = await request('POST', '/nodes', { name: 'A', latitude: 34.74, longitude: 136.52 });
    const b = await request('POST', '/nodes', { latitude: 34.75, longitude: 136.53 });
    assert.equal(a.status, 201);
    assert.equal(a.body.entrance, false);

    const edge = await request('POST', '/edges', { start: a.body.id, end: b.body.id });
    assert.equal(edge.status, 201);
    assert.equal(edge.body.name, `Edge ${edge.body.id}`);

    const patched = await request('PATCH', `/nodes/${a.body.id}`, { entrance: true });
    assert.equal(patched.body.entrance, true);
    assert.equal(patched.body.name, 'A');

    assert.equal((await request('DELETE', `/nodes/${a.body.id}`)).status, 204);
    const edges = (await request('GET', '/edges')).body;
    assert.equal(edges[edge.body.id], undefined);
    assert.equal((await request('DELETE', `/nodes/${a.body.id}`)).status, 404);
});

test('エラーは状況に合ったステータスで返す', async () => {
    const a = (await request('POST', '/nodes', { latitude: 1, longitude: 1 })).body.id;
    const b = (await request('POST', '/nodes', { latitude: 2, longitude: 2 })).body.id;
    const edge = (await request('POST', '/edges', { start: a, end: b })).body.id;

    const cases = [
        ['POST', '/nodes', '{bad', 400],
        ['POST', '/nodes', [], 400],
        ['POST', '/nodes', { latitude: 91, longitude: 0 }, 422],
        ['POST', '/nodes', { id: '1', latitude: 0, longitude: 0 }, 422],
        ['PATCH', `/nodes/${a}`, { latitude: 'x' }, 422],
        ['POST', '/edges', { start: a, end: '999999' }, 422],
        ['POST', '/edges', { start: a, end: '99999999999' }, 422],
        ['POST', '/edges', { start: a, end: a }, 422],
        ['POST', '/edges', { start: b, end: a }, 409],
        ['PATCH', `/edges/${edge}`, { end: a }, 422],
        ['PATCH', '/edges/abc', {}, 404],
        ['PATCH', '/nodes/99999999999', {}, 404],
        ['DELETE', '/edges/999999', undefined, 404],
        ['POST', '/data', {}, 404],
    ];
    for (const [method, url, body, status] of cases) {
        const response = await request(method, url, body);
        assert.equal(response.status, status, `${method} ${url} ${JSON.stringify(body)}`);
    }
});
