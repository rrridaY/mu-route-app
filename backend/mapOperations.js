// 地図データに対する操作。ファイル入出力は持たず、新しいデータを返す

// ノードと、そのノードにつながるエッジをまとめて削除する。
// ノードがなければ null を返す
const deleteNode = (data, nodeId) => {
    if (!Object.hasOwn(data.nodes, nodeId)) {
        return null;
    }

    const { [nodeId]: deleted, ...nodes } = data.nodes;
    const edges = Object.fromEntries(
        Object.entries(data.edges).filter(
            ([, edge]) => edge.start !== nodeId && edge.end !== nodeId
        )
    );
    return { ...data, nodes, edges };
};

module.exports = { deleteNode };
