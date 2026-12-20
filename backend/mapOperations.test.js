const test = require('node:test');
const assert = require('node:assert/strict');
const { deleteNode } = require('./mapOperations');
const { validateMapData } = require('./validation');

const sampleData = () => ({
    nodes: {
        1: { name: 'A', latitude: 34.74, longitude: 136.52, entrance: false },
        2: { name: 'B', latitude: 34.75, longitude: 136.53, entrance: false },
        3: { name: 'C', latitude: 34.76, longitude: 136.54, entrance: true },
    },
    edges: {
        1: { name: 'AB', start: '1', end: '2' },
        2: { name: 'BC', start: '2', end: '3' },
        3: { name: 'CA', start: '3', end: '1' },
    },
    metadata: { nextnodeid: 4, nextedgeid: 4 },
});

test('ノードと、start か end で参照するエッジを削除する', () => {
    const result = deleteNode(sampleData(), '2');
    assert.deepEqual(Object.keys(result.nodes), ['1', '3']);
    assert.deepEqual(Object.keys(result.edges), ['3']);
});

test('削除後のデータは検証を通り、ID は再利用されない', () => {
    const result = deleteNode(sampleData(), '3');
    assert.deepEqual(validateMapData(result).errors, []);
    assert.deepEqual(result.metadata, { nextnodeid: 4, nextedgeid: 4 });
});

test('元のデータは変更しない', () => {
    const data = sampleData();
    deleteNode(data, '1');
    assert.deepEqual(data, sampleData());
});

test('存在しない ID は null を返す', () => {
    assert.equal(deleteNode(sampleData(), '99'), null);
    assert.equal(deleteNode(sampleData(), 'toString'), null);
});
