const express = require('express');
const { OperationError } = require('../errors');
const { authenticate } = require('./users');
const { SESSION_HOURS, createSession, findUser, deleteSession } = require('./sessions');
const { isLimited, recordAttempt, clearAttempts } = require('./rateLimit');

const COOKIE_NAME = 'session';

// HttpOnly: 画面のスクリプトから読めない。SameSite: 他のサイトからの操作に送られない
const cookieOptions = {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
};

const readToken = (req) => {
    const pairs = (req.headers.cookie || '').split(';').map((part) => part.trim().split('='));
    return pairs.find(([name]) => name === COOKIE_NAME)?.[1];
};

const handle = (fn) => (req, res, next) => fn(req, res, next).catch(next);

// ログインしていなければ 401。地図を変更する API の前に置く
const requireAuth = handle(async (req, res, next) => {
    req.user = await findUser(readToken(req));
    if (!req.user) {
        throw new OperationError(401, 'ログインしてください');
    }
    next();
});

const router = express.Router();

router.post('/login', handle(async (req, res) => {
    if (isLimited(req.ip)) {
        throw new OperationError(429, 'ログインの失敗が続いています。15 分後にやり直してください');
    }
    recordAttempt(req.ip);

    const user = await authenticate(req.body?.username, req.body?.password);
    if (!user) {
        throw new OperationError(401, 'ユーザー名かパスワードが違います');
    }
    clearAttempts(req.ip);

    const token = await createSession(user.id);
    res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: SESSION_HOURS * 60 * 60 * 1000 });
    res.json({ username: user.username });
}));

router.post('/logout', handle(async (req, res) => {
    await deleteSession(readToken(req));
    res.clearCookie(COOKIE_NAME, cookieOptions);
    res.status(204).end();
}));

router.get('/me', requireAuth, (req, res) => {
    res.json({ username: req.user.username });
});

module.exports = { router, requireAuth };
