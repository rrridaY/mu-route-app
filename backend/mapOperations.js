// 地図データに対する操作。ファイル入出力は持たず、新しいデータを返す
const { validateMapData } = require('./validation');

const NODE_FIELDS = ['name', 'latitude', 'longitude', 'entrance'];
const EDGE_FIELDS = ['name', 'start', 'end'];

// HTTP ステータスを持つエラー
class OperationError extends Error {
    constructor(status, message, details) {
        super(message);
        this.status = status;
        this.details = details;
    }
}

const findItem = (items, id, label) => {
    if (!Object.hasOwn(items, id)) {
        throw new OperationError(404, `${label} not found`);
    }
    return items[id];
};

// ID など、クライアントに変更させない項目が混ざっていたら拒否する
const checkInput = (input, fields) => {
    if (input === null || typeof input !== 'object' || Array.isArray(input)) {
        throw new OperationError(400, 'Request body must be a JSON object');
    }
    const unknown = Object.keys(input).filter((key) => !fields.includes(key));
    if (unknown.length > 0) {
        throw new OperationError(422, 'Validation failed', unknown.map((key) => `${key}: 指定できない項目です`));
    }
};

// 変更後のデータ全体が、保存データのルールを満たすか確認する
const assertValid = (data) => {
    const { errors } = validateMapData(data);
    if (errors.length > 0) {
        throw new OperationError(422, 'Validation failed', errors);
    }
};

// 向きが逆でも、同じ 2 ノードを結ぶエッジは 1 本だけ
const assertNoDuplicateEdge = (edges, id, { start, end }) => {
    const duplicated = Object.entries(edges).some(([otherId, other]) =>
        otherId !== id &&
        ((other.start === start && other.end === end) ||
            (other.start === end && other.end === start))
    );
    if (duplicated) {
        throw new OperationError(409, 'Edge already exists between these nodes');
    }
};

const putNode = (data, id, node, metadata = data.metadata) => {
    const updated = { ...data, nodes: { ...data.nodes, [id]: node }, metadata };
    assertValid(updated);
    return { data: updated, id, item: node };
};

const putEdge = (data, id, edge, metadata = data.metadata) => {
    const updated = { ...data, edges: { ...data.edges, [id]: edge }, metadata };
    assertValid(updated);
    assertNoDuplicateEdge(data.edges, id, edge);
    return { data: updated, id, item: edge };
};

// ID はサーバー側で採番する
const createNode = (data, input) => {
    checkInput(input, NODE_FIELDS);
    const id = String(data.metadata.nextnodeid);
    const node = { entrance: false, ...input, name: input.name || `Node ${id}` };
    return putNode(data, id, node, { ...data.metadata, nextnodeid: data.metadata.nextnodeid + 1 });
};

const updateNode = (data, id, input) => {
    const current = findItem(data.nodes, id, 'Node');
    checkInput(input, NODE_FIELDS);
    return putNode(data, id, { ...current, ...input });
};

// ノードと、そのノードにつながるエッジをまとめて削除する
const deleteNode = (data, nodeId) => {
    findItem(data.nodes, nodeId, 'Node');
    const { [nodeId]: deleted, ...nodes } = data.nodes;
    const edges = Object.fromEntries(
        Object.entries(data.edges).filter(
            ([, edge]) => edge.start !== nodeId && edge.end !== nodeId
        )
    );
    return { ...data, nodes, edges };
};

const createEdge = (data, input) => {
    checkInput(input, EDGE_FIELDS);
    const id = String(data.metadata.nextedgeid);
    const edge = { ...input, name: input.name || `Edge ${id}` };
    return putEdge(data, id, edge, { ...data.metadata, nextedgeid: data.metadata.nextedgeid + 1 });
};

const updateEdge = (data, id, input) => {
    const current = findItem(data.edges, id, 'Edge');
    checkInput(input, EDGE_FIELDS);
    return putEdge(data, id, { ...current, ...input });
};

const deleteEdge = (data, edgeId) => {
    findItem(data.edges, edgeId, 'Edge');
    const { [edgeId]: deleted, ...edges } = data.edges;
    return { ...data, edges };
};

module.exports = {
    OperationError,
    createNode,
    updateNode,
    deleteNode,
    createEdge,
    updateEdge,
    deleteEdge,
};
