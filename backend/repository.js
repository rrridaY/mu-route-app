// nodes / edges の読み書き。API の形（ID は文字列、start / end）と DB の列の変換もここで行う
const { pool } = require('./db/pool');
const { validateNode, validateEdge } = require('./validation');
const { OperationError } = require('./errors');

const NODE_COLUMNS = { name: 'name', latitude: 'latitude', longitude: 'longitude', entrance: 'entrance' };
const EDGE_COLUMNS = { name: 'name', start: 'start_id', end: 'end_id' };

const NODE_SELECT = 'id, name, latitude, longitude, entrance';
const EDGE_SELECT = 'id, name, start_id::text AS "start", end_id::text AS "end"';

// URL の ID が DB の integer に入らない形なら、存在しないものとして扱う
const isId = (id) => /^[1-9]\d*$/.test(id) && Number(id) <= 2147483647;

const toResource = ({ id, ...fields }) => ({ id: String(id), ...fields });

// 一覧は ID をキーにしたオブジェクトで返す
const toMap = (rows) => Object.fromEntries(rows.map(({ id, ...fields }) => [id, fields]));

// DB の制約違反を、API のエラーに変換する
const toOperationError = (error) => {
    const invalid = (message) => new OperationError(422, 'Validation failed', [message]);
    switch (error.constraint) {
        case 'edges_start_fk':
            return invalid('start: 存在するノード ID を指定してください');
        case 'edges_end_fk':
            return invalid('end: 存在するノード ID を指定してください');
        case 'edges_no_self_loop':
            return invalid('start と end は別のノードにしてください');
        case 'edges_unique_pair':
            return new OperationError(409, 'Edge already exists between these nodes');
        default:
            return error;
    }
};

const query = async (sql, params) => {
    try {
        return await pool.query(sql, params);
    } catch (error) {
        throw toOperationError(error);
    }
};

// ID など、クライアントに変更させない項目が混ざっていたら拒否する
const checkInput = (input, columns) => {
    if (input === null || typeof input !== 'object' || Array.isArray(input)) {
        throw new OperationError(400, 'Request body must be a JSON object');
    }
    const unknown = Object.keys(input).filter((key) => !Object.hasOwn(columns, key));
    if (unknown.length > 0) {
        throw new OperationError(422, 'Validation failed', unknown.map((key) => `${key}: 指定できない項目です`));
    }
};

const assertValid = (errors) => {
    if (errors.length > 0) {
        throw new OperationError(422, 'Validation failed', errors);
    }
};

const createResource = ({ table, columns, select, validate, label }) => {
    const notFound = () => new OperationError(404, `${label} not found`);

    const list = async () => toMap((await query(`SELECT ${select} FROM ${table} ORDER BY id`)).rows);

    const find = async (id) => {
        if (!isId(id)) throw notFound();
        const { rows } = await query(`SELECT ${select} FROM ${table} WHERE id = $1`, [id]);
        if (rows.length === 0) throw notFound();
        return toResource(rows[0]);
    };

    // 列名は columns に定義したものだけを使い、値はすべてプレースホルダーで渡す
    const create = async (input) => {
        checkInput(input, columns);
        const item = { ...input };
        if (table === 'nodes' && item.entrance === undefined) item.entrance = false;
        const hasName = item.name !== undefined && item.name !== '';
        assertValid(validate(hasName ? item : { ...item, name: '' }));
        if (!hasName) delete item.name;

        const keys = Object.keys(item);
        const names = keys.map((key) => columns[key]);
        const params = keys.map((key) => item[key]);
        const values = params.map((_, i) => `$${i + 1}`);
        // 名前を省略した場合は、採番した ID から "Node 5" の形にする
        if (!hasName) {
            names.push('name');
            values.push(`'${label} ' || currval(pg_get_serial_sequence('${table}', 'id'))`);
        }

        const { rows } = await query(
            `INSERT INTO ${table} (${names.join(', ')}) VALUES (${values.join(', ')}) RETURNING ${select}`,
            params
        );
        return toResource(rows[0]);
    };

    const update = async (id, input) => {
        const current = await find(id);
        checkInput(input, columns);
        const { id: currentId, ...fields } = current;
        assertValid(validate({ ...fields, ...input }));

        const keys = Object.keys(input);
        if (keys.length === 0) return current;
        const assignments = keys.map((key, i) => `${columns[key]} = $${i + 2}`);
        const { rows } = await query(
            `UPDATE ${table} SET ${assignments.join(', ')} WHERE id = $1 RETURNING ${select}`,
            [currentId, ...keys.map((key) => input[key])]
        );
        if (rows.length === 0) throw notFound();
        return toResource(rows[0]);
    };

    const remove = async (id) => {
        if (!isId(id)) throw notFound();
        const { rowCount } = await query(`DELETE FROM ${table} WHERE id = $1`, [id]);
        if (rowCount === 0) throw notFound();
    };

    return { list, create, update, remove };
};

const nodes = createResource({
    table: 'nodes', columns: NODE_COLUMNS, select: NODE_SELECT, validate: validateNode, label: 'Node',
});
// ノードの削除では、つながるエッジも DB の ON DELETE CASCADE で消える
const edges = createResource({
    table: 'edges', columns: EDGE_COLUMNS, select: EDGE_SELECT, validate: validateEdge, label: 'Edge',
});

// 1 つの SQL で読むことで、ノードとエッジが食い違わないようにする
const getMapData = async () => {
    const { rows } = await query(`
        SELECT
            (SELECT coalesce(json_object_agg(id, json_build_object(
                'name', name, 'latitude', latitude, 'longitude', longitude, 'entrance', entrance
            ) ORDER BY id), '{}') FROM nodes) AS nodes,
            (SELECT coalesce(json_object_agg(id, json_build_object(
                'name', name, 'start', start_id::text, 'end', end_id::text
            ) ORDER BY id), '{}') FROM edges) AS edges
    `);
    return rows[0];
};

module.exports = { nodes, edges, getMapData };
