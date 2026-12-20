// ログインの総当たり対策。同じ IP からの失敗が続いたら、しばらく受け付けない。
// 回数はメモリに持つため、再起動で消え、サーバーが 1 台の構成が前提
const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;

const failures = new Map(); // IP -> { count, resetAt }

const current = (ip) => {
    const entry = failures.get(ip);
    if (entry && entry.resetAt > Date.now()) return entry;
    failures.delete(ip);
    return null;
};

const isLimited = (ip) => (current(ip)?.count ?? 0) >= MAX_FAILURES;

// 照合を始める前に数えることで、同時に大量に送られても上限を超えないようにする
const recordAttempt = (ip) => {
    const entry = current(ip) || { count: 0, resetAt: Date.now() + WINDOW_MS };
    entry.count += 1;
    failures.set(ip, entry);
};

const clearAttempts = (ip) => failures.delete(ip);

module.exports = { MAX_FAILURES, isLimited, recordAttempt, clearAttempts };
