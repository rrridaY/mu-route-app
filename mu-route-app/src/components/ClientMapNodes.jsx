import React from "react";
import { Marker, Popup, Tooltip } from "react-leaflet";
import L from "leaflet";

// カスタムアイコンを作成する関数
const createNodeIcon = (isSelected, isEntrance) => {
    let color = "#808080"; // Default: gray
    if (isSelected) color = "#ff0000"; // Selected: red
    else if (isEntrance) color = "#0000ff"; // Entrance: blue
    
    const radius = isSelected ? 8 : 6;
    const weight = isSelected ? 3 : 2;
    
    return L.divIcon({
        className: 'custom-node-icon',
        html: `<div style="
            width: ${radius * 2}px;
            height: ${radius * 2}px;
            border-radius: 50%;
            background-color: ${color};
            border: ${weight}px solid ${color};
            opacity: 0.8;
            cursor: grab;
        "></div>`,
        iconSize: [radius * 2, radius * 2],
        iconAnchor: [radius, radius]
    });
};

const ClientMapNodes = ({ nodes, selectedNode, onNodeClick, onNaviButtonClick }) => {
    return (
        <>
            {Object.entries(nodes).filter(([nodeId, node]) => 
                node.entrance)
                .map(([nodeId, node]) => (
                <Marker
                    key={nodeId}
                    position={[node.latitude, node.longitude]}
                    icon={createNodeIcon(
                        nodeId === selectedNode,
                        node.entrance
                    )}
                    eventHandlers={{
                        click: (e) => {
                            e.originalEvent.stopPropagation();
                            onNodeClick(nodeId);
                        }
                    }}
                >
                    <Popup>
                        <div>
                            <strong>{node.name}</strong><br />
                            ID: {nodeId}<br />
                            座標: ({node.latitude.toFixed(6)}, {node.longitude.toFixed(6)})<br />
                            {node.entrance && <span style={{ color: 'blue' }}>入口ノード</span>}<br />
                            <button onClick={onNaviButtonClick}>ここに行く</button>
                        </div>
                    </Popup>
                </Marker>
            ))}
        </>
    );
};

export default ClientMapNodes;