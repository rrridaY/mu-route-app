const { pool } = require('../db/pool');
const { hashPassword, verifyPassword } = require('./password');

const MIN_PASSWORD_LENGTH = 12;
const MAX_PASSWORD_LENGTH = 200;

// 同じ名前の利用者がいれば、パスワードを変更して既存のログインを無効にする
const saveUser = async (username, password) => {
    if (!username) {
        throw new Error('ユーザー名を指定してください');
    }
    if (password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
        throw new Error(`パスワードは ${MIN_PASSWORD_LENGTH}〜${MAX_PASSWORD_LENGTH} 文字にしてください`);
    }
    const { rows } = await pool.query(
        `INSERT INTO users (username, password_hash) VALUES ($1, $2)
         ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash
         RETURNING id`,
        [username, await hashPassword(password)]
    );
    await pool.query('DELETE FROM sessions WHERE user_id = $1', [rows[0].id]);
};

// 利用者がいない場合も同じ時間をかけて照合し、名前の有無を推測されないようにする
const dummyHash = hashPassword('dummy-password-for-timing');

const authenticate = async (username, password) => {
    if (typeof username !== 'string' || typeof password !== 'string' || password.length > MAX_PASSWORD_LENGTH) {
        return null;
    }
    const { rows } = await pool.query('SELECT id, username, password_hash FROM users WHERE username = $1', [username]);
    const user = rows[0];
    const matched = await verifyPassword(password, user ? user.password_hash : await dummyHash);
    return user && matched ? { id: user.id, username: user.username } : null;
};

module.exports = { saveUser, authenticate };
