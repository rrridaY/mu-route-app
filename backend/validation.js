// 地図データ（nodes / edges / metadata）の検証

const isPlainObject = (value) =>
    value !== null && typeof value === 'object' && !Array.isArray(value);

const isPositiveIntegerString = (value) => /^[1-9]\d*$/.test(value);

// 参照先の ID は、DB の integer の範囲に収まる正の整数の文字列
const isReferenceId = (value) =>
    typeof value === 'string' && isPositiveIntegerString(value) && Number(value) <= 2147483647;

const isInRange = (value, min, max) =>
    Number.isFinite(value) && value >= min && value <= max;

// 1 件分の項目の検証。API と一括投入の両方で使う
const validateNode = (node, at = '') => {
    const errors = [];
    if (typeof node.name !== 'string') {
        errors.push(`${at}name: 文字列にしてください`);
    }
    if (!isInRange(node.latitude, -90, 90)) {
        errors.push(`${at}latitude: -90〜90 の数値にしてください`);
    }
    if (!isInRange(node.longitude, -180, 180)) {
        errors.push(`${at}longitude: -180〜180 の数値にしてください`);
    }
    if (typeof node.entrance !== 'boolean') {
        errors.push(`${at}entrance: true か false にしてください`);
    }
    return errors;
};

// ノードが実在するかは、呼び出し側（一括投入）か DB の外部キー（API）で確認する
const validateEdge = (edge, at = '') => {
    const errors = [];
    if (typeof edge.name !== 'string') {
        errors.push(`${at}name: 文字列にしてください`);
    }
    for (const key of ['start', 'end']) {
        if (!isReferenceId(edge[key])) {
            errors.push(`${at}${key}: 存在するノード ID を指定してください`);
        }
    }
    if (edge.start === edge.end) {
        errors.push(`${at ? `${at.slice(0, -1)}: ` : ''}start と end は別のノードにしてください`);
    }
    return errors;
};

const validateNodes = (nodes, errors) => {
    for (const [id, node] of Object.entries(nodes)) {
        const at = `nodes.${id}`;
        if (!isPositiveIntegerString(id)) {
            errors.push(`${at}: ID は正の整数にしてください`);
        }
        if (!isPlainObject(node)) {
            errors.push(`${at}: オブジェクトにしてください`);
            continue;
        }
        errors.push(...validateNode(node, `${at}.`));
    }
};

const validateEdges = (edges, nodes, errors) => {
    for (const [id, edge] of Object.entries(edges)) {
        const at = `edges.${id}`;
        if (!isPositiveIntegerString(id)) {
            errors.push(`${at}: ID は正の整数にしてください`);
        }
        if (!isPlainObject(edge)) {
            errors.push(`${at}: オブジェクトにしてください`);
            continue;
        }
        errors.push(...validateEdge(edge, `${at}.`));
        for (const key of ['start', 'end']) {
            // hasOwn: "toString" などの継承プロパティを存在扱いにしない
            if (isReferenceId(edge[key]) && !Object.hasOwn(nodes, edge[key])) {
                errors.push(`${at}.${key}: 存在するノード ID を指定してください`);
            }
        }
    }
};

// 次に採番する ID は、既存のどの ID よりも大きくなければ上書きが起きる
const validateNextId = (metadata, key, items, errors) => {
    const nextId = metadata[key];
    const maxId = Object.keys(items)
        .filter(isPositiveIntegerString)
        .reduce((max, id) => Math.max(max, Number(id)), 0);
    if (!Number.isInteger(nextId) || nextId <= maxId) {
        errors.push(`metadata.${key}: ${maxId} より大きい整数にしてください`);
    }
};

// エッジのないノードは編集途中に普通にできるため、エラーではなく警告にする
const findIsolatedNodes = (nodes, edges) => {
    const connected = new Set(
        Object.values(edges).flatMap((edge) => [edge.start, edge.end])
    );
    return Object.keys(nodes)
        .filter((id) => !connected.has(id))
        .map((id) => `nodes.${id}: どのエッジにもつながっていません`);
};

const validateMapData = (data) => {
    if (!isPlainObject(data)) {
        return { errors: ['データはオブジェクトにしてください'], warnings: [] };
    }

    const errors = ['nodes', 'edges', 'metadata']
        .filter((key) => !isPlainObject(data[key]))
        .map((key) => `${key}: オブジェクトが必要です`);
    if (errors.length > 0) {
        return { errors, warnings: [] };
    }

    const { nodes, edges, metadata } = data;
    validateNodes(nodes, errors);
    validateEdges(edges, nodes, errors);
    validateNextId(metadata, 'nextnodeid', nodes, errors);
    validateNextId(metadata, 'nextedgeid', edges, errors);

    const warnings = errors.length === 0 ? findIsolatedNodes(nodes, edges) : [];
    return { errors, warnings };
};

module.exports = { validateMapData, validateNode, validateEdge };
