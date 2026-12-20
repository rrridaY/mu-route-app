/**
 * グラフ構造関連のユーティリティ関数
 */

import { calculateDistance } from './distanceUtils.js';

/**
 * ノードとエッジからグラフを構築する関数
 * @param {Object} nodes - ノードデータ
 * @param {Object} edges - エッジデータ
 * @returns {Object} グラフ構造（隣接リスト形式）
 */
export const buildGraph = (nodes, edges) => {
    const graph = {};
    
    // 全ノードを初期化
    Object.keys(nodes).forEach(nodeId => {
        graph[nodeId] = [];
    });
    
    // エッジ情報からグラフを構築
    Object.values(edges).forEach(edge => {
        const startNode = nodes[edge.start];
        const endNode = nodes[edge.end];
        
        if (startNode && endNode) {
            const distance = calculateDistance(
                startNode.latitude, startNode.longitude,
                endNode.latitude, endNode.longitude
            );
            
            // エッジIDを取得
            const edgeId = Object.keys(edges).find(key => edges[key] === edge);
            
            // 双方向のエッジとして追加
            graph[edge.start].push({
                nodeId: edge.end,
                distance: distance,
                edgeId: edgeId
            });
            
            graph[edge.end].push({
                nodeId: edge.start,
                distance: distance,
                edgeId: edgeId
            });
        }
    });
    
    return graph;
};

/**
 * グラフの統計情報を取得する関数
 * @param {Object} graph - グラフ構造
 * @returns {Object} 統計情報
 */
export const getGraphStats = (graph) => {
    const nodeCount = Object.keys(graph).length;
    const edgeCount = Object.values(graph).reduce((total, neighbors) => total + neighbors.length, 0) / 2;
    
    return {
        nodeCount,
        edgeCount,
        avgDegree: nodeCount > 0 ? (edgeCount * 2) / nodeCount : 0
    };
};