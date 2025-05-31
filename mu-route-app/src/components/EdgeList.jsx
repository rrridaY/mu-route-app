import React from "react";
import EdgeItem from "./EdgeItem";

const EdgeList = ({ edges, onDeleteEdge }) => {
    return (
        <div>
            <h2>Edges</h2>
            {Object.keys(edges).map(edgeId => (
                <EdgeItem 
                    key={edgeId}
                    edgeId={edgeId}
                    edge={edges[edgeId]}
                    onDelete={onDeleteEdge}
                />
            ))}
        </div>
    );
};

export default EdgeList;