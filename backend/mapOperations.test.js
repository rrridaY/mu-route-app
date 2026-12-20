const test = require('node:test');
const assert = require('node:assert/strict');
const {
    createNode,
    updateNode,
    deleteNode,
    createEdge,
    updateEdge,
    deleteEdge,
} = require('./mapOperations');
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

test('存在しない ID は 404', () => {
    assert.throws(() => deleteNode(sampleData(), '99'), { status: 404 });
    assert.throws(() => deleteNode(sampleData(), 'toString'), { status: 404 });
    assert.throws(() => updateNode(sampleData(), '99', {}), { status: 404 });
    assert.throws(() => updateEdge(sampleData(), '99', {}), { status: 404 });
    assert.throws(() => deleteEdge(sampleData(), '99'), { status: 404 });
});

test('ノードの追加はサーバーが採番し、省略した項目を補う', () => {
    const { data, id, item } = createNode(sampleData(), { latitude: 34.7, longitude: 136.5 });
    assert.equal(id, '4');
    assert.deepEqual(item, { name: 'Node 4', latitude: 34.7, longitude: 136.5, entrance: false });
    assert.equal(data.metadata.nextnodeid, 5);
});

test('ノードの更新は指定した項目だけを変える', () => {
    const { item } = updateNode(sampleData(), '1', { name: 'Z' });
    assert.deepEqual(item, { ...sampleData().nodes[1], name: 'Z' });
});

test('不正な入力は拒否する', () => {
    assert.throws(() => createNode(sampleData(), { latitude: 91, longitude: 0 }), { status: 422 });
    assert.throws(() => updateNode(sampleData(), '1', { id: '9' }), { status: 422 });
    assert.throws(() => createNode(sampleData(), []), { status: 400 });
    assert.throws(() => createEdge(sampleData(), { start: '1', end: '99' }), { status: 422 });
    assert.throws(() => updateEdge(sampleData(), '1', { end: '1' }), { status: 422 });
});

test('同じ 2 ノードを結ぶエッジは、向きが逆でも追加できない', () => {
    assert.throws(() => createEdge(sampleData(), { start: '2', end: '1' }), { status: 409 });
    assert.throws(() => updateEdge(sampleData(), '2', { start: '1', end: '2' }), { status: 409 });
    assert.equal(updateEdge(sampleData(), '1', { name: 'x' }).item.name, 'x');
});

test('エッジの追加と削除', () => {
    const data = deleteEdge(sampleData(), '1');
    assert.deepEqual(Object.keys(data.edges), ['2', '3']);
    const { id, item } = createEdge(data, { start: '1', end: '2' });
    assert.equal(id, '4');
    assert.equal(item.name, 'Edge 4');
});
