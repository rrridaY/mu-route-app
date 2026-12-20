/**
 * ナビゲーションハンドラー（UIとの統合用）
 */

import { startNavigation } from './navigationManager.js';

/**
 * ナビゲーション開始処理のハンドラー関数
 * この関数は既存のhandleStartNavigation関数と置き換えて使用します
 * @param {Object} params - パラメータオブジェクト
 * @param {Object} params.nodes - ノードデータ
 * @param {Object} params.edges - エッジデータ
 * @param {string} params.orgNode - 開始ノードID
 * @param {string} params.distNode - 目的地ノードID
 * @param {Function} [params.onSuccess] - 成功時のコールバック関数
 * @param {Function} [params.onError] - エラー時のコールバック関数
 * @param {Function} [params.onPathFound] - 経路発見時のコールバック関数
 * @returns {Object} ナビゲーション結果
 */
export const handleStartNavigation = ({
    nodes,
    edges,
    orgNode,
    distNode,
    onSuccess,
    onError,
    onPathFound
}) => {
    if (!orgNode || !distNode) {
        const errorMessage = "開始視点と目的地を選択してください";
        console.warn(errorMessage);
        if (onError) {
            onError(errorMessage);
        } else {
            alert(errorMessage);
        }
        return null;
    }

    console.log("ナビゲーション開始:");
    console.log("開始視点ノード:", orgNode);
    console.log("目的地ノード:", distNode);
    
    // ナビゲーション計算を実行
    const navigationResult = startNavigation(nodes, edges, orgNode, distNode);
    
    if (navigationResult.success) {
        console.log("ナビゲーション成功:", navigationResult);
        
        // 成功時の処理
        if (onSuccess) {
            onSuccess(navigationResult);
        }
        
        // 経路発見時の処理
        if (onPathFound) {
            onPathFound({
                pathNodes: navigationResult.pathNodes,
                edgePath: navigationResult.edgePath,
                totalDistance: navigationResult.totalDistance
            });
        }
        
        // デフォルトのアラート表示
        if (!onSuccess && !onPathFound) {
            alert(`経路が見つかりました！\n総距離: ${Math.round(navigationResult.totalDistance)}メートル`);
        }
        
    } else {
        console.error("ナビゲーション失敗:", navigationResult.message);
        
        // エラー時の処理
        if (onError) {
            onError(navigationResult.message);
        } else {
            alert(navigationResult.message);
        }
    }
    
    return navigationResult;
};

/**
 * 簡易版のナビゲーションハンドラー（既存コードとの互換性のため）
 * @param {Object} nodes - ノードデータ
 * @param {Object} edges - エッジデータ
 * @param {string} orgNode - 開始ノードID
 * @param {string} distNode - 目的地ノードID
 * @returns {Object} ナビゲーション結果
 */
export const handleNavigationSimple = (nodes, edges, orgNode, distNode) => {
    return handleStartNavigation({
        nodes,
        edges,
        orgNode,
        distNode
    });
};

/**
 * ナビゲーション結果を地図描画用のデータに変換する関数
 * @param {Object} navigationResult - ナビゲーション結果
 * @returns {Object} 地図描画用データ
 */
export const convertToMapData = (navigationResult) => {
    if (!navigationResult.success) {
        return null;
    }
    
    return {
        route: {
            coordinates: navigationResult.pathNodes.map(node => [
                node.longitude,
                node.latitude
            ]),
            distance: navigationResult.totalDistance,
            duration: estimateDuration(navigationResult.totalDistance)
        },
        waypoints: navigationResult.pathNodes.map((node, index) => ({
            id: node.id,
            name: node.name,
            position: [node.longitude, node.latitude],
            isStart: index === 0,
            isEnd: index === navigationResult.pathNodes.length - 1,
            isEntrance: node.entrance
        })),
        edges: navigationResult.edgePath
    };
};

/**
 * 距離から移動時間を推定する関数
 * @param {number} distance - 距離（メートル）
 * @param {number} [speed=80] - 移動速度（メートル/分）
 * @returns {number} 推定移動時間（分）
 */
const estimateDuration = (distance, speed = 80) => {
    return Math.ceil(distance / speed);
};