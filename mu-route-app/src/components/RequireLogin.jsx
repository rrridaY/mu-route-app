import React, { useCallback, useEffect, useState } from "react";
import { fetchMe, login, logout } from "../services/api";
import LoadingSpinner from "./LoadingSpinner";

// ログインしている場合だけ中身を表示する。
// 認証の本体はサーバー側にあり、ここは画面の切り替えだけを行う。
// children は、セッション切れを知らせる関数を受け取る関数
const RequireLogin = ({ children }) => {
    const [user, setUser] = useState(null);
    const [checking, setChecking] = useState(true);
    const [message, setMessage] = useState(null);
    const [form, setForm] = useState({ username: "", password: "" });

    useEffect(() => {
        fetchMe()
            .then(setUser)
            .catch((error) => {
                if (error.status !== 401) setMessage(error.message);
            })
            .finally(() => setChecking(false));
    }, []);

    const handleSessionExpired = useCallback(() => {
        setUser(null);
        setMessage("ログインの有効期限が切れました。もう一度ログインしてください");
    }, []);

    const handleSubmit = async (event) => {
        event.preventDefault();
        try {
            setUser(await login(form.username, form.password));
            setMessage(null);
            setForm({ username: "", password: "" });
        } catch (error) {
            setMessage(error.message);
        }
    };

    const handleLogout = async () => {
        try {
            await logout();
            setUser(null);
        } catch (error) {
            alert(`ログアウトできませんでした: ${error.message}`);
        }
    };

    if (checking) return <LoadingSpinner />;

    if (!user) {
        return (
            <form onSubmit={handleSubmit} style={{ maxWidth: '300px', margin: '40px auto' }}>
                <h2>管理者ログイン</h2>
                {message && <div role="alert" style={{ color: '#721c24', marginBottom: '10px' }}>{message}</div>}
                <label style={{ display: 'block', marginBottom: '10px' }}>
                    ユーザー名
                    <input
                        type="text"
                        autoComplete="username"
                        required
                        value={form.username}
                        onChange={(e) => setForm({ ...form, username: e.target.value })}
                        style={{ width: '100%' }}
                    />
                </label>
                <label style={{ display: 'block', marginBottom: '10px' }}>
                    パスワード
                    <input
                        type="password"
                        autoComplete="current-password"
                        required
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        style={{ width: '100%' }}
                    />
                </label>
                <button type="submit">ログイン</button>
            </form>
        );
    }

    return (
        <>
            <div style={{ textAlign: 'right', padding: '4px 10px' }}>
                {user.username} でログイン中
                <button onClick={handleLogout} style={{ marginLeft: '8px' }}>ログアウト</button>
            </div>
            {children(handleSessionExpired)}
        </>
    );
};

export default RequireLogin;
