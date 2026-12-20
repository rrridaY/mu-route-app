const test = require('node:test');
const assert = require('node:assert/strict');
const { validateMapData } = require('./validation');
const savedData = require('./data/mapdata.json');

const validData = () => ({
    nodes: {
        1: { name: 'A', latitude: 34.74, longitude: 136.52, entrance: false },
        2: { name: 'B', latitude: 34.75, longitude: 136.53, entrance: true },
    },
    edges: {
        1: { name: 'AB', start: '1', end: '2' },
    },
    metadata: { nextnodeid: 3, nextedgeid: 2 },
});

test('正しいデータはエラーも警告もない', () => {
    assert.deepEqual(validateMapData(validData()), { errors: [], warnings: [] });
});

test('保存済みの mapdata.json はエラーにならない', () => {
    assert.deepEqual(validateMapData(savedData).errors, []);
});

test('孤立ノードはエラーではなく警告になる', () => {
    const data = validData();
    data.edges = {};
    const result = validateMapData(data);
    assert.deepEqual(result.errors, []);
    assert.equal(result.warnings.length, 2);
});

// [説明, データを壊す操作, エラーの先頭]
const invalidCases = [
    ['nodes がない', (d) => delete d.nodes, 'nodes:'],
    ['ID が整数でない', (d) => { d.nodes.x = d.nodes[1]; }, 'nodes.x:'],
    ['ノードが null', (d) => { d.nodes[1] = null; }, 'nodes.1:'],
    ['name が数値', (d) => { d.nodes[1].name = 1; }, 'nodes.1.name:'],
    ['緯度が範囲外', (d) => { d.nodes[1].latitude = 91; }, 'nodes.1.latitude:'],
    ['経度が文字列', (d) => { d.nodes[1].longitude = '136'; }, 'nodes.1.longitude:'],
    ['entrance がない', (d) => delete d.nodes[1].entrance, 'nodes.1.entrance:'],
    ['存在しないノードを参照', (d) => { d.edges[1].end = '99'; }, 'edges.1.end:'],
    ['継承プロパティ名を参照', (d) => { d.edges[1].end = 'toString'; }, 'edges.1.end:'],
    ['自己ループ', (d) => { d.edges[1].end = '1'; }, 'edges.1:'],
    ['nextnodeid が小さい', (d) => { d.metadata.nextnodeid = 2; }, 'metadata.nextnodeid:'],
    ['nextedgeid がない', (d) => delete d.metadata.nextedgeid, 'metadata.nextedgeid:'],
];

for (const [name, breakData, prefix] of invalidCases) {
    test(`エラー: ${name}`, () => {
        const data = validData();
        breakData(data);
        const { errors } = validateMapData(data);
        assert.ok(errors.some((e) => e.startsWith(prefix)), errors.join('\n'));
    });
}
