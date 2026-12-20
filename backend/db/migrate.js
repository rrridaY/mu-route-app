// db/migrations の SQL を、未適用のものだけ順に実行する
const fs = require('fs');
const path = require('path');
const { pool, transaction } = require('./pool');

const migrationsDir = path.join(__dirname, 'migrations');

const migrate = () => transaction(async (client) => {
    // 同時に実行されても、二重に適用しないようにする
    await client.query('SELECT pg_advisory_xact_lock(1)');
    await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY)');
    const { rows } = await client.query('SELECT name FROM schema_migrations');
    const applied = new Set(rows.map((row) => row.name));

    const pending = fs.readdirSync(migrationsDir)
        .filter((file) => file.endsWith('.sql') && !applied.has(file))
        .sort();
    for (const file of pending) {
        await client.query(fs.readFileSync(path.join(migrationsDir, file), 'utf8'));
        await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);
    }
    return pending;
});

module.exports = { migrate };

if (require.main === module) {
    migrate()
        .then((done) => console.log(done.length ? `Applied: ${done.join(', ')}` : 'Already up to date'))
        .catch((error) => {
            console.error(error.message);
            process.exitCode = 1;
        })
        .finally(() => pool.end());
}
