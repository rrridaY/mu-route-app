/**
 * ナビゲーション管理のメイン関数
 */

import { buildGraph } from './graphUtils.js';
import { findShortestPath } from './pathfindingUtils.js';

/**
 * ナビゲーション結果の型定義（JSDocコメント）
 * @typedef {Object} NavigationResult
 * @property {boolean} success - 成功フラグ
 * @property {string} message - 結果メッセージ
 * @property {string[]} path - 経路のノードID配列
 * @property {string[]} edgePath - 使用するエッジID配列
 * @property {number} totalDistance - 総距離（メートル）
 * @property {Object[]} pathNodes - 描画用の詳細ノード情報
 */

/**
 * ナビゲーション開始の管理関数
 * @param {Object} nodes - ノードデータ
 * @param {Object} edges - エッジデータ
 * @param {string} orgNode - 開始ノードID
 * @param {string} distNode - 目的地ノードID
 * @returns {NavigationResult} ナビゲーション結果
 */
export const startNavigation = (nodes, edges, orgNode, distNode) => {
    try {
        console.log("ナビゲーション計算開始...");
        console.log("開始ノード:", orgNode, nodes[orgNode]?.name);
        console.log("目的地ノード:", distNode, nodes[distNode]?.name);
        
        // 入力値の検証
        if (!nodes[orgNode]) {
            throw new Error(`開始ノード "${orgNode}" が見つかりません`);
        }
        if (!nodes[distNode]) {
            throw new Error(`目的地ノード "${distNode}" が見つかりません`);
        }
        
        // グラフを構築
        const graph = buildGraph(nodes, edges);
        console.log("グラフ構築完了:", Object.keys(graph).length, "ノード");
        
        // 最短経路を探索
        const result = findShortestPath(graph, orgNode, distNode);
        
        if (!result.found) {
            console.warn("経路が見つかりません");
            return createNavigationResult(false, "指定されたノード間に経路が存在しません");
        }
        
        console.log("経路探索完了:");
        console.log("経路:", result.path.map(nodeId => `${nodeId}(${nodes[nodeId]?.name})`).join(" → "));
        console.log("使用エッジ:", result.edgePath);
        console.log("総距離:", Math.round(result.totalDistance), "メートル");
        
        return createNavigationResult(
            true,
            `経路が見つかりました（総距離: ${Math.round(result.totalDistance)}m）`,
            result.path,
            result.edgePath,
            result.totalDistance,
            result.path.map(nodeId => createPathNode(nodeId, nodes[nodeId]))
        );
        
    } catch (error) {
        console.error("ナビゲーション計算エラー:", error);
        return createNavigationResult(false, `エラーが発生しました: ${error.message}`);
    }
};

/**
 * ナビゲーション結果オブジェクトを作成する内部関数
 * @param {boolean} success - 成功フラグ
 * @param {string} message - メッセージ
 * @param {string[]} path - 経路配列
 * @param {string[]} edgePath - エッジ配列
 * @param {number} totalDistance - 総距離
 * @param {Object[]} pathNodes - パスノード配列
 * @returns {NavigationResult} ナビゲーション結果
 */
const createNavigationResult = (
    success, 
    message, 
    path = [], 
    edgePath = [], 
    totalDistance = 0, 
    pathNodes = []
) => {
    return {
        success,
        message,
        path,
        edgePath,
        totalDistance,
        pathNodes
    };
};

/**
 * パスノードオブジェクトを作成する内部関数
 * @param {string} nodeId - ノードID
 * @param {Object} nodeData - ノードデータ
 * @returns {Object} パスノードオブジェクト
 */
const createPathNode = (nodeId, nodeData) => {
    return {
        id: nodeId,
        name: nodeData?.name || `Node ${nodeId}`,
        latitude: nodeData?.latitude || 0,
        longitude: nodeData?.longitude || 0,
        entrance: nodeData?.entrance || false
    };
};

/**
 * ナビゲーション統計情報を取得する関数
 * @param {NavigationResult} navigationResult - ナビゲーション結果
 * @returns {Object} 統計情報
 */
export const getNavigationStats = (navigationResult) => {
    if (!navigationResult.success) {
        return null;
    }
    
    return {
        nodeCount: navigationResult.path.length,
        edgeCount: navigationResult.edgePath.length,
        totalDistance: navigationResult.totalDistance,
        avgDistancePerSegment: navigationResult.edgePath.length > 0 
            ? navigationResult.totalDistance / navigationResult.edgePath.length 
            : 0
    };
};