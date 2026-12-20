import React from 'react';
import { createPortal } from 'react-dom';
import NodeSearch from './NodeSearch'; // NodeSearchのインポートを追加
import '../styles/ClientNaviSelect.css'; // スタイルシートのインポート

const ClientNaviSelect = ({ nodeData, distNodeId, orgNode,setOrgNode,handleStartNavigation }) => {
    const handleNodeSelect = (nodeId) => {
        setOrgNode(nodeId);
    }

    return createPortal(
        <div className="client-navi-select">
            <h2>開始視点選択</h2>
            
            {/* NodeSearchコンポーネントを埋め込みモードで使用 */}
            <NodeSearch
                nodeData={nodeData}
                setSelectedNode={handleNodeSelect}
                isEmbedded={true}
            />

            {orgNode && (
                // console.log("開始視点ノード:", orgNode.name),
                // console.log("開始視点ノードID:", orgNode.id),
                // console.log("開始視点ノード名:", nodeData[orgNode.id].name),
                <div className="selected-node">
                    <strong>開始視点:</strong> {nodeData[orgNode].name} (ID: {orgNode})
                </div>
            )}
            
            {distNodeId && (
                // console.log("目的地ノード:", distNodeId),
                // console.log("目的地ノードID:", distNodeId),
                // console.log("目的地ノード名:", nodeData[distNodeId].name),
                <div className="selected-node">
                    <strong>目的地:</strong> {nodeData[distNodeId].name} (ID: {distNodeId})
                </div>
            )}

            {distNodeId && orgNode && (<button 
                className="navi-button"
                onClick={handleStartNavigation}
            >
                ナビゲーション開始
            </button>)}


        </div>,
        document.body
    );
};

export default ClientNaviSelect;