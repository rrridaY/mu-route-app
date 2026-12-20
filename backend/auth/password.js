// パスワードのハッシュ化（Node.js 標準の scrypt。利用者ごとにソルトを作る）
const crypto = require('crypto');
const { promisify } = require('util');

const scrypt = promisify(crypto.scrypt);
const KEY_LENGTH = 64;

const hashPassword = async (password) => {
    const salt = crypto.randomBytes(16);
    const key = await scrypt(password, salt, KEY_LENGTH);
    return `${salt.toString('hex')}:${key.toString('hex')}`;
};

const verifyPassword = async (password, stored) => {
    const [salt, key] = stored.split(':');
    const actual = await scrypt(password, Buffer.from(salt, 'hex'), KEY_LENGTH);
    // 比較にかかる時間から中身を推測されないようにする
    return crypto.timingSafeEqual(actual, Buffer.from(key, 'hex'));
};

module.exports = { hashPassword, verifyPassword };
