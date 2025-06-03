import React, { useState, useMemo, useCallback } from 'react';
import { Search } from 'lucide-react';
import '../styles/NodeSearch.css'; // スタイルシートのインポート


// useDebounceフック
function useDebounce(value, delay) {
    const [debouncedValue, setDebouncedValue] = useState(value);

    React.useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedValue(value);
        }, delay);

        return () => {
            clearTimeout(handler);
        };
    }, [value, delay]);

    return debouncedValue;
}

function NodeSearch({ nodeData,setSelectedNode }) {
    const [searchTerm, setSearchTerm] = useState('');
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);

    // 300msのdebounce
    const debouncedSearchTerm = useDebounce(searchTerm, 300);

    // 検索結果をフィルタリング
    const filteredNodes = useMemo(() => {
        if (!debouncedSearchTerm.trim()) return [];

        return Object.entries(nodeData)
            .filter(([id, node]) =>
                node.name.toLowerCase().includes(debouncedSearchTerm.toLowerCase())
            )
            .map(([id, node]) => ({ id, ...node }));
    }, [debouncedSearchTerm]);

    // 入力値の変更ハンドラ
    const handleSearchChange = useCallback((e) => {
        setSearchTerm(e.target.value);
        setIsDropdownOpen(true);
    }, []);

    // ノード選択ハンドラ
    const handleNodeSelect = useCallback((node) => {
        setSelectedNode(node.id); // TODO NodeID?
        setSearchTerm(node.name);
        setIsDropdownOpen(false);
    }, []);

    // 入力フォーカス時
    const handleFocus = useCallback(() => {
        setIsDropdownOpen(true);
    }, []);

    // 入力外クリック時
    const handleBlur = useCallback(() => {
        // 少し遅延させてクリックイベントを処理できるようにする
        setTimeout(() => setIsDropdownOpen(false), 200);
    }, []);

    // ホイール伝播防止用
    const handleWheel = (e) => {
        e.stopPropagation(); // ホイールイベントの伝播を防止
        e.preventDefault(); // デフォルトのスクロール動作を防止
        console.log('Wheel event stopped'); // デバッグ用ログ
    }

    return (
        <div className="node-search-container"
            onWheel={handleWheel} // ホイールイベントの伝播防止
            onMouseDown={(e) => e.stopPropagation()} // マウスダウンイベントの伝播防止
        >
            <h2 className="node-search-title">Node検索</h2>

            {/* 検索入力フィールド */}
            <div className="search-input-container">
                <div className="search-input-wrapper">
                    <Search className="search-icon" />
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={handleSearchChange}
                        onFocus={handleFocus}
                        onBlur={handleBlur}
                        placeholder="ノード名を検索..."
                        className="search-input"
                    />
                </div>

                {/* 検索結果ドロップダウン */}
                {isDropdownOpen && filteredNodes.length > 0 && (
                    <div className="dropdown-menu">
                        <div className="dropdown-content"
                            onWheel={handleWheel} // ドロップダウン内のホイールイベントの伝播防止
                            onMouseDown={(e) => e.stopPropagation()} // ドロップダウン内のクリックイベントの伝播防止
                            onMouseUp={(e) => e.stopPropagation()} // ドロップダウン内のクリックイベントの伝播防止
                            onMouseLeave={() => setIsDropdownOpen(false)} // ドロップダウン外にマウスが出たら閉じる
                        >
                            {filteredNodes.slice(0, 5).map((node, index) => (
                                <div
                                    key={node.id}
                                    onClick={() => handleNodeSelect(node)}
                                    className="dropdown-item"
                                >
                                    <div className="dropdown-item-content">
                                        <div>
                                            <p className="dropdown-item-name">{node.name}</p>
                                            <p className="dropdown-item-details">
                                                ID: {node.id} |
                                                {node.entrance ? ' 入口' : ' 通常ノード'}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ))}

                            {/* スクロール用の追加アイテム（5件以降） */}
                            {filteredNodes.length > 5 && (
                                <div className="dropdown-scroll-info">
                                    他に{filteredNodes.length - 5}件の結果があります
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* 検索結果なしメッセージ */}
                {isDropdownOpen && debouncedSearchTerm && filteredNodes.length === 0 && (
                    <div className="no-results">
                        <div className="no-results-message">
                            該当するノードが見つかりません
                        </div>
                    </div>
                )}
            </div>

            {/* 検索のヒント */}
            <div className="hint-section">
                <p>💡 ヒント: ノード名の一部を入力すると候補が表示されます</p>
            </div>
        </div>
    );
}

export default NodeSearch;