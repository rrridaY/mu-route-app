// 本番は画面と API が同じサイトのため、相対パスで呼ぶ
const API_BASE_URL = process.env.REACT_APP_API_URL ??
    (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:3001');


/**
 * Fetch data from the API.
 * @returns {Promise<Object>} The data fetched from the API.
 */
export const fetchData = async () => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/data`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error fetching data:', error);
        throw error;
    }
};

// API 呼び出しの共通処理。失敗したときは、サーバーが返す理由を Error に含める
const request = async (method, path, body) => {
    const response = await fetch(`${API_BASE_URL}${path}`, {
        method,
        // ログインの Cookie を送受信する
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: body && JSON.stringify(body),
    });
    if (!response.ok) {
        const { error, details } = await response.json().catch(() => ({}));
        const reason = details ? details.join(' / ') : error;
        const failure = new Error(reason || `HTTP error! status: ${response.status}`);
        failure.status = response.status;
        throw failure;
    }
    return response.status === 204 ? null : response.json();
};

export const createNode = (node) => request('POST', '/api/nodes', node);
export const updateNode = (id, changes) => request('PATCH', `/api/nodes/${encodeURIComponent(id)}`, changes);
export const deleteNode = (id) => request('DELETE', `/api/nodes/${encodeURIComponent(id)}`);

export const createEdge = (edge) => request('POST', '/api/edges', edge);
export const updateEdge = (id, changes) => request('PATCH', `/api/edges/${encodeURIComponent(id)}`, changes);
export const deleteEdge = (id) => request('DELETE', `/api/edges/${encodeURIComponent(id)}`);

// 最短経路を取得する。経路がない場合などは、理由を含む Error になる
export const fetchRoute = (from, to) =>
    request('GET', `/api/route?${new URLSearchParams({ from, to })}`);

export const login = (username, password) => request('POST', '/api/auth/login', { username, password });
export const logout = () => request('POST', '/api/auth/logout');
export const fetchMe = () => request('GET', '/api/auth/me');
