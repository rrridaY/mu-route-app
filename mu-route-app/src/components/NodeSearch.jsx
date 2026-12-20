import React, { useState, useMemo, useCallback } from 'react';
import { Search } from 'lucide-react';
import '../styles/NodeSearch.css';
import { createPortal } from 'react-dom';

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

function NodeSearch({ 
    nodeData, 
    setSelectedNode, 
    isEmbedded = false, 
    position = { top: '20px', left: '20px' },
    zIndex = 10000 
}) {
    const [searchTerm, setSearchTerm] = useState('');
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);

    // 300msのdebounce
    const debouncedSearchTerm = useDebounce(searchTerm, 300);

    // 検索結果をフィルタリング
    const filteredNodes = useMemo(() => {
        if (!debouncedSearchTerm.trim()) return [];

        return Object.entries(nodeData)
            .filter(([id, node]) =>
                node.name.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) && 
                node.entrance
            )
            .map(([id, node]) => ({ id, ...node }));
    }, [debouncedSearchTerm, nodeData]);

    // 入力値の変更ハンドラ
    const handleSearchChange = useCallback((e) => {
        setSearchTerm(e.target.value);
        setIsDropdownOpen(true);
    }, []);

    // ノード選択ハンドラ
    const handleNodeSelect = useCallback((node) => {
        setSelectedNode(node.id);
        setSearchTerm(node.name);
        setIsDropdownOpen(false);
    }, [setSelectedNode]);

    // 入力フォーカス時
    const handleFocus = useCallback(() => {
        setIsDropdownOpen(true);
    }, []);

    // 入力外クリック時
    const handleBlur = useCallback(() => {
        setTimeout(() => setIsDropdownOpen(false), 200);
    }, []);

    // ホイール伝播防止用
    const handleWheel = (e) => {
        console.log('Wheel event stopped');
    };

    // インラインスタイル（埋め込み時は使用しない）
    const containerStyle = isEmbedded ? {} : {
        position: 'fixed',
        top: position.top,
        left: position.left,
        right: position.right,
        bottom: position.bottom,
        zIndex: zIndex,
    };

    const searchComponent = (
        <div 
            className={`node-search-container ${isEmbedded ? 'embedded' : 'standalone'}`}
            onWheel={handleWheel}
            onMouseDown={(e) => e.stopPropagation()}
            onMouseUp={(e) => e.stopPropagation()}
            onMouseMove={(e) => e.stopPropagation()}
            style={containerStyle}
        >
            {!isEmbedded && <h2 className="node-search-title">Node検索</h2>}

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
                        <div className="dropdown-content">
                            {filteredNodes.slice(0, filteredNodes.length).map((node, index) => (
                                <div
                                    key={node.id}
                                    onMouseDown={() => handleNodeSelect(node)}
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

            {/* 検索のヒント（埋め込み時は非表示） */}
            {!isEmbedded && (
                <div className="hint-section">
                    <p>ノード名の一部を入力すると候補が表示されます</p>
                </div>
            )}
        </div>
    );

    return isEmbedded ? searchComponent : createPortal(searchComponent, document.body);
}

export default NodeSearch;