// data/mapdata.json の内容を、ID を保ったまま空の DB に投入する
const path = require('path');
const { pool, transaction } = require('./pool');
const { validateMapData } = require('../validation');

const seed = (data) => {
    const { errors } = validateMapData(data);
    if (errors.length > 0) {
        throw new Error(`Invalid map data:\n${errors.join('\n')}`);
    }

    return transaction(async (client) => {
        const { rows } = await client.query('SELECT count(*)::int AS count FROM nodes');
        if (rows[0].count > 0) {
            throw new Error('nodes テーブルが空ではないため、投入を中止しました');
        }

        for (const [id, node] of Object.entries(data.nodes)) {
            await client.query(
                'INSERT INTO nodes (id, name, latitude, longitude, entrance) VALUES ($1, $2, $3, $4, $5)',
                [id, node.name, node.latitude, node.longitude, node.entrance]
            );
        }
        for (const [id, edge] of Object.entries(data.edges)) {
            await client.query(
                'INSERT INTO edges (id, name, start_id, end_id) VALUES ($1, $2, $3, $4)',
                [id, edge.name, edge.start, edge.end]
            );
        }

        // 次の採番を metadata に合わせ、過去に削除した ID を再利用しない
        for (const [table, nextId] of [
            ['nodes', data.metadata.nextnodeid],
            ['edges', data.metadata.nextedgeid],
        ]) {
            await client.query("SELECT setval(pg_get_serial_sequence($1, 'id'), $2, false)", [table, nextId]);
        }

        return { nodes: Object.keys(data.nodes).length, edges: Object.keys(data.edges).length };
    });
};

module.exports = { seed };

if (require.main === module) {
    const data = require(path.join(__dirname, '..', 'data', 'mapdata.json'));
    Promise.resolve()
        .then(() => seed(data))
        .then((count) => console.log(`Inserted ${count.nodes} nodes, ${count.edges} edges`))
        .catch((error) => {
            console.error(error.message);
            process.exitCode = 1;
        })
        .finally(() => pool.end());
}
