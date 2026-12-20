// 管理者の作成とパスワード変更: npm run user:create -- <ユーザー名>
// パスワードは入力を求める。自動化する場合は環境変数 ADMIN_PASSWORD で渡す
const readline = require('readline');
const { Writable } = require('stream');
const { pool } = require('../db/pool');
const { saveUser } = require('./users');

// 入力した文字を画面に表示しない
const askPassword = () => new Promise((resolve) => {
    let muted = false;
    const output = new Writable({
        write(chunk, encoding, callback) {
            if (!muted) process.stdout.write(chunk, encoding);
            callback();
        },
    });
    const rl = readline.createInterface({ input: process.stdin, output, terminal: true });
    rl.question('パスワード（12 文字以上）: ', (answer) => {
        rl.close();
        process.stdout.write('\n');
        resolve(answer);
    });
    muted = true;
});

const main = async () => {
    const username = process.argv[2];
    if (!username) {
        throw new Error('使い方: npm run user:create -- <ユーザー名>');
    }
    await saveUser(username, process.env.ADMIN_PASSWORD || await askPassword());
    console.log(`ユーザー ${username} を保存しました`);
};

main()
    .catch((error) => {
        console.error(error.message);
        process.exitCode = 1;
    })
    .finally(() => pool.end());
