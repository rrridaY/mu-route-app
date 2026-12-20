const { Pool } = require('pg');

// 既定値は docker-compose.yml の開発用 DB
const connectionString =
    process.env.DATABASE_URL || 'postgres://mu_route:mu_route_dev@localhost:5432/mu_route';

const pool = new Pool({ connectionString });

// 待機中の接続が切れても、プロセスを落とさない
pool.on('error', (error) => console.error('Database connection error:', error.message));

// 複数の SQL を、すべて成功か、すべて取り消しにする
const transaction = async (work) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const result = await work(client);
        await client.query('COMMIT');
        return result;
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
};

module.exports = { pool, transaction };
