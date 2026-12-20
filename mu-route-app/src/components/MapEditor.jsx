import React, { useEffect, useState } from "react";
import { MapContainer } from "react-leaflet";
import CustomTileLayer from "./CustomTileLayer";
import {
    fetchData,
    createNode,
    updateNode,
    deleteNode,
    createEdge,
    updateEdge,
    deleteEdge,
} from "../services/api";
import NodeForm from "./NodeForm";
import EdgeForm from "./EdgeForm";
import NodeList from "./NodeList";
import EdgeList from "./EdgeList";
import LoadingSpinner from "./LoadingSpinner";
import ErrorMessage from "./ErrorMessage";
import MapNodes from "./MapNodes";
import MapEdges from "./MapEdges";
import MapEvents from "./MapEvents";
import EditModal from "./EditModal";
import LinkingMode from "./LinkingMode";
import "leaflet/dist/leaflet.css";

const MapEditor = ({ onSessionExpired }) => {
    // data
    const [nodes, setNodes] = useState({});
    const [edges, setEdges] = useState({});

    // loading and error
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [saveError, setSaveError] = useState(null);

    // map interaction states
    const [selectedNode, setSelectedNode] = useState(null);
    const [selectedEdge, setSelectedEdge] = useState(null);
    const [isLinkingMode, setisLinkingMode] = useState(false);
    const [linkingFromNode, setLinkingFromNode] = useState(null);
    const [editModal, setEditModal] = useState({ isOpen: false, type: null, data: null });

    useEffect(() => {
        const loadData = async () => {
            try {
                const fetcheddata = await fetchData();
                console.log('Fetched data:', fetcheddata);
                setNodes(fetcheddata.nodes || {});
                setEdges(fetcheddata.edges || {});
                setLoading(false);
            } catch (error) {
                console.error('Error loading data:', error);
                setError(error);
                setLoading(false);
            }
        };
        loadData();
    }, []);

    // サーバーの保存が成功してから画面に反映する。
    // 失敗したら理由を表示し、サーバーの状態を読み直す（ドラッグしたマーカーも戻る）
    const save = async (action) => {
        try {
            await action();
            setSaveError(null);
        } catch (error) {
            console.error('Error saving data:', error);
            if (error.status === 401) {
                onSessionExpired();
                return;
            }
            setSaveError(error.message);
            try {
                const latest = await fetchData();
                setNodes(latest.nodes || {});
                setEdges(latest.edges || {});
            } catch (reloadError) {
                setError(reloadError);
            }
        }
    };

    const putNode = ({ id, ...node }) => setNodes((prev) => ({ ...prev, [id]: node }));
    const putEdge = ({ id, ...edge }) => setEdges((prev) => ({ ...prev, [id]: edge }));

    const handleAddNode = (newNode) => save(async () => {
        putNode(await createNode({
            name: newNode.name,
            latitude: parseFloat(newNode.latitude),
            longitude: parseFloat(newNode.longitude),
            entrance: newNode.entrance,
        }));
    });

    const handleMapRightClick = (lat, lng) => save(async () => {
        putNode(await createNode({ latitude: lat, longitude: lng }));
    });

    const handleAddEdge = (newEdge) => save(async () => {
        putEdge(await createEdge(newEdge));
    });

    const handleNodeDrag = (nodeId, newLat, newLng) => save(async () => {
        putNode(await updateNode(nodeId, { latitude: newLat, longitude: newLng }));
    });

    const startLinking = (nodeId) => {
        setisLinkingMode(true);
        setLinkingFromNode(nodeId);
        setEditModal({ isOpen: false, type: null, data: null });
    };

    const handleNodeClick = (nodeId) => {
        if (isLinkingMode) {
            if (linkingFromNode && linkingFromNode !== nodeId) {
                handleAddEdge({ start: linkingFromNode, end: nodeId });
            }
            setisLinkingMode(false);
            setLinkingFromNode(null);
        } else {
            setSelectedNode(nodeId);
            setSelectedEdge(null);
            setEditModal({
                isOpen: true,
                type: 'node',
                data: { id: nodeId, ...nodes[nodeId] }
            });
        }
    };

    const handleEdgeClick = (edgeId) => {
        setSelectedEdge(edgeId);
        setSelectedNode(null);
        setEditModal({
            isOpen: true,
            type: 'edge',
            data: { id: edgeId, ...edges[edgeId] }
        });
    };

    const handleUpdateNode = (nodeId, updatedNode) => save(async () => {
        putNode(await updateNode(nodeId, updatedNode));
    });

    const handleUpdateEdge = (edgeId, updatedEdge) => save(async () => {
        putEdge(await updateEdge(edgeId, updatedEdge));
    });

    const handleDeleteNode = (nodeId) => {
        setEditModal({ isOpen: false, type: null, data: null });
        setSelectedNode(null);
        return save(async () => {
            await deleteNode(nodeId);
            setNodes((prevNodes) => {
                const newNodes = { ...prevNodes };
                delete newNodes[nodeId];
                return newNodes;
            });
            // サーバーと同じく、つながっているエッジも取り除く
            setEdges((prevEdges) => Object.fromEntries(
                Object.entries(prevEdges).filter(
                    ([, edge]) => edge.start !== nodeId && edge.end !== nodeId
                )
            ));
        });
    };

    const handleDeleteEdge = (edgeId) => {
        setEditModal({ isOpen: false, type: null, data: null });
        setSelectedEdge(null);
        return save(async () => {
            await deleteEdge(edgeId);
            setEdges((prevEdges) => {
                const newEdges = { ...prevEdges };
                delete newEdges[edgeId];
                return newEdges;
            });
        });
    };

    const cancelLinking = () => {
        setisLinkingMode(false);
        setLinkingFromNode(null);
    };

    if (loading) {
        return <LoadingSpinner />;
    }
    
    if (error) {
        return <ErrorMessage error={error} />;
    }

    return (
        <div style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
            <div style={{ height: '100%', width: '100%', display: 'flex' }}>
                <div style={{ flex: 1 }}>
                    <MapContainer
                        center={[34.7432, 136.5243]} 
                        zoom={16}
                        minZoom={5}
                        maxZoom={24}
                        zoomControl={true}
                        style={{ height: '100%', width: '100%' }}
                    >
                        <div style={{ position: 'absolute', top: 10, left: 10, zIndex: 1000 }}>
                            {saveError && (
                                <div role="alert" style={{ marginLeft: '40px', marginBottom: '10px', padding: '8px', background: '#f8d7da', color: '#721c24' }}>
                                    保存できませんでした: {saveError}
                                    <button onClick={() => setSaveError(null)} style={{ marginLeft: '8px' }}>閉じる</button>
                                </div>
                            )}
                            <LinkingMode 
                                linkingMode={isLinkingMode}
                                linkingFromNode={linkingFromNode}
                                cancelLinking={cancelLinking}
                            />
                        </div>
                        <CustomTileLayer />
                        
                        <MapEvents onRightClick={handleMapRightClick} />
                        
                        <MapEdges 
                            edges={edges}
                            nodes={nodes}
                            selectedEdge={selectedEdge}
                            onEdgeClick={handleEdgeClick}
                        />
                        
                        <MapNodes 
                            nodes={nodes}
                            selectedNode={selectedNode}
                            linkingFromNode={linkingFromNode}
                            onNodeClick={handleNodeClick}
                            onNodeDrag={handleNodeDrag}
                        />
                    </MapContainer>
                </div>
                
                <div style={{ width: '300px', padding: '10px', borderLeft: '1px solid #ccc', overflow: 'auto' }}>
                    <NodeForm onAddNode={handleAddNode} />
                    <EdgeForm onAddEdge={handleAddEdge} />
                    <NodeList nodes={nodes} onDeleteNode={handleDeleteNode} />
                    <EdgeList edges={edges} onDeleteEdge={handleDeleteEdge} />
                </div>
            </div>

            <EditModal
                isOpen={editModal.isOpen}
                type={editModal.type}
                data={editModal.data}
                onClose={() => setEditModal({ isOpen: false, type: null, data: null })}
                onUpdate={editModal.type === 'node' ? handleUpdateNode : handleUpdateEdge}
                onDelete={editModal.type === 'node' ? handleDeleteNode : handleDeleteEdge}
                onStartLinking={editModal.type === 'node' ? startLinking : null}
            />
        </div>
    );
};

export default MapEditor;