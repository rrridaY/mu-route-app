/**
 * 距離計算関連のユーティリティ関数
 */

/**
 * 2つの座標間の距離を計算する関数（Haversine公式）
 * @param {number} lat1 - 開始点の緯度
 * @param {number} lon1 - 開始点の経度
 * @param {number} lat2 - 終了点の緯度
 * @param {number} lon2 - 終了点の経度
 * @returns {number} 距離（メートル）
 */
export const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371000; // 地球の半径（メートル）
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
};