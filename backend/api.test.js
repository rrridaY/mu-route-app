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

const fs = require('fs');
const os = require('os');
const path = require('path');

// 画面の配信を確認するための仮のビルド結果
const staticDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mu-route-static-'));
fs.writeFileSync(path.join(staticDir, 'index.html'), '<!doctype html><title>app</title>');
process.env.STATIC_DIR = staticDir;

const app = require('./server');
const { pool } = require('./db/pool');
const { migrate } = require('./db/migrate');
const { seed } = require('./db/seed');
const { saveUser } = require('./auth/users');
const { MAX_FAILURES } = require('./auth/rateLimit');
const crypto = require('crypto');

// テストのたびに作る使い捨ての値
const password = crypto.randomBytes(18).toString('base64url');
let sessionCookie = '';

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

    await saveUser('tester', password);
    const response = await login('tester', password);
    sessionCookie = response.cookie;
});

test.after(async () => {
    server?.close();
    fs.rmSync(staticDir, { recursive: true, force: true });
    await pool.end();
    await runAsAdmin(`DROP DATABASE IF EXISTS ${testDatabase}`);
});

const request = async (method, url, body, cookie = sessionCookie) => {
    const response = await fetch(`${baseUrl}${url}`, {
        method,
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: typeof body === 'string' ? body : JSON.stringify(body),
    });
    const text = await response.text();
    return {
        status: response.status,
        body: text ? JSON.parse(text) : null,
        setCookie: response.headers.get('set-cookie'),
        cookie: response.headers.get('set-cookie')?.split(';')[0],
    };
};

const login = (username, value) => request('POST', '/auth/login', { username, password: value }, '');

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

test('経路を返し、経路がない場合などを区別する', async () => {
    const add = async (latitude, longitude) =>
        (await request('POST', '/nodes', { latitude, longitude })).body.id;
    const a = await add(10, 10);
    const b = await add(10, 10.001);
    const c = await add(10, 10.002);
    const isolated = await add(11, 11);
    await request('POST', '/edges', { start: a, end: b });
    await request('POST', '/edges', { start: b, end: c });

    const found = await request('GET', `/route?from=${a}&to=${c}`);
    assert.equal(found.status, 200);
    assert.deepEqual(found.body.nodes.map((node) => node.id), [a, b, c]);
    assert.equal(found.body.edges.length, 2);
    assert.ok(found.body.totalDistance > 200);

    assert.equal((await request('GET', `/route?from=${a}&to=${isolated}`)).status, 404);
    assert.equal((await request('GET', `/route?from=${a}&to=999999`)).status, 404);
    assert.equal((await request('GET', `/route?from=${a}`)).status, 400);
    assert.equal((await request('GET', `/route?from=${a}&from=${b}&to=${c}`)).status, 400);
});

test('ログインしていないと地図を変更できないが、閲覧はできる', async () => {
    for (const [method, url] of [
        ['POST', '/nodes'], ['PATCH', '/nodes/3'], ['DELETE', '/nodes/3'],
        ['POST', '/edges'], ['PATCH', '/edges/3'], ['DELETE', '/edges/3'],
        ['GET', '/auth/me'],
    ]) {
        assert.equal((await request(method, url, undefined, '')).status, 401, `${method} ${url}`);
    }
    assert.equal((await request('DELETE', '/nodes/3', undefined, 'session=forged')).status, 401);
    assert.equal((await request('GET', '/data', undefined, '')).status, 200);
});

test('ログインは HttpOnly の Cookie を発行し、ログアウトで無効になる', async () => {
    const response = await login('tester', password);
    assert.equal(response.status, 200);
    assert.match(response.setCookie, /HttpOnly/);
    assert.match(response.setCookie, /SameSite=Lax/);
    assert.equal((await request('GET', '/auth/me', undefined, response.cookie)).body.username, 'tester');

    assert.equal((await request('POST', '/auth/logout', undefined, response.cookie)).status, 204);
    assert.equal((await request('GET', '/auth/me', undefined, response.cookie)).status, 401);
});

test('期限切れのセッションは使えない', async () => {
    const { cookie } = await login('tester', password);
    await pool.query("UPDATE sessions SET expires_at = now() - interval '1 second'");
    assert.equal((await request('GET', '/auth/me', undefined, cookie)).status, 401);
});

test('画面を配信し、API の 404 は JSON のまま', async () => {
    const origin = baseUrl.replace(/\/api$/, '');
    for (const url of ['/', '/client', '/map-editor']) {
        const response = await fetch(`${origin}${url}`, { headers: { Accept: 'text/html' } });
        assert.equal(response.status, 200, url);
        assert.match(await response.text(), /<title>app/);
    }
    const missing = await fetch(`${origin}/api/unknown`, { headers: { Accept: 'text/html' } });
    assert.equal(missing.status, 404);
    assert.match(missing.headers.get('content-type'), /json/);
    assert.equal((await fetch(`${origin}/missing.js`)).status, 404);
    assert.equal((await request('GET', '/health')).status, 200);
});

// 同じ IP を締め出すので、最後に実行する
test('ログインの失敗が続くと 429 になる', async () => {
    assert.equal((await login('nobody', password)).status, 401);
    for (let i = 1; i < MAX_FAILURES; i++) {
        assert.equal((await login('tester', 'wrong')).status, 401);
    }
    assert.equal((await login('tester', password)).status, 429);
});
