// 経路探索。DB や HTTP に依存しない計算だけを置く

const EARTH_RADIUS_METERS = 6371000;
const toRadians = (degrees) => degrees * Math.PI / 180;

// 2 地点間の距離（メートル、Haversine 公式）
const calculateDistance = (a, b) => {
    const dLat = toRadians(b.latitude - a.latitude);
    const dLon = toRadians(b.longitude - a.longitude);
    const h = Math.sin(dLat / 2) ** 2 +
        Math.cos(toRadians(a.latitude)) * Math.cos(toRadians(b.latitude)) * Math.sin(dLon / 2) ** 2;
    return 2 * EARTH_RADIUS_METERS * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
};

// 距離が最小のものを O(log n) で取り出す優先度付きキュー（二分ヒープ）
class MinHeap {
    items = [];

    get size() {
        return this.items.length;
    }

    push(item) {
        const items = this.items;
        let i = items.push(item) - 1;
        while (i > 0) {
            const parent = (i - 1) >> 1;
            if (items[parent].distance <= item.distance) break;
            items[i] = items[parent];
            i = parent;
        }
        items[i] = item;
    }

    pop() {
        const items = this.items;
        const top = items[0];
        const last = items.pop();
        if (items.length === 0) return top;

        let i = 0;
        while (2 * i + 1 < items.length) {
            let child = 2 * i + 1;
            if (child + 1 < items.length && items[child + 1].distance < items[child].distance) child += 1;
            if (items[child].distance >= last.distance) break;
            items[i] = items[child];
            i = child;
        }
        items[i] = last;
        return top;
    }
}

// 隣接リスト。道はどちら向きにも通れる
const buildGraph = (nodes, edges) => {
    const graph = new Map(Object.keys(nodes).map((id) => [id, []]));
    for (const [edgeId, { start, end }] of Object.entries(edges)) {
        const distance = calculateDistance(nodes[start], nodes[end]);
        graph.get(start).push({ nodeId: end, edgeId, distance });
        graph.get(end).push({ nodeId: start, edgeId, distance });
    }
    return graph;
};

// Dijkstra 法。計算量は O((V + E) log V)。
// from と to は nodes にある ID。到達できなければ null を返す
const findShortestPath = (nodes, edges, from, to) => {
    const graph = buildGraph(nodes, edges);
    const distances = new Map([[from, 0]]);
    const previous = new Map(); // ノード ID -> 直前のノードと、通ったエッジ
    const queue = new MinHeap();
    queue.push({ nodeId: from, distance: 0 });

    while (queue.size > 0) {
        const { nodeId, distance } = queue.pop();
        if (nodeId === to) break;
        // より短い距離で処理済みの、古い候補は読み飛ばす
        if (distance > distances.get(nodeId)) continue;

        for (const next of graph.get(nodeId)) {
            const candidate = distance + next.distance;
            if (candidate < (distances.get(next.nodeId) ?? Infinity)) {
                distances.set(next.nodeId, candidate);
                previous.set(next.nodeId, { nodeId, edgeId: next.edgeId });
                queue.push({ nodeId: next.nodeId, distance: candidate });
            }
        }
    }

    if (!distances.has(to)) return null;

    const nodeIds = [to];
    const edgeIds = [];
    for (let step = previous.get(to); step; step = previous.get(step.nodeId)) {
        nodeIds.unshift(step.nodeId);
        edgeIds.unshift(step.edgeId);
    }
    return { nodeIds, edgeIds, totalDistance: distances.get(to) };
};

module.exports = { calculateDistance, findShortestPath, MinHeap };
