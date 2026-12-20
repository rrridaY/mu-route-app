// ログイン状態は DB で管理し、ブラウザには推測できないトークンだけを渡す
const crypto = require('crypto');
const { pool } = require('../db/pool');

const SESSION_HOURS = 8;
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const createSession = async (userId) => {
    const token = crypto.randomBytes(32).toString('base64url');
    await pool.query('DELETE FROM sessions WHERE expires_at <= now()');
    await pool.query(
        'INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + make_interval(hours => $3))',
        [hashToken(token), userId, SESSION_HOURS]
    );
    return token;
};

// 有効なセッションの利用者を返す。なければ null
const findUser = async (token) => {
    if (!token) return null;
    const { rows } = await pool.query(
        `SELECT users.id, users.username
         FROM sessions JOIN users ON users.id = sessions.user_id
         WHERE sessions.token_hash = $1 AND sessions.expires_at > now()`,
        [hashToken(token)]
    );
    return rows[0] || null;
};

const deleteSession = async (token) => {
    if (token) await pool.query('DELETE FROM sessions WHERE token_hash = $1', [hashToken(token)]);
};

module.exports = { SESSION_HOURS, createSession, findUser, deleteSession };
