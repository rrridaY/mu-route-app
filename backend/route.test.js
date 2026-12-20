const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateDistance, findShortestPath, MinHeap } = require('./route');

// 1-2-3 は直線、4 は遠回り、5 はどこにもつながらない
const nodes = {
    1: { latitude: 0, longitude: 0 },
    2: { latitude: 0, longitude: 0.001 },
    3: { latitude: 0, longitude: 0.002 },
    4: { latitude: 0.01, longitude: 0.001 },
    5: { latitude: 1, longitude: 1 },
};
const edges = {
    10: { start: '1', end: '4' },
    11: { start: '4', end: '3' },
    12: { start: '1', end: '2' },
    13: { start: '2', end: '3' },
};

test('緯度 1 度は約 111 km', () => {
    const distance = calculateDistance({ latitude: 0, longitude: 0 }, { latitude: 1, longitude: 0 });
    assert.ok(Math.abs(distance - 111195) < 1, String(distance));
});

test('辺の数ではなく、距離が短い経路を選ぶ', () => {
    const route = findShortestPath(nodes, edges, '1', '3');
    assert.deepEqual(route.nodeIds, ['1', '2', '3']);
    assert.deepEqual(route.edgeIds, ['12', '13']);
    assert.ok(Math.abs(route.totalDistance - calculateDistance(nodes[1], nodes[3])) < 1e-6);
});

test('道は逆向きにも通れる', () => {
    assert.deepEqual(findShortestPath(nodes, edges, '3', '1').nodeIds, ['3', '2', '1']);
});

test('出発地と目的地が同じなら距離 0', () => {
    assert.deepEqual(findShortestPath(nodes, edges, '2', '2'), { nodeIds: ['2'], edgeIds: [], totalDistance: 0 });
});

test('つながっていなければ null', () => {
    assert.equal(findShortestPath(nodes, edges, '1', '5'), null);
});

test('MinHeap は小さい順に取り出す', () => {
    const heap = new MinHeap();
    const values = Array.from({ length: 500 }, (_, i) => (i * 7919) % 101);
    values.forEach((distance) => heap.push({ distance }));
    const popped = [];
    while (heap.size > 0) popped.push(heap.pop().distance);
    assert.deepEqual(popped, [...values].sort((a, b) => a - b));
});
