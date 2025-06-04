/**
 * 経路探索関連のユーティリティ関数
 */

/**
 * Dijkstra法による最短経路探索
 * @param {Object} graph - グラフ構造（隣接リスト形式）
 * @param {string} startNodeId - 開始ノードID
 * @param {string} endNodeId - 終了ノードID
 * @returns {Object} 経路探索結果
 */
export const findShortestPath = (graph, startNodeId, endNodeId) => {
    const distances = {};
    const previousNodes = {};
    const previousEdges = {};
    const visited = new Set();
    const priorityQueue = [];
    
    // 初期化
    Object.keys(graph).forEach(nodeId => {
        distances[nodeId] = nodeId === startNodeId ? 0 : Infinity;
        previousNodes[nodeId] = null;
        previousEdges[nodeId] = null;
    });
    
    priorityQueue.push({ nodeId: startNodeId, distance: 0 });
    
    while (priorityQueue.length > 0) {
        // 最小距離のノードを取得
        priorityQueue.sort((a, b) => a.distance - b.distance);
        const current = priorityQueue.shift();
        
        if (visited.has(current.nodeId)) continue;
        visited.add(current.nodeId);
        
        // 目的地に到達した場合
        if (current.nodeId === endNodeId) break;
        
        // 隣接ノードを確認
        graph[current.nodeId].forEach(neighbor => {
            if (!visited.has(neighbor.nodeId)) {
                const newDistance = distances[current.nodeId] + neighbor.distance;
                
                if (newDistance < distances[neighbor.nodeId]) {
                    distances[neighbor.nodeId] = newDistance;
                    previousNodes[neighbor.nodeId] = current.nodeId;
                    previousEdges[neighbor.nodeId] = neighbor.edgeId;
                    priorityQueue.push({ nodeId: neighbor.nodeId, distance: newDistance });
                }
            }
        });
    }
    
    // 経路を復元
    const path = [];
    const edgePath = [];
    let currentNode = endNodeId;
    
    while (currentNode !== null) {
        path.unshift(currentNode);
        if (previousEdges[currentNode] !== null) {
            edgePath.unshift(previousEdges[currentNode]);
        }
        currentNode = previousNodes[currentNode];
    }
    
    return {
        path: path,
        edgePath: edgePath,
        totalDistance: distances[endNodeId],
        found: distances[endNodeId] !== Infinity
    };
};

/**
 * A*アルゴリズム用のヒューリスティック関数（将来の拡張用）
 * @param {Object} node1 - ノード1
 * @param {Object} node2 - ノード2
 * @returns {number} ヒューリスティック値
 */
export const heuristic = (node1, node2) => {
    // 現在は直線距離を使用（将来的により精密な推定値に変更可能）
    const dx = node2.latitude - node1.latitude;
    const dy = node2.longitude - node1.longitude;
    return Math.sqrt(dx * dx + dy * dy) * 111000; // 概算でメートルに変換
};