import React, { useMemo } from 'react';
import { Polyline } from 'react-leaflet';
import { calculateDistance } from '../utils/distanceUtils.js';

/**
 * 辺データから描画用の線データを生成する関数
 * @param {string[]} edgePath - 描画する辺のID配列
 * @param {Object} nodes - ノードデータ
 * @param {Object} edges - エッジデータ
 * @returns {Object[]} 描画用の線データ配列
 */
const generateEdgeLines = (edgePath, nodes, edges) => {
    if (!edgePath || !Array.isArray(edgePath) || edgePath.length === 0) {
        return [];
    }

    const lines = [];
    
    edgePath.forEach(edgeId => {
        const edge = edges[edgeId];
        if (edge) {
            const startNode = nodes[edge.start];
            const endNode = nodes[edge.end];
            
            if (startNode && endNode) {
                lines.push({
                    id: edgeId,
                    name: edge.name,
                    positions: [
                        [startNode.latitude, startNode.longitude],
                        [endNode.latitude, endNode.longitude]
                    ],
                    distance: calculateDistance(
                        startNode.latitude, startNode.longitude,
                        endNode.latitude, endNode.longitude
                    ),
                    startNodeId: edge.start,
                    endNodeId: edge.end
                });
            }
        }
    });
    
    return lines;
};

/**
 * 入力値を検証する関数
 * @param {Object} result - ナビゲーション結果
 * @param {Object} nodes - ノードデータ
 * @param {Object} edges - エッジデータ
 * @returns {boolean} 検証結果
 */
const validateInputs = (result, nodes, edges) => {
    if (!result?.success) {
        return false;
    }
    
    if (!nodes || !edges) {
        console.error('ノードまたはエッジデータが不足しています');
        return false;
    }
    
    if (!result.edgePath || result.edgePath.length === 0) {
        return false;
    }
    
    return true;
};

/**
 * 経路の辺を地図上に描画するコンポーネント
 * @param {Object} props - プロパティ
 * @param {Object} props.navigationResult - ナビゲーション結果
 * @param {Object} props.nodes - ノードデータ
 * @param {Object} props.edges - エッジデータ
 * @param {Object} props.style - 線のスタイル設定
 * @param {boolean} props.showDebugInfo - デバッグ情報表示フラグ
 */
const ClientMapResultEdges = ({ 
    navigationResult, 
    nodes, 
    edges,
    style = {
        color: '#ff4444',
        weight: 4,
        opacity: 0.8
    },
    showDebugInfo = false
}) => {
    // useMemoで計算結果をメモ化（パフォーマンス最適化）
    const edgeLines = useMemo(() => {
        if (!validateInputs(navigationResult, nodes, edges)) {
            return [];
        }

        try {
            const lines = generateEdgeLines(
                navigationResult.edgePath, 
                nodes, 
                edges
            );
            
            if (lines.length === 0) {
                console.warn('描画する辺データがありません');
                return [];
            }
            
            // デバッグ情報をログ出力
            console.log(`描画する辺の数: ${lines.length}`);
            console.log('描画する辺:', lines.map(l => `${l.name} (${l.id})`));
            
            return lines;
            
        } catch (error) {
            console.error('辺データの生成中にエラーが発生:', error);
            return [];
        }
    }, [navigationResult, nodes, edges]);

    // デバッグ情報のメモ化
    const debugInfo = useMemo(() => {
        if (!showDebugInfo || !navigationResult?.success || edgeLines.length === 0) {
            return null;
        }

        return {
            edgeCount: edgeLines.length,
            totalDistance: Math.round(navigationResult.totalDistance),
            edges: edgeLines.map((edge, index) => ({
                index: index + 1,
                name: edge.name,
                distance: Math.round(edge.distance),
                id: edge.id
            }))
        };
    }, [showDebugInfo, navigationResult, edgeLines]);

    // 線のスタイルをメモ化
    const lineStyle = useMemo(() => ({
        color: style.color || '#ff4444',
        weight: style.weight || 4,
        opacity: style.opacity || 0.8,
        lineCap: 'round',
        lineJoin: 'round'
    }), [style]);

    // 検証に失敗した場合は何も描画しない
    if (!validateInputs(navigationResult, nodes, edges) || edgeLines.length === 0) {
        return null;
    }

    return (
        <>
            {/* 経路の描画 */}
            {edgeLines.map((line, index) => (
                <Polyline
                    key={`edge-${line.id}-${index}`}
                    positions={line.positions}
                    pathOptions={{
                        ...lineStyle,
                        // 各線に固有の設定を追加可能
                        weight: lineStyle.weight + (index * 0.1), // 微妙に太さを変える
                    }}
                />
            ))}
        </>
    );
};

export default ClientMapResultEdges;
