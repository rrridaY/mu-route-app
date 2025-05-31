import React from "react";
import NodeItem from "./NodeItem";

const NodeList = ({ nodes, onDeleteNode }) => {
    return (
        <div>
            <h2>Nodes</h2>
            {Object.keys(nodes).map(nodeId => (
                <NodeItem 
                    key={nodeId}
                    nodeId={nodeId}
                    node={nodes[nodeId]}
                    onDelete={onDeleteNode}
                />
            ))}
        </div>
    );
};

export default NodeList;